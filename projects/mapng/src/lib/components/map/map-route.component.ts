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

@Component({
  selector: 'map-route',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class MapRouteComponent implements OnInit, OnDestroy {
  // Stateful inputs as models
  coordinates = model.required<[number, number][]>();
  color = model<string>('#3b82f6');
  width = model<number>(3);
  opacity = model<number>(0.8);
  
  // Configuration inputs
  id = input<string>();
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
    afterNextRender(() => {
      const map = this.mapInstance();
      if (this.isLoaded() && map && this.sourceId) {
        if (!map.getSource(this.sourceId)) {
          this.addLayers(map);
        }
      }
    });

    // Sync coordinates
    effect(() => {
      const coords = this.coordinates();
      if (
        !this.isLoaded() ||
        !this.mapInstance() ||
        coords.length < 2 ||
        !this.sourceId
      )
        return;
      const map = this.mapInstance()!;
      const source = map.getSource(this.sourceId) as maplibregl.GeoJSONSource;
      if (source) {
        source.setData({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: coords },
        });
      }
    });

    // Sync paint properties
    effect(() => {
      const color = this.color();
      const width = this.width();
      const opacity = this.opacity();
      const dash = this.dashArray();
      
      if (!this.isLoaded() || !this.mapInstance()) return;
      const map = this.mapInstance()!;
      if (map.getLayer(this.layerId)) {
        map.setPaintProperty(this.layerId, 'line-color', color);
        map.setPaintProperty(this.layerId, 'line-width', width);
        map.setPaintProperty(this.layerId, 'line-opacity', opacity);
        if (dash) {
          map.setPaintProperty(this.layerId, 'line-dasharray', dash);
        }
      }
    });
  }

  ngOnInit() {
    this.sourceId = `route-source-${this.id() || this.instanceId}`;
    this.layerId = `route-layer-${this.id() || this.instanceId}`;
  }

  private addLayers(map: maplibregl.Map) {
    if (map.getSource(this.sourceId)) return;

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
