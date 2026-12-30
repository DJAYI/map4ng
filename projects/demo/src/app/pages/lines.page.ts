import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  MapArcComponent,
  MapArcDatum,
  MapComponent,
  MapControlsComponent,
  MapRouteComponent,
} from 'mapng';

interface Lane extends MapArcDatum {
  name: string;
  mode: 'air' | 'sea';
}

@Component({
  imports: [MapArcComponent, MapComponent, MapControlsComponent, MapRouteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  template: `
    <p role="status" class="px-4 py-2 text-sm">
      {{ hovered() ?? 'Pasa el ratón por un arco. Los del Pacífico toman el camino corto.' }}
    </p>
    <map-gl class="min-h-0 flex-1" [center]="[0, 25]" [zoom]="1">
      <map-arc
        [data]="lanes"
        [paint]="{
          'line-color': ['match', ['get', 'mode'], 'air', '#8b5cf6', '#10b981'],
          'line-width': 2,
        }"
        [hoverPaint]="{ 'line-width': 5 }"
        (onHover)="hovered.set($event?.arc?.name ?? null)"
      />
      <map-route [coordinates]="route" color="#ef4444" [width]="3" [dashArray]="[2, 2]" />
      <map-controls />
    </map-gl>
  `,
})
export class LinesPage {
  protected readonly hovered = signal<string | null>(null);
  protected readonly lanes: Lane[] = [
    { id: 1, name: 'Shanghái – Los Ángeles', from: [121.5, 31.2], to: [-118.2, 34], mode: 'sea' },
    { id: 2, name: 'Sídney – Santiago', from: [151.2, -33.9], to: [-70.7, -33.4], mode: 'air' },
    { id: 3, name: 'Madrid – Bogotá', from: [-3.7, 40.4], to: [-74.1, 4.7], mode: 'air' },
  ];
  protected readonly route: [number, number][] = [
    [-3.7, 40.4],
    [2.35, 48.86],
    [13.4, 52.52],
    [21, 52.23],
  ];
}
