import {
  Component,
  input,
  output,
  effect,
  Inject,
  signal,
  ViewEncapsulation,
  OnDestroy,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { MAP_INSTANCE } from '../../tokens/map.tokens';
import { Map } from 'maplibre-gl';

@Component({
  selector: 'map-controls',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      [class]="
        'absolute z-10 flex flex-col gap-1.5 ' +
        positionClass +
        ' ' +
        className()
      "
    >
      @if (showZoom()) {
        <div
          class="border-border bg-background flex flex-col overflow-hidden rounded-md border shadow-sm [&>button:not(:last-child)]:border-b"
        >
          <button
            (click)="handleZoomIn()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent dark:hover:bg-accent/40 focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50"
            aria-label="Zoom in"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="size-4"
            >
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
          <button
            (click)="handleZoomOut()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent dark:hover:bg-accent/40 focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50"
            aria-label="Zoom out"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="size-4"
            >
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
        </div>
      }
      @if (showCompass()) {
        <div
          class="border-border bg-background flex flex-col overflow-hidden rounded-md border shadow-sm"
        >
          <button
            (click)="handleResetBearing()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent dark:hover:bg-accent/40 focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50"
            aria-label="Reset bearing to north"
          >
            <svg
              viewBox="0 0 24 24"
              class="size-5 transition-transform duration-200"
              [style.transform]="compassTransform()"
              style="transform-style: preserve-3d"
            >
              <path d="M12 2L16 12H12V2Z" class="fill-red-500" />
              <path d="M12 2L8 12H12V2Z" class="fill-red-300" />
              <path d="M12 22L16 12H12V22Z" class="fill-muted-foreground/60" />
              <path d="M12 22L8 12H12V22Z" class="fill-muted-foreground/30" />
            </svg>
          </button>
        </div>
      }
      @if (showLocate()) {
        <div
          class="border-border bg-background flex flex-col overflow-hidden rounded-md border shadow-sm"
        >
          <button
            (click)="handleLocate()"
            [disabled]="waitingForLocation()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent dark:hover:bg-accent/40 focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50"
            aria-label="Find my location"
          >
            @if (waitingForLocation()) {
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="size-4 animate-spin"
              >
                <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
              </svg>
            } @else {
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="size-4"
              >
                <line x1="2" y1="12" x2="5" y2="12"></line>
                <line x1="19" y1="12" x2="22" y2="12"></line>
                <line x1="12" y1="2" x2="12" y2="5"></line>
                <line x1="12" y1="19" x2="12" y2="22"></line>
                <circle cx="12" cy="12" r="7"></circle>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            }
          </button>
        </div>
      }
      @if (showFullscreen()) {
        <div
          class="border-border bg-background flex flex-col overflow-hidden rounded-md border shadow-sm"
        >
          <button
            (click)="handleFullscreen()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent dark:hover:bg-accent/40 focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50"
            aria-label="Toggle fullscreen"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="size-4"
            >
              <path d="M8 3H5a2 2 0 0 0-2 2v3"></path>
              <path d="M21 8V5a2 2 0 0 0-2-2h-3"></path>
              <path d="M3 16v3a2 2 0 0 0 2 2h3"></path>
              <path d="M16 21h3a2 2 0 0 0 2-2v-3"></path>
            </svg>
          </button>
        </div>
      }
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
})
export class MapControlsComponent {
  position = input<
    'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  >('bottom-right');
  showZoom = input<boolean>(true);
  showCompass = input<boolean>(false);
  showLocate = input<boolean>(false);
  showFullscreen = input<boolean>(false);
  className = input<string>('');
  onLocate = output<{ longitude: number; latitude: number }>();

  waitingForLocation = signal(false);
  compassTransform = signal('rotateX(0deg) rotateZ(0deg)');

  get positionClass() {
    const pos = this.position();
    if (pos === 'top-left') return 'top-2 left-2';
    if (pos === 'top-right') return 'top-2 right-2';
    if (pos === 'bottom-left') return 'bottom-2 left-2';
    return 'bottom-10 right-2';
  }

  private mapInstance = inject(MAP_INSTANCE);

  constructor() {
    effect((onCleanup) => {
      const map = this.mapInstance();
      if (!map) return;

      const updateRotation = () => {
        this.compassTransform.set(
          `rotateX(${map.getPitch()}deg) rotateZ(${-map.getBearing()}deg)`
        );
      };

      map.on('rotate', updateRotation);
      map.on('pitch', updateRotation);
      updateRotation();

      onCleanup(() => {
        map.off('rotate', updateRotation);
        map.off('pitch', updateRotation);
      });
    });
  }

  handleZoomIn() {
    const map = this.mapInstance();
    if (map) map.zoomTo(map.getZoom() + 1, { duration: 300 });
  }

  handleZoomOut() {
    const map = this.mapInstance();
    if (map) map.zoomTo(map.getZoom() - 1, { duration: 300 });
  }

  handleResetBearing() {
    const map = this.mapInstance();
    if (map) map.resetNorthPitch({ duration: 300 });
  }

  handleLocate() {
    const map = this.mapInstance();
    if (!map) return;

    this.waitingForLocation.set(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            longitude: pos.coords.longitude,
            latitude: pos.coords.latitude,
          };
          map.flyTo({
            center: [coords.longitude, coords.latitude],
            zoom: 14,
            duration: 1500,
          });
          this.onLocate.emit(coords);
          this.waitingForLocation.set(false);
        },
        () => this.waitingForLocation.set(false)
      );
    } else {
      this.waitingForLocation.set(false);
    }
  }

  handleFullscreen() {
    const map = this.mapInstance();
    if (!map) return;
    const container = map.getContainer();
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      container.requestFullscreen();
    }
  }
}
