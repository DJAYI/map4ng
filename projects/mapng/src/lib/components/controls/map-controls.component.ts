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
  afterNextRender,
} from '@angular/core';
import { MAP_INSTANCE } from '../../tokens/map.tokens';
import { Map } from 'maplibre-gl';
import { 
  LucidePlus, 
  LucideMinus, 
  LucideMapPin, 
  LucideMaximize, 
  LucideLoaderCircle,
  provideLucideIcons
} from '@lucide/angular';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'map-controls',
  standalone: true,
  imports: [
    CommonModule, 
    LucidePlus, 
    LucideMinus, 
    LucideMapPin, 
    LucideMaximize, 
    LucideLoaderCircle
  ],
  providers: [
    provideLucideIcons(
      LucidePlus, 
      LucideMinus, 
      LucideMapPin, 
      LucideMaximize, 
      LucideLoaderCircle
    )
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="absolute z-10 flex flex-col gap-1.5"
      [class]="positionClasses"
      [class]="className()"
    >
      @if (showZoom()) {
        <div
          class="flex flex-col overflow-hidden rounded-md border border-border bg-background shadow-sm"
        >
          <button
            (click)="handleZoomIn()"
            class="flex size-8 items-center justify-center border-b border-border transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            aria-label="Zoom in"
          >
            <svg lucidePlus class="size-4"></svg>
          </button>
          <button
            (click)="handleZoomOut()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            aria-label="Zoom out"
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
            (click)="handleResetBearing()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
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
          class="flex flex-col overflow-hidden rounded-md border border-border bg-background shadow-sm"
        >
          <button
            (click)="handleLocate()"
            [disabled]="waitingForLocation()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            aria-label="Find my location"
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
            (click)="handleFullscreen()"
            class="flex size-8 items-center justify-center transition-all first:rounded-t-md last:rounded-b-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
            aria-label="Toggle fullscreen"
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
  position = input<'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'>('bottom-right');
  showZoom = input<boolean>(true);
  showCompass = input<boolean>(false);
  showLocate = input<boolean>(false);
  showFullscreen = input<boolean>(false);
  className = input<string>('');
  onLocate = output<{ longitude: number; latitude: number }>();

  waitingForLocation = signal(false);
  compassTransform = signal('rotateX(0deg) rotateZ(0deg)');

  get positionClasses(): string {
    const pos = this.position();
    const classes = {
      'top-left': 'top-2 left-2',
      'top-right': 'top-2 right-2',
      'bottom-left': 'bottom-2 left-2',
      'bottom-right': 'bottom-10 right-2',
    };
    return classes[pos];
  }

  private mapInstance = inject(MAP_INSTANCE);

  constructor() {
    afterNextRender(() => {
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
    });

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
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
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
    if (typeof document !== 'undefined') {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        container.requestFullscreen();
      }
    }
  }
}
