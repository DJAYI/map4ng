import {
  Component,
  input,
  model,
  output,
  effect,
  OnDestroy,
  OnInit,
  ChangeDetectionStrategy,
  inject,
  afterNextRender,
} from '@angular/core';
import { MAP_INSTANCE, MAP_LOADED } from '../../tokens/map.tokens';
import maplibregl from 'maplibre-gl';

export interface MapArcDatum {
  id: string | number;
  from: [number, number];
  to: [number, number];
  [key: string]: any;
}

export interface MapArcEvent<T extends MapArcDatum = MapArcDatum> {
  arc: T;
  longitude: number;
  latitude: number;
  originalEvent: maplibregl.MapMouseEvent;
}

@Component({
  selector: 'map-arc',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class MapArcComponent<T extends MapArcDatum = MapArcDatum>
  implements OnInit, OnDestroy
{
  // Stateful inputs as models
  data = model.required<T[]>();
  curvature = model<number>(0.2);
  samples = model<number>(64);
  paint = model<any>({
    'line-color': '#4285F4',
    'line-width': 2,
    'line-opacity': 0.85,
  });
  layout = model<any>({
    'line-join': 'round',
    'line-cap': 'round',
  });
  hoverPaint = model<any>();
  
  // Configuration inputs
  id = input<string>();
  interactive = input<boolean>(true);
  beforeId = input<string>();

  onClick = output<MapArcEvent<T>>();
  onHover = output<MapArcEvent<T> | null>();

  private sourceId!: string;
  private layerId!: string;
  private hitLayerId!: string;
  private instanceId = Math.random().toString(36).substring(2, 9);
  private hoveredId: string | number | null = null;

  private mapInstance = inject(MAP_INSTANCE);
  private isLoaded = inject(MAP_LOADED);

  constructor() {
    afterNextRender(() => {
      const map = this.mapInstance();
      if (this.isLoaded() && map && this.sourceId) {
        if (!map.getSource(this.sourceId)) {
          this.addLayers(map);
        }
      }
    });

    // Sync GeoJSON data
    effect(() => {
      const data = this.data();
      if (!this.isLoaded() || !this.mapInstance() || !this.sourceId) return;
      const map = this.mapInstance()!;
      const source = map.getSource(this.sourceId) as maplibregl.GeoJSONSource;
      if (source) {
        source.setData(this.buildGeoJSON());
      }
    });

    // Sync styles
    effect(() => {
      if (!this.isLoaded() || !this.mapInstance()) return;
      const map = this.mapInstance()!;
      if (map.getLayer(this.layerId)) {
        const mergedPaint = this.getMergedPaint();
        for (const [key, value] of Object.entries(mergedPaint)) {
          map.setPaintProperty(this.layerId, key, value);
        }
        for (const [key, value] of Object.entries(this.layout())) {
          map.setLayoutProperty(this.layerId, key, value);
        }
      }
    });
  }

  ngOnInit() {
    this.sourceId = `arc-source-${this.id() || this.instanceId}`;
    this.layerId = `arc-layer-${this.id() || this.instanceId}`;
    this.hitLayerId = `arc-hit-layer-${this.id() || this.instanceId}`;
  }

  private addLayers(map: maplibregl.Map) {
    if (map.getSource(this.sourceId)) return;

    map.addSource(this.sourceId, {
      type: 'geojson',
      data: this.buildGeoJSON(),
      promoteId: 'id',
    });

    // Transparent hit layer for better interaction
    map.addLayer(
      {
        id: this.hitLayerId,
        type: 'line',
        source: this.sourceId,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': 'rgba(0, 0, 0, 0)',
          'line-width': 12,
          'line-opacity': 1,
        },
      },
      this.beforeId()
    );

    map.addLayer(
      {
        id: this.layerId,
        type: 'line',
        source: this.sourceId,
        layout: this.layout(),
        paint: this.getMergedPaint(),
      },
      this.beforeId()
    );

    if (this.interactive()) {
      this.setupInteractions(map);
    }
  }

  private getMergedPaint(): any {
    const base = { ...this.paint() };
    const hover = this.hoverPaint();
    if (!hover) return base;

    const merged: any = { ...base };
    for (const [key, hoverValue] of Object.entries(hover)) {
      const baseValue = merged[key];
      merged[key] = [
        'case',
        ['boolean', ['feature-state', 'hover'], false],
        hoverValue,
        baseValue ?? hoverValue, // Fallback if base is missing
      ];
    }
    return merged;
  }

  private buildGeoJSON(): GeoJSON.FeatureCollection<GeoJSON.LineString> {
    return {
      type: 'FeatureCollection',
      features: this.data().map((arc) => ({
        type: 'Feature',
        properties: { ...arc },
        geometry: {
          type: 'LineString',
          coordinates: this.buildArcCoordinates(
            arc.from,
            arc.to,
            this.curvature(),
            this.samples()
          ),
        },
      })),
    };
  }

  private buildArcCoordinates(
    from: [number, number],
    to: [number, number],
    curvature: number,
    samples: number
  ): [number, number][] {
    const [x0, y0] = from;
    const [x2, y2] = to;
    const dx = x2 - x0;
    const dy = y2 - y0;
    const distance = Math.hypot(dx, dy);

    if (distance === 0 || curvature === 0) return [from, to];

    const mx = (x0 + x2) / 2;
    const my = (y0 + y2) / 2;
    const nx = -dy / distance;
    const ny = dx / distance;
    const offset = distance * curvature;
    const cx = mx + nx * offset;
    const cy = my + ny * offset;

    const points: [number, number][] = [];
    const maxSamples = 512;
    const segments = Math.min(maxSamples, Math.max(2, Math.floor(samples)));
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const inv = 1 - t;
      const x = inv * inv * x0 + 2 * inv * t * cx + t * t * x2;
      const y_fixed = inv * inv * y0 + 2 * inv * t * cy + t * t * y2;
      points.push([x, y_fixed]);
    }
    return points;
  }

  private setupInteractions(map: maplibregl.Map) {
    const setHover = (next: string | number | null) => {
      if (next === this.hoveredId) return;
      if (this.hoveredId != null && map.getSource(this.sourceId)) {
        map.setFeatureState(
          { source: this.sourceId, id: this.hoveredId },
          { hover: false }
        );
      }
      this.hoveredId = next;
      if (next != null && map.getSource(this.sourceId)) {
        map.setFeatureState(
          { source: this.sourceId, id: next },
          { hover: true }
        );
      }
    };

    map.on('mousemove', this.hitLayerId, (e: any) => {
      const featureId = e.features?.[0]?.id;
      if (featureId == null || featureId === this.hoveredId) return;

      setHover(featureId);
      map.getCanvas().style.cursor = 'pointer';

      const arc = this.data().find((a) => String(a.id) === String(featureId));
      if (arc) {
        this.onHover.emit({
          arc,
          longitude: e.lngLat.lng,
          latitude: e.lngLat.lat,
          originalEvent: e,
        });
      }
    });

    map.on('mouseleave', this.hitLayerId, () => {
      setHover(null);
      map.getCanvas().style.cursor = '';
      this.onHover.emit(null);
    });

    map.on('click', this.hitLayerId, (e: any) => {
      const featureId = e.features?.[0]?.id;
      const arc = this.data().find((a) => String(a.id) === String(featureId));
      if (arc) {
        this.onClick.emit({
          arc,
          longitude: e.lngLat.lng,
          latitude: e.lngLat.lat,
          originalEvent: e,
        });
      }
    });
  }

  ngOnDestroy() {
    const map = this.mapInstance();
    if (map) {
      try {
        if (map.getLayer(this.layerId)) map.removeLayer(this.layerId);
        if (map.getLayer(this.hitLayerId)) map.removeLayer(this.hitLayerId);
        if (map.getSource(this.sourceId)) map.removeSource(this.sourceId);
      } catch (e) {}
    }
  }
}
