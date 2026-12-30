import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  MapClusterLayerComponent,
  MapComponent,
  MapControlsComponent,
  MapPolygonComponent,
} from 'mapng';

@Component({
  imports: [MapClusterLayerComponent, MapComponent, MapControlsComponent, MapPolygonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  template: `
    <p role="status" class="px-4 py-2 text-sm">{{ message() }}</p>
    <map-gl class="min-h-0 flex-1" [center]="[-3.7, 40.4]" [zoom]="5">
      <map-polygon [coordinates]="area" (onClick)="message.set('Has pulsado el polígono.')" />
      <map-cluster-layer
        [data]="points"
        (onPointClick)="message.set('Punto ' + $event.feature.properties?.['id'])"
      />
      <map-controls />
    </map-gl>
  `,
})
export class DataPage {
  protected readonly message = signal('Pulsa un cluster para acercarte, o el polígono.');

  protected readonly area: [number, number][][] = [
    [
      [-7, 38],
      [-1, 38],
      [-1, 42],
      [-7, 42],
      [-7, 38],
    ],
  ];

  /** Points on a spiral: evenly spread, and always the same. */
  protected readonly points: GeoJSON.FeatureCollection<GeoJSON.Point> = {
    type: 'FeatureCollection',
    features: Array.from({ length: 300 }, (_, id) => ({
      type: 'Feature',
      properties: { id },
      geometry: {
        type: 'Point',
        coordinates: [
          -3.7 + 0.35 * Math.sqrt(id) * Math.cos(id),
          40.4 + 0.25 * Math.sqrt(id) * Math.sin(id),
        ],
      },
    })),
  };
}
