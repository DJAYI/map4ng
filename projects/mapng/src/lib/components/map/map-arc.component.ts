import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type {
  LineLayerSpecification,
  Map as MapLibreMap,
  MapLayerMouseEvent,
  MapMouseEvent,
} from 'maplibre-gl';
import {
  createLayerId,
  setPaint,
  setSourceData,
  syncWithMap,
  useLayerInteractions,
  useMapLayers,
} from '../../utils/map-layer.utils';

type LinePaint = NonNullable<LineLayerSpecification['paint']>;
type LineLayout = NonNullable<LineLayerSpecification['layout']>;

/**
 * Also accepts expressions as plain arrays: TypeScript infers `['get', 'mode']` as `string[]`,
 * which the types of MapLibre reject. MapLibre validates them at runtime.
 */
type WithExpressions<T> = { [K in keyof T]?: T[K] | unknown[] };
export type MapArcPaint = WithExpressions<LinePaint>;
export type MapArcLayout = WithExpressions<LineLayout>;

export interface MapArcDatum {
  id: string | number;
  from: [number, number];
  to: [number, number];
  /** Extra properties, available to paint expressions through `['get', 'name']`. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- `unknown` would reject interfaces
  [key: string]: any;
}

export interface MapArcEvent<T extends MapArcDatum = MapArcDatum> {
  arc: T;
  longitude: number;
  latitude: number;
  originalEvent: MapMouseEvent;
}

const MAX_SAMPLES = 512;

/** Moves the longitude of `to` to the copy of the world where it is closest to `from`. */
function toNearestCopy(from: [number, number], to: [number, number]): [number, number] {
  const distance = to[0] - from[0];
  if (Math.abs(distance) <= 180) return to;
  return [to[0] - 360 * Math.round(distance / 360), to[1]];
}

/** Points of a quadratic Bézier curve whose control point is offset from the middle of the line. */
function buildArcCoordinates(
  from: [number, number],
  to: [number, number],
  curvature: number,
  samples: number,
): [number, number][] {
  const [x0, y0] = from;
  const [x2, y2] = to;
  const dx = x2 - x0;
  const dy = y2 - y0;
  if ((dx === 0 && dy === 0) || curvature === 0) return [from, to];

  const cx = (x0 + x2) / 2 - dy * curvature;
  const cy = (y0 + y2) / 2 + dx * curvature;
  const segments = Math.min(MAX_SAMPLES, Math.max(2, Math.floor(samples)));

  return Array.from({ length: segments + 1 }, (_, i): [number, number] => {
    const t = i / segments;
    const inv = 1 - t;
    return [
      inv * inv * x0 + 2 * inv * t * cx + t * t * x2,
      inv * inv * y0 + 2 * inv * t * cy + t * t * y2,
    ];
  });
}

/** Applies the hover values only to the feature whose `hover` state is set. */
function mergeHoverPaint(paint: MapArcPaint, hoverPaint: MapArcPaint | undefined): MapArcPaint {
  const merged: Record<string, unknown> = { ...paint };
  for (const [name, hoverValue] of Object.entries(hoverPaint ?? {})) {
    merged[name] = [
      'case',
      ['boolean', ['feature-state', 'hover'], false],
      hoverValue,
      merged[name] ?? hoverValue,
    ];
  }
  return merged as MapArcPaint;
}

/** Marks as `undefined` the properties of `previous` that `next` no longer has. */
function withRemovedKeys(previous: object, next: object): Record<string, unknown> {
  const removed = Object.keys(previous).filter((key) => !(key in next));
  return { ...Object.fromEntries(removed.map((key) => [key, undefined])), ...next };
}

@Component({
  selector: 'map-arc',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class MapArcComponent<T extends MapArcDatum = MapArcDatum> {
  readonly data = input.required<T[]>();
  readonly curvature = input(0.2);
  readonly samples = input(64);
  readonly paint = input<MapArcPaint>({
    'line-color': '#4285F4',
    'line-width': 2,
    'line-opacity': 0.85,
  });
  readonly layout = input<MapArcLayout>({ 'line-join': 'round', 'line-cap': 'round' });
  readonly hoverPaint = input<MapArcPaint>();
  readonly id = input<string>();
  readonly interactive = input(true);
  readonly beforeId = input<string>();

  readonly onClick = output<MapArcEvent<T>>();
  readonly onHover = output<MapArcEvent<T> | null>();

  private readonly fallbackId = createLayerId();
  private readonly sourceId = computed(() => `arc-source-${this.id() || this.fallbackId}`);
  private readonly layerId = computed(() => `arc-layer-${this.id() || this.fallbackId}`);
  private readonly hitLayerId = computed(() => `arc-hit-layer-${this.id() || this.fallbackId}`);
  private readonly mergedPaint = computed(() => mergeHoverPaint(this.paint(), this.hoverPaint()));

  private readonly geoJson = computed<GeoJSON.FeatureCollection<GeoJSON.LineString>>(() => ({
    type: 'FeatureCollection',
    features: this.data().map((arc) => ({
      type: 'Feature',
      properties: { ...arc },
      geometry: {
        type: 'LineString',
        coordinates: buildArcCoordinates(
          arc.from,
          toNearestCopy(arc.from, arc.to),
          this.curvature(),
          this.samples(),
        ),
      },
    })),
  }));

  private hoveredId: string | number | null = null;
  private appliedPaint: object = {};
  private appliedLayout: object = {};

  constructor() {
    useMapLayers({
      sourceId: this.sourceId,
      layerIds: () => [this.layerId(), this.hitLayerId()],
      beforeId: this.beforeId,
      add: (map, beforeId) => this.addLayers(map, beforeId),
    });

    syncWithMap((map) => setSourceData(map, this.sourceId(), this.geoJson()));

    syncWithMap((map) => {
      const paint = this.mergedPaint();
      setPaint(map, this.layerId(), withRemovedKeys(this.appliedPaint, paint));
      this.appliedPaint = paint;
    });

    syncWithMap((map) => {
      const layout = this.layout();
      const layerId = this.layerId();
      if (!map.getLayer(layerId)) return;
      for (const [name, value] of Object.entries(withRemovedKeys(this.appliedLayout, layout))) {
        map.setLayoutProperty(layerId, name as keyof MapArcLayout, value);
      }
      this.appliedLayout = layout;
    });

    useLayerInteractions({
      layerId: this.hitLayerId,
      enabled: this.interactive,
      click: (event) => {
        const arc = this.findArc(event);
        if (arc) this.onClick.emit(this.toArcEvent(arc, event));
      },
      move: (event) => {
        const arc = this.findArc(event);
        if (!arc || arc.id === this.hoveredId) return;
        this.setHovered(event.target, arc.id);
        this.onHover.emit(this.toArcEvent(arc, event));
      },
      leave: (event) => {
        this.setHovered(event.target, null);
        this.onHover.emit(null);
      },
      reset: (map) => this.setHovered(map, null),
    });
  }

  private addLayers(map: MapLibreMap, beforeId: string | undefined): void {
    const source = this.sourceId();
    this.hoveredId = null;

    map.addSource(source, { type: 'geojson', data: this.geoJson(), promoteId: 'id' });
    // Wide transparent line, so that thin arcs are easy to hover and click.
    map.addLayer(
      {
        id: this.hitLayerId(),
        type: 'line',
        source,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': 'rgba(0, 0, 0, 0)', 'line-width': 12 },
      },
      beforeId,
    );
    map.addLayer(
      {
        id: this.layerId(),
        type: 'line',
        source,
        layout: this.layout() as LineLayout,
        paint: this.mergedPaint() as LinePaint,
      },
      beforeId,
    );
  }

  private findArc(event: MapLayerMouseEvent): T | undefined {
    const id = event.features?.[0]?.id;
    return id == null ? undefined : this.data().find((arc) => String(arc.id) === String(id));
  }

  private toArcEvent(arc: T, event: MapLayerMouseEvent): MapArcEvent<T> {
    return {
      arc,
      longitude: event.lngLat.lng,
      latitude: event.lngLat.lat,
      originalEvent: event,
    };
  }

  private setHovered(map: MapLibreMap, id: string | number | null): void {
    const source = this.sourceId();
    if (map.getSource(source)) {
      if (this.hoveredId != null) {
        map.setFeatureState({ source, id: this.hoveredId }, { hover: false });
      }
      if (id != null) map.setFeatureState({ source, id }, { hover: true });
    }
    this.hoveredId = id;
  }
}
