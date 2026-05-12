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
  selector: 'map-polygon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class MapPolygonComponent implements OnInit, OnDestroy {
  // Stateful inputs as models
  coordinates = model.required<[number, number][][]>();
  fillColor = model<string>('#3b82f6');
  fillOpacity = model<number>(0.2);
  strokeColor = model<string>('#3b82f6');
  strokeWidth = model<number>(2);
  strokeOpacity = model<number>(0.8);
  
  // Configuration inputs
  id = input<string>();
  dashArray = input<number[]>();
  interactive = input<boolean>(true);
  beforeId = input<string>();

  onClick = output<maplibregl.MapMouseEvent>();
  onMouseEnter = output<maplibregl.MapMouseEvent>();
  onMouseLeave = output<maplibregl.MapMouseEvent>();

  private sourceId!: string;
  private fillLayerId!: string;
  private lineLayerId!: string;
  private instanceId = Math.random().toString(36).substring(2, 9);

  private mapInstance = inject(MAP_INSTANCE);
  private isLoaded = inject(MAP_LOADED);

  private closeRing(ring: [number, number][]): [number, number][] {
    if (ring.length < 3) return ring;
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] === last[0] && first[1] === last[1]) return ring;
    return [...ring, first];
  }

  private buildGeoJSON(): GeoJSON.FeatureCollection {
    return {
      type: 'FeatureCollection',
      features: this.coordinates().map((ring, idx) => ({
        type: 'Feature' as const,
        properties: { id: idx },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [this.closeRing(ring)],
        },
      })),
    };
  }

  constructor() {
    afterNextRender(() => {
      const map = this.mapInstance();
      if (this.isLoaded() && map && this.sourceId) {
        if (!map.getSource(this.sourceId)) {
          this.addLayers(map);
        }
      }
    });

    // Reactive synchronization
    effect(() => {
      const map = this.mapInstance();
      const coords = this.coordinates();
      if (!this.isLoaded() || !map || !this.sourceId) return;

      const source = map.getSource(this.sourceId) as maplibregl.GeoJSONSource;
      if (source) {
        source.setData(this.buildGeoJSON());
      }
    });

    effect(() => {
      const map = this.mapInstance();
      const color = this.fillColor();
      const opacity = this.fillOpacity();
      if (!this.isLoaded() || !map || !map.getLayer(this.fillLayerId)) return;

      map.setPaintProperty(this.fillLayerId, 'fill-color', color);
      map.setPaintProperty(this.fillLayerId, 'fill-opacity', opacity);
    });

    effect(() => {
      const map = this.mapInstance();
      const color = this.strokeColor();
      const width = this.strokeWidth();
      const opacity = this.strokeOpacity();
      const dash = this.dashArray();
      
      if (!this.isLoaded() || !map || !map.getLayer(this.lineLayerId)) return;

      map.setPaintProperty(this.lineLayerId, 'line-color', color);
      map.setPaintProperty(this.lineLayerId, 'line-width', width);
      map.setPaintProperty(this.lineLayerId, 'line-opacity', opacity);
      if (dash) {
        map.setPaintProperty(this.lineLayerId, 'line-dasharray', dash);
      }
    });
  }

  ngOnInit() {
    this.sourceId = `polygon-source-${this.id() || this.instanceId}`;
    this.fillLayerId = `polygon-fill-${this.id() || this.instanceId}`;
    this.lineLayerId = `polygon-line-${this.id() || this.instanceId}`;
  }

  private addLayers(map: maplibregl.Map) {
    if (map.getSource(this.sourceId)) return;

    map.addSource(this.sourceId, {
      type: 'geojson',
      data: this.buildGeoJSON(),
    });

    map.addLayer(
      {
        id: this.fillLayerId,
        type: 'fill',
        source: this.sourceId,
        paint: {
          'fill-color': this.fillColor(),
          'fill-opacity': this.fillOpacity(),
        },
      },
      this.beforeId(),
    );

    map.addLayer(
      {
        id: this.lineLayerId,
        type: 'line',
        source: this.sourceId,
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': this.strokeColor(),
          'line-width': this.strokeWidth(),
          'line-opacity': this.strokeOpacity(),
          ...(this.dashArray() && { 'line-dasharray': this.dashArray() }),
        },
      },
      this.beforeId(),
    );

    if (this.interactive()) {
      map.on('click', this.fillLayerId, (e) => this.onClick.emit(e));
      map.on('mouseenter', this.fillLayerId, (e) => {
        map.getCanvas().style.cursor = 'pointer';
        this.onMouseEnter.emit(e);
      });
      map.on('mouseleave', this.fillLayerId, (e) => {
        map.getCanvas().style.cursor = '';
        this.onMouseLeave.emit(e);
      });
    }
  }

  private removeLayers(map: maplibregl.Map) {
    try {
      if (map.getLayer(this.lineLayerId)) map.removeLayer(this.lineLayerId);
      if (map.getLayer(this.fillLayerId)) map.removeLayer(this.fillLayerId);
      if (map.getSource(this.sourceId)) map.removeSource(this.sourceId);
    } catch {}
  }

  ngOnDestroy() {
    const map = this.mapInstance();
    if (map) this.removeLayers(map);
  }
}
