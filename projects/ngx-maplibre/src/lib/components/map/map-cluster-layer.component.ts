import {
  Component,
  input,
  output,
  effect,
  Inject,
  signal,
  OnDestroy,
  OnInit,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { MAP_INSTANCE, MAP_LOADED } from '../../tokens/map.tokens';
import maplibregl from 'maplibre-gl';

@Component({
  selector: 'map-cluster-layer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class MapClusterLayerComponent<P = any> implements OnInit, OnDestroy {
  data = input.required<GeoJSON.FeatureCollection<GeoJSON.Point, P> | string>();
  clusterMaxZoom = input<number>(14);
  clusterRadius = input<number>(50);
  clusterColors = input<[string, string, string]>([
    '#51bbd6',
    '#f1f075',
    '#f28cb1',
  ]);
  clusterThresholds = input<[number, number]>([100, 750]);
  pointColor = input<string>('#3b82f6');

  onPointClick = output<{
    feature: GeoJSON.Feature<GeoJSON.Point, P>;
    coordinates: [number, number];
  }>();
  onClusterClick = output<{
    clusterId: number;
    coordinates: [number, number];
    pointCount: number;
  }>();

  private sourceId!: string;
  private clusterLayerId!: string;
  private clusterCountLayerId!: string;
  private unclusteredLayerId!: string;
  private instanceId = Math.random().toString(36).substring(2, 9);

  private mapInstance = inject(MAP_INSTANCE);
  private isLoaded = inject(MAP_LOADED);

  constructor() {
    // Sync GeoJSON data (for non-URL data)
    effect(() => {
      const data = this.data();
      if (!this.isLoaded() || !this.mapInstance() || typeof data === 'string')
        return;
      const map = this.mapInstance()!;
      const source = map.getSource(this.sourceId) as maplibregl.GeoJSONSource;
      if (source) {
        source.setData(data as any);
      }
    });

    // Sync styles
    effect(() => {
      if (!this.isLoaded() || !this.mapInstance()) return;
      const map = this.mapInstance()!;
      const colors = this.clusterColors();
      const thresholds = this.clusterThresholds();

      if (map.getLayer(this.clusterLayerId)) {
        map.setPaintProperty(this.clusterLayerId, 'circle-color', [
          'step',
          ['get', 'point_count'],
          colors[0],
          thresholds[0],
          colors[1],
          thresholds[1],
          colors[2],
        ]);
        map.setPaintProperty(this.clusterLayerId, 'circle-radius', [
          'step',
          ['get', 'point_count'],
          20,
          thresholds[0],
          30,
          thresholds[1],
          40,
        ]);
      }

      if (map.getLayer(this.unclusteredLayerId)) {
        map.setPaintProperty(
          this.unclusteredLayerId,
          'circle-color',
          this.pointColor()
        );
      }
    });

    // Main initialization
    effect(() => {
      const map = this.mapInstance();
      if (this.isLoaded() && map && this.sourceId) {
        if (!map.getSource(this.sourceId)) {
          map.addSource(this.sourceId, {
            type: 'geojson',
            data: this.data() as any,
            cluster: true,
            clusterMaxZoom: this.clusterMaxZoom(),
            clusterRadius: this.clusterRadius(),
          });

          map.addLayer({
            id: this.clusterLayerId,
            type: 'circle',
            source: this.sourceId,
            filter: ['has', 'point_count'],
            paint: {
              'circle-color': [
                'step',
                ['get', 'point_count'],
                this.clusterColors()[0],
                this.clusterThresholds()[0],
                this.clusterColors()[1],
                this.clusterThresholds()[1],
                this.clusterColors()[2],
              ],
              'circle-radius': [
                'step',
                ['get', 'point_count'],
                20,
                this.clusterThresholds()[0],
                30,
                this.clusterThresholds()[1],
                40,
              ],
              'circle-stroke-width': 1,
              'circle-stroke-color': '#fff',
              'circle-opacity': 0.85,
            },
          });

          map.addLayer({
            id: this.clusterCountLayerId,
            type: 'symbol',
            source: this.sourceId,
            filter: ['has', 'point_count'],
            layout: {
              'text-field': '{point_count_abbreviated}',
              'text-font': ['Open Sans Regular'], // Note: font depends on map style
              'text-size': 12,
            },
            paint: { 'text-color': '#fff' },
          });

          map.addLayer({
            id: this.unclusteredLayerId,
            type: 'circle',
            source: this.sourceId,
            filter: ['!', ['has', 'point_count']],
            paint: {
              'circle-color': this.pointColor(),
              'circle-radius': 5,
              'circle-stroke-width': 2,
              'circle-stroke-color': '#fff',
            },
          });

          this.setupInteractions(map);
        }
      }
    });
  }

  ngOnInit() {
    this.sourceId = `cluster-source-${this.instanceId}`;
    this.clusterLayerId = `clusters-${this.instanceId}`;
    this.clusterCountLayerId = `cluster-count-${this.instanceId}`;
    this.unclusteredLayerId = `unclustered-point-${this.instanceId}`;
  }

  private setupInteractions(map: maplibregl.Map) {
    map.on('click', this.clusterLayerId, async (e: any) => {
      const features = map.queryRenderedFeatures(e.point, {
        layers: [this.clusterLayerId],
      });
      if (!features.length) return;

      const feature = features[0];
      const clusterId = feature.properties?.['cluster_id'] as number;
      const pointCount = feature.properties?.['point_count'] as number;
      const coordinates = (feature.geometry as GeoJSON.Point)
        .coordinates as [number, number];

      if ((this.onClusterClick as any).observed) {
        this.onClusterClick.emit({ clusterId, coordinates, pointCount });
      } else {
        const source = map.getSource(this.sourceId) as maplibregl.GeoJSONSource;
        const zoom = await source.getClusterExpansionZoom(clusterId);
        map.easeTo({ center: coordinates, zoom });
      }
    });

    map.on('click', this.unclusteredLayerId, (e: any) => {
      if (!(this.onPointClick as any).observed || !e.features?.length) return;

      const feature = e.features[0];
      const coordinates = (feature.geometry as GeoJSON.Point).coordinates.slice() as [
        number,
        number
      ];

      // Handle world copies
      while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
        coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
      }

      this.onPointClick.emit({
        feature: feature as unknown as GeoJSON.Feature<GeoJSON.Point, P>,
        coordinates,
      });
    });

    const setCursor = (cursor: string) =>
      (map.getCanvas().style.cursor = cursor);
    map.on('mouseenter', this.clusterLayerId, () => setCursor('pointer'));
    map.on('mouseleave', this.clusterLayerId, () => setCursor(''));
    map.on('mouseenter', this.unclusteredLayerId, () =>
      (this.onPointClick as any).observed && setCursor('pointer')
    );
    map.on('mouseleave', this.unclusteredLayerId, () => setCursor(''));
  }

  ngOnDestroy() {
    const map = this.mapInstance();
    if (map) {
      try {
        if (map.getLayer(this.unclusteredLayerId))
          map.removeLayer(this.unclusteredLayerId);
        if (map.getLayer(this.clusterCountLayerId))
          map.removeLayer(this.clusterCountLayerId);
        if (map.getLayer(this.clusterLayerId))
          map.removeLayer(this.clusterLayerId);
        if (map.getSource(this.sourceId)) map.removeSource(this.sourceId);
      } catch (e) {}
    }
  }
}
