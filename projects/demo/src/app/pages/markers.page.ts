import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  MapComponent,
  MapControlsComponent,
  MapLocateError,
  MapMarkerComponent,
  MarkerContentComponent,
  MarkerLabelComponent,
  MarkerPopupComponent,
  MarkerPosition,
  MarkerTooltipComponent,
} from 'mapng';

const LOCATE_ERRORS: Record<MapLocateError['code'], string> = {
  unsupported: 'Este navegador no permite obtener la ubicación.',
  'permission-denied': 'No has dado permiso para usar tu ubicación.',
  'position-unavailable': 'No se ha podido obtener tu ubicación.',
  timeout: 'La ubicación ha tardado demasiado.',
};

@Component({
  imports: [
    MapComponent,
    MapControlsComponent,
    MapMarkerComponent,
    MarkerContentComponent,
    MarkerLabelComponent,
    MarkerPopupComponent,
    MarkerTooltipComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  template: `
    <p role="status" class="px-4 py-2 text-sm">{{ message() }}</p>
    <map-gl class="min-h-0 flex-1" [center]="[-3.7, 40.42]" [zoom]="12">
      @for (place of places; track place.name) {
        <map-marker
          [longitude]="place.position[0]"
          [latitude]="place.position[1]"
          [ariaLabel]="place.name"
        >
          <marker-tooltip>{{ place.name }}</marker-tooltip>
          <marker-popup [closeButton]="true">
            <p class="pr-4 text-sm font-medium">{{ place.name }}</p>
            <p class="text-xs">{{ place.description }}</p>
          </marker-popup>
        </map-marker>
      }

      <map-marker
        [longitude]="-3.72"
        [latitude]="40.4"
        [draggable]="true"
        (onDragEnd)="showPosition($event)"
      >
        <marker-content>
          <div class="size-5 rounded-full border-2 border-white bg-red-500 shadow-lg"></div>
          <marker-label position="bottom">Arrástrame</marker-label>
        </marker-content>
      </map-marker>

      <map-controls
        [showCompass]="true"
        [showLocate]="true"
        [showFullscreen]="true"
        (onLocateError)="showLocateError($event)"
      />
    </map-gl>
  `,
})
export class MarkersPage {
  protected readonly message = signal('Pulsa un marcador, o arrastra el rojo.');
  protected readonly places: { name: string; description: string; position: [number, number] }[] = [
    {
      name: 'Museo del Prado',
      description: 'Pintura europea de los siglos XII a XX.',
      position: [-3.6921, 40.4138],
    },
    {
      name: 'Palacio Real',
      description: 'Residencia oficial del rey de España.',
      position: [-3.7143, 40.418],
    },
  ];

  protected showPosition({ lng, lat }: MarkerPosition): void {
    this.message.set(`Nueva posición: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
  }

  protected showLocateError({ code }: MapLocateError): void {
    this.message.set(LOCATE_ERRORS[code]);
  }
}
