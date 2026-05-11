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
  selector: 'map-route',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class MapRouteComponent implements OnInit, OnDestroy {
  coordinates = input.required<[number, number][]>();
  id = input<string>();
  color = input<string>('#3b82f6');
  width = input<number>(3);
  opacity = input<number>(0.8);
  dashArray = input<number[]>();
  interactive = input<boolean>(true);

  onClick = output<void>();
  onMouseEnter = output<void>();
  onMouseLeave = output<void>();

  private sourceId!: string;
  private layerId!: string;
  private instanceId = Math.random().toString(36).substring(2, 9);

  private mapInstance = inject(MAP_INSTANCE);
  private isLoaded = inject(MAP_LOADED);

  constructor() {
    // Sync coordinates
    effect(() => {
      if (
        !this.isLoaded() ||
        !this.mapInstance() ||
        this.coordinates().length < 2
      )
        return;
      const map = this.mapInstance()!;
      const source = map.getSource(this.sourceId) as maplibregl.GeoJSONSource;
      if (source) {
        source.setData({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: this.coordinates() },
        });
      }
    });

    // Sync paint properties
    effect(() => {
      if (!this.isLoaded() || !this.mapInstance()) return;
      const map = this.mapInstance()!;
      if (map.getLayer(this.layerId)) {
        map.setPaintProperty(this.layerId, 'line-color', this.color());
        map.setPaintProperty(this.layerId, 'line-width', this.width());
        map.setPaintProperty(this.layerId, 'line-opacity', this.opacity());
        if (this.dashArray()) {
          map.setPaintProperty(this.layerId, 'line-dasharray', this.dashArray());
        }
      }
    });

    // Main initialization
    effect(() => {
      const map = this.mapInstance();
      if (this.isLoaded() && map && this.sourceId) {
        if (!map.getSource(this.sourceId)) {
          map.addSource(this.sourceId, {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: {},
              geometry: { type: 'LineString', coordinates: this.coordinates() },
            },
          });

          map.addLayer({
            id: this.layerId,
            type: 'line',
            source: this.sourceId,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': this.color(),
              'line-width': this.width(),
              'line-opacity': this.opacity(),
              ...(this.dashArray() && { 'line-dasharray': this.dashArray() }),
            },
          });

          if (this.interactive()) {
            map.on('click', this.layerId, () => this.onClick.emit());
            map.on('mouseenter', this.layerId, () => {
              map.getCanvas().style.cursor = 'pointer';
              this.onMouseEnter.emit();
            });
            map.on('mouseleave', this.layerId, () => {
              map.getCanvas().style.cursor = '';
              this.onMouseLeave.emit();
            });
          }
        }
      }
    });
  }

  ngOnInit() {
    this.sourceId = `route-source-${this.id() || this.instanceId}`;
    this.layerId = `route-layer-${this.id() || this.instanceId}`;
  }

  ngOnDestroy() {
    const map = this.mapInstance();
    if (map) {
      try {
        if (map.getLayer(this.layerId)) map.removeLayer(this.layerId);
        if (map.getSource(this.sourceId)) map.removeSource(this.sourceId);
      } catch (e) {}
    }
  }
}
