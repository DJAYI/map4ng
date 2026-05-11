import {
  Component,
  input,
  output,
  effect,
  OnDestroy,
  OnInit,
  ChangeDetectionStrategy,
  inject,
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
  coordinates = input.required<[number, number][][]>();
  id = input<string>();
  fillColor = input<string>('#3b82f6');
  fillOpacity = input<number>(0.2);
  strokeColor = input<string>('#3b82f6');
  strokeWidth = input<number>(2);
  strokeOpacity = input<number>(0.8);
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
    effect(() => {
      const map = this.mapInstance();
      if (!this.isLoaded() || !map || !this.sourceId) return;

      const source = map.getSource(this.sourceId) as maplibregl.GeoJSONSource;
      if (source) {
        source.setData(this.buildGeoJSON());
      }
    });

    effect(() => {
      const map = this.mapInstance();
      if (!this.isLoaded() || !map || !map.getLayer(this.fillLayerId)) return;

      map.setPaintProperty(this.fillLayerId, 'fill-color', this.fillColor());
      map.setPaintProperty(this.fillLayerId, 'fill-opacity', this.fillOpacity());
    });

    effect(() => {
      const map = this.mapInstance();
      if (!this.isLoaded() || !map || !map.getLayer(this.lineLayerId)) return;

      map.setPaintProperty(this.lineLayerId, 'line-color', this.strokeColor());
      map.setPaintProperty(this.lineLayerId, 'line-width', this.strokeWidth());
      map.setPaintProperty(this.lineLayerId, 'line-opacity', this.strokeOpacity());
      if (this.dashArray()) {
        map.setPaintProperty(this.lineLayerId, 'line-dasharray', this.dashArray());
      }
    });

    effect(() => {
      const map = this.mapInstance();
      if (this.isLoaded() && map && this.sourceId) {
        if (!map.getSource(this.sourceId)) {
          this.addLayers(map);
        }
      }
    });
  }

  ngOnInit() {
    this.sourceId = `polygon-source-${this.id() || this.instanceId}`;
    this.fillLayerId = `polygon-fill-${this.id() || this.instanceId}`;
    this.lineLayerId = `polygon-line-${this.id() || this.instanceId}`;
  }

  private addLayers(map: maplibregl.Map) {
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
