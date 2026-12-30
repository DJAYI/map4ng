import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { LineLayerSpecification } from 'maplibre-gl';
import {
  createLayerId,
  setPaint,
  setSourceData,
  syncWithMap,
  useLayerInteractions,
  useMapLayers,
} from '../../utils/map-layer.utils';

@Component({
  selector: 'map-route',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class MapRouteComponent {
  readonly coordinates = input.required<[number, number][]>();
  readonly color = input('#3b82f6');
  readonly width = input(3);
  readonly opacity = input(0.8);
  readonly id = input<string>();
  readonly dashArray = input<number[]>();
  readonly interactive = input(true);

  readonly onClick = output<void>();
  readonly onMouseEnter = output<void>();
  readonly onMouseLeave = output<void>();

  private readonly fallbackId = createLayerId();
  private readonly sourceId = computed(() => `route-source-${this.id() || this.fallbackId}`);
  private readonly layerId = computed(() => `route-layer-${this.id() || this.fallbackId}`);

  private readonly geoJson = computed<GeoJSON.FeatureCollection<GeoJSON.LineString>>(() => {
    const coordinates = this.coordinates();
    return {
      type: 'FeatureCollection',
      // A line needs two points: with fewer, the route is empty.
      features:
        coordinates.length < 2
          ? []
          : [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } }],
    };
  });

  private readonly paint = computed<LineLayerSpecification['paint']>(() => ({
    'line-color': this.color(),
    'line-width': this.width(),
    'line-opacity': this.opacity(),
    'line-dasharray': this.dashArray(),
  }));

  constructor() {
    useMapLayers({
      sourceId: this.sourceId,
      layerIds: () => [this.layerId()],
      add: (map, beforeId) => {
        map.addSource(this.sourceId(), { type: 'geojson', data: this.geoJson() });
        map.addLayer(
          {
            id: this.layerId(),
            type: 'line',
            source: this.sourceId(),
            layout: { 'line-join': 'round', 'line-cap': 'round' },
          },
          beforeId,
        );
        setPaint(map, this.layerId(), this.paint()!);
      },
    });

    syncWithMap((map) => setSourceData(map, this.sourceId(), this.geoJson()));
    syncWithMap((map) => setPaint(map, this.layerId(), this.paint()!));

    useLayerInteractions({
      layerId: this.layerId,
      enabled: this.interactive,
      click: () => this.onClick.emit(),
      enter: () => this.onMouseEnter.emit(),
      leave: () => this.onMouseLeave.emit(),
    });
  }
}
