import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { MapMouseEvent } from 'maplibre-gl';
import {
  createLayerId,
  setPaint,
  setSourceData,
  syncWithMap,
  useLayerInteractions,
  useMapLayers,
} from '../../utils/map-layer.utils';

function closeRing(ring: [number, number][]): [number, number][] {
  if (ring.length < 3) return ring;
  const first = ring[0];
  const last = ring[ring.length - 1];
  return first[0] === last[0] && first[1] === last[1] ? ring : [...ring, first];
}

@Component({
  selector: 'map-polygon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class MapPolygonComponent {
  /** One ring per area. Open rings are closed automatically. */
  readonly coordinates = input.required<[number, number][][]>();
  readonly fillColor = input('#3b82f6');
  readonly fillOpacity = input(0.2);
  readonly strokeColor = input('#3b82f6');
  readonly strokeWidth = input(2);
  readonly strokeOpacity = input(0.8);
  readonly id = input<string>();
  readonly dashArray = input<number[]>();
  readonly interactive = input(true);
  readonly beforeId = input<string>();

  readonly onClick = output<MapMouseEvent>();
  readonly onMouseEnter = output<MapMouseEvent>();
  readonly onMouseLeave = output<MapMouseEvent>();

  private readonly fallbackId = createLayerId();
  private readonly sourceId = computed(() => `polygon-source-${this.id() || this.fallbackId}`);
  private readonly fillLayerId = computed(() => `polygon-fill-${this.id() || this.fallbackId}`);
  private readonly lineLayerId = computed(() => `polygon-line-${this.id() || this.fallbackId}`);

  private readonly geoJson = computed<GeoJSON.FeatureCollection<GeoJSON.Polygon>>(() => ({
    type: 'FeatureCollection',
    features: this.coordinates().map((ring, index) => ({
      type: 'Feature',
      properties: { id: index },
      geometry: { type: 'Polygon', coordinates: [closeRing(ring)] },
    })),
  }));

  private readonly fillPaint = computed(() => ({
    'fill-color': this.fillColor(),
    'fill-opacity': this.fillOpacity(),
  }));

  private readonly linePaint = computed(() => ({
    'line-color': this.strokeColor(),
    'line-width': this.strokeWidth(),
    'line-opacity': this.strokeOpacity(),
    'line-dasharray': this.dashArray(),
  }));

  constructor() {
    useMapLayers({
      sourceId: this.sourceId,
      layerIds: () => [this.lineLayerId(), this.fillLayerId()],
      beforeId: this.beforeId,
      add: (map, beforeId) => {
        const source = this.sourceId();
        map.addSource(source, { type: 'geojson', data: this.geoJson() });
        map.addLayer({ id: this.fillLayerId(), type: 'fill', source }, beforeId);
        map.addLayer(
          {
            id: this.lineLayerId(),
            type: 'line',
            source,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
          },
          beforeId,
        );
        setPaint(map, this.fillLayerId(), this.fillPaint());
        setPaint(map, this.lineLayerId(), this.linePaint());
      },
    });

    syncWithMap((map) => setSourceData(map, this.sourceId(), this.geoJson()));
    syncWithMap((map) => setPaint(map, this.fillLayerId(), this.fillPaint()));
    syncWithMap((map) => setPaint(map, this.lineLayerId(), this.linePaint()));

    useLayerInteractions({
      layerId: this.fillLayerId,
      enabled: this.interactive,
      click: (event) => this.onClick.emit(event),
      enter: (event) => this.onMouseEnter.emit(event),
      leave: (event) => this.onMouseLeave.emit(event),
    });
  }
}
