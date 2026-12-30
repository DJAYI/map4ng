import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  LucideLoaderCircle,
  LucideMapPin,
  LucideMaximize,
  LucideMinus,
  LucidePlus,
} from '@lucide/angular';
import { MAP_LABELS } from '../../tokens/map-labels';
import { MAP_INSTANCE } from '../../tokens/map.tokens';

export type MapControlsPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface MapLocateError {
  code: 'unsupported' | 'permission-denied' | 'position-unavailable' | 'timeout';
  /** Technical description from the browser. Not meant to be shown to the user. */
  message: string;
}

/** By `GeolocationPositionError.code`. */
const LOCATE_ERROR_CODES: Record<number, MapLocateError['code']> = {
  1: 'permission-denied',
  2: 'position-unavailable',
  3: 'timeout',
};

const POSITION_CLASSES: Record<MapControlsPosition, string> = {
  'top-left': 'top-2 left-2',
  'top-right': 'top-2 right-2',
  'bottom-left': 'bottom-2 left-2',
  // Leaves room for the attribution.
  'bottom-right': 'bottom-10 right-2',
};

@Component({
  selector: 'map-controls',
  imports: [LucidePlus, LucideMinus, LucideMapPin, LucideMaximize, LucideLoaderCircle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="'absolute z-10 flex flex-col gap-1.5 ' + positionClass() + ' ' + className()">
      @if (showZoom()) {
        <div
          class="flex flex-col overflow-hidden rounded-md border border-border bg-background shadow-sm"
        >
          <button
            type="button"
            (click)="handleZoomIn()"
            class="flex size-8 items-center justify-center border-b border-border transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            [attr.aria-label]="labels().zoomIn"
          >
            <svg lucidePlus class="size-4"></svg>
          </button>
          <button
            type="button"
            (click)="handleZoomOut()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            [attr.aria-label]="labels().zoomOut"
          >
            <svg lucideMinus class="size-4"></svg>
          </button>
        </div>
      }

      @if (showCompass()) {
        <div
          class="flex flex-col overflow-hidden rounded-md border border-border bg-background shadow-sm"
        >
          <button
            type="button"
            (click)="handleResetBearing()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            [attr.aria-label]="labels().resetBearing"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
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
          class="flex flex-col overflow-hidden rounded-md border border-border bg-background shadow-sm"
        >
          <button
            type="button"
            (click)="handleLocate()"
            [disabled]="waitingForLocation()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            [attr.aria-label]="labels().locate"
          >
            @if (waitingForLocation()) {
              <svg lucideLoaderCircle class="size-4 animate-spin"></svg>
            } @else {
              <svg lucideMapPin class="size-4"></svg>
            }
          </button>
        </div>
      }

      @if (showFullscreen()) {
        <div
          class="flex flex-col overflow-hidden rounded-md border border-border bg-background shadow-sm"
        >
          <button
            type="button"
            (click)="handleFullscreen()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            [attr.aria-label]="labels().fullscreen"
          >
            <svg lucideMaximize class="size-4"></svg>
          </button>
        </div>
      }
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
})
export class MapControlsComponent {
  readonly position = input<MapControlsPosition>('bottom-right');
  readonly showZoom = input(true);
  readonly showCompass = input(false);
  readonly showLocate = input(false);
  readonly showFullscreen = input(false);
  readonly className = input('');
  readonly onLocate = output<{ longitude: number; latitude: number }>();
  readonly onLocateError = output<MapLocateError>();

  protected readonly labels = inject(MAP_LABELS);
  protected readonly waitingForLocation = signal(false);
  protected readonly compassTransform = signal('rotateX(0deg) rotateZ(0deg)');
  protected readonly positionClass = computed(() => POSITION_CLASSES[this.position()]);

  private readonly mapInstance = inject(MAP_INSTANCE);
  private isDestroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.isDestroyed = true));

    effect((onCleanup) => {
      const map = this.mapInstance();
      if (!map) return;

      const updateCompass = () => {
        this.compassTransform.set(`rotateX(${map.getPitch()}deg) rotateZ(${-map.getBearing()}deg)`);
      };

      updateCompass();
      map.on('rotate', updateCompass);
      map.on('pitch', updateCompass);
      onCleanup(() => {
        map.off('rotate', updateCompass);
        map.off('pitch', updateCompass);
      });
    });
  }

  handleZoomIn(): void {
    const map = this.mapInstance();
    map?.zoomTo(map.getZoom() + 1, { duration: 300 });
  }

  handleZoomOut(): void {
    const map = this.mapInstance();
    map?.zoomTo(map.getZoom() - 1, { duration: 300 });
  }

  handleResetBearing(): void {
    this.mapInstance()?.resetNorthPitch({ duration: 300 });
  }

  handleLocate(): void {
    if (!this.mapInstance()) return;
    if (!('geolocation' in navigator)) {
      this.onLocateError.emit({ code: 'unsupported', message: 'Geolocation is not supported' });
      return;
    }

    this.waitingForLocation.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords: { longitude, latitude } }) => {
        // The user can take a while to grant the permission.
        if (this.isDestroyed) return;
        this.waitingForLocation.set(false);
        this.mapInstance()?.flyTo({ center: [longitude, latitude], zoom: 14, duration: 1500 });
        this.onLocate.emit({ longitude, latitude });
      },
      ({ code, message }) => {
        if (this.isDestroyed) return;
        this.waitingForLocation.set(false);
        this.onLocateError.emit({
          code: LOCATE_ERROR_CODES[code] ?? 'position-unavailable',
          message,
        });
      },
    );
  }

  async handleFullscreen(): Promise<void> {
    const container = this.mapInstance()?.getContainer();
    if (!container) return;
    // The controls and the overlay are siblings of the map container, inside <map-gl>.
    const target = container.closest('map-gl') ?? container;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await target.requestFullscreen();
    } catch {
      // Not supported (iPhone) or not allowed by the browser: the map stays as it is.
    }
  }
}
