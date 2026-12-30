import {
  ChangeDetectionStrategy,
  Component,
  InputSignal,
  computed,
  inject,
  input,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import type { GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent } from 'maplibre-gl';
import { Subject } from 'rxjs';
import { MAP_INSTANCE } from '../../tokens/map.tokens';
import {
  createLayerId,
  setPaint,
  setSourceData,
  syncWithMap,
  useLayerInteractions,
  useMapLayers,
} from '../../utils/map-layer.utils';

export interface MapClusterPointEvent<P = GeoJSON.GeoJsonProperties> {
  feature: GeoJSON.Feature<GeoJSON.Point, P>;
  coordinates: [number, number];
}

export interface MapClusterEvent {
  clusterId: number;
  coordinates: [number, number];
  pointCount: number;
}

@Component({
  selector: 'map-cluster-layer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class MapClusterLayerComponent<P = GeoJSON.GeoJsonProperties> {
  // Without an explicit type, the published one would depend on where @types/geojson is installed.
  readonly data: InputSignal<GeoJSON.FeatureCollection<GeoJSON.Point, P> | string> =
    input.required();
  readonly clusterMaxZoom = input(14);
  readonly clusterRadius = input(50);
  readonly clusterColors = input<[string, string, string]>(['#51bbd6', '#f1f075', '#f28cb1']);
  readonly clusterThresholds = input<[number, number]>([100, 750]);
  readonly pointColor = input('#3b82f6');
  /** Font of the cluster count. The glyphs of the map style must include it. */
  readonly textFont = input<string[]>(['Open Sans Regular']);

  // Subjects, because `output()` does not tell whether it has listeners.
  private readonly pointClicks = new Subject<MapClusterPointEvent<P>>();
  private readonly clusterClicks = new Subject<MapClusterEvent>();
  readonly onPointClick = outputFromObservable(this.pointClicks);
  /** Replaces the default behavior of zooming in to expand the cluster. */
  readonly onClusterClick = outputFromObservable(this.clusterClicks);

  private readonly mapInstance = inject(MAP_INSTANCE);
  private readonly instanceId = createLayerId();
  private readonly sourceId = `cluster-source-${this.instanceId}`;
  private readonly clusterLayerId = `clusters-${this.instanceId}`;
  private readonly countLayerId = `cluster-count-${this.instanceId}`;
  private readonly pointLayerId = `unclustered-point-${this.instanceId}`;

  private readonly geoJson = computed(() => this.data() as GeoJSON.FeatureCollection | string);
  private readonly clusterOptions = computed(() => ({
    clusterMaxZoom: this.clusterMaxZoom(),
    clusterRadius: this.clusterRadius(),
  }));

  // Last values given to the source, to avoid downloading or clustering the same data twice.
  private appliedData?: GeoJSON.FeatureCollection | string;
  private appliedOptions?: object;

  private readonly clusterPaint = computed(() => {
    const [small, medium, large] = this.clusterColors();
    const [mediumFrom, largeFrom] = this.clusterThresholds();
    const count = ['get', 'point_count'];
    return {
      'circle-color': ['step', count, small, mediumFrom, medium, largeFrom, large],
      'circle-radius': ['step', count, 20, mediumFrom, 30, largeFrom, 40],
    };
  });

  constructor() {
    useMapLayers({
      sourceId: () => this.sourceId,
      layerIds: () => [this.pointLayerId, this.countLayerId, this.clusterLayerId],
      add: (map) => this.addLayers(map),
    });

    syncWithMap((map) => {
      const data = this.geoJson();
      if (data === this.appliedData) return;
      this.appliedData = data;
      setSourceData(map, this.sourceId, data);
    });

    syncWithMap((map) => {
      const options = this.clusterOptions();
      if (options === this.appliedOptions) return;
      this.appliedOptions = options;
      map.getSource<GeoJSONSource>(this.sourceId)?.setClusterOptions({ cluster: true, ...options });
    });

    syncWithMap((map) => setPaint(map, this.clusterLayerId, this.clusterPaint()));
    syncWithMap((map) => setPaint(map, this.pointLayerId, { 'circle-color': this.pointColor() }));
    syncWithMap((map) => {
      const font = this.textFont();
      if (map.getLayer(this.countLayerId)) {
        map.setLayoutProperty(this.countLayerId, 'text-font', font);
      }
    });

    useLayerInteractions({
      layerId: () => this.clusterLayerId,
      click: (event) => this.handleClusterClick(event),
    });
    useLayerInteractions({
      layerId: () => this.pointLayerId,
      pointer: () => this.pointClicks.observed,
      click: (event) => this.handlePointClick(event),
    });
  }

  private addLayers(map: MapLibreMap): void {
    const source = this.sourceId;
    this.appliedData = this.geoJson();
    this.appliedOptions = this.clusterOptions();

    map.addSource(source, {
      type: 'geojson',
      data: this.appliedData,
      cluster: true,
      ...this.clusterOptions(),
    });
    map.addLayer({
      id: this.clusterLayerId,
      type: 'circle',
      source,
      filter: ['has', 'point_count'],
      paint: {
        'circle-stroke-width': 1,
        'circle-stroke-color': '#fff',
        'circle-opacity': 0.85,
      },
    });
    map.addLayer({
      id: this.countLayerId,
      type: 'symbol',
      source,
      filter: ['has', 'point_count'],
      layout: {
        'text-field': '{point_count_abbreviated}',
        'text-font': this.textFont(),
        'text-size': 12,
      },
      paint: { 'text-color': '#fff' },
    });
    map.addLayer({
      id: this.pointLayerId,
      type: 'circle',
      source,
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-color': this.pointColor(),
        'circle-radius': 5,
        'circle-stroke-width': 2,
        'circle-stroke-color': '#fff',
      },
    });
    setPaint(map, this.clusterLayerId, this.clusterPaint());
  }

  private async handleClusterClick(event: MapLayerMouseEvent): Promise<void> {
    const feature = event.features?.[0];
    if (!feature) return;

    const clusterId = feature.properties['cluster_id'] as number;
    const pointCount = feature.properties['point_count'] as number;
    const coordinates = (feature.geometry as GeoJSON.Point).coordinates as [number, number];

    if (this.clusterClicks.observed) {
      this.clusterClicks.next({ clusterId, coordinates, pointCount });
      return;
    }

    const map = event.target;
    try {
      const zoom = await map
        .getSource<GeoJSONSource>(this.sourceId)
        ?.getClusterExpansionZoom(clusterId);
      if (zoom !== undefined && this.mapInstance() === map) {
        map.easeTo({ center: coordinates, zoom });
      }
    } catch {
      // The data changed after the click and the cluster no longer exists.
    }
  }

  private handlePointClick(event: MapLayerMouseEvent): void {
    const feature = event.features?.[0];
    if (!feature) return;

    const [longitude, latitude] = (feature.geometry as GeoJSON.Point).coordinates;
    // With several copies of the world visible, use the one that was clicked.
    const worldOffset = Math.round((event.lngLat.lng - longitude) / 360) * 360;

    this.pointClicks.next({
      feature: feature as unknown as GeoJSON.Feature<GeoJSON.Point, P>,
      coordinates: [longitude + worldOffset, latitude],
    });
  }
}
