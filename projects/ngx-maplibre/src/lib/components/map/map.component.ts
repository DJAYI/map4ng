import {
  Component,
  ElementRef,
  ViewChild,
  input,
  output,
  effect,
  signal,
  OnDestroy,
  OnInit,
  Inject,
  PLATFORM_ID,
  untracked,
  ViewEncapsulation,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import maplibregl, {
  Map as MapLibreMap,
  MapOptions,
  ProjectionSpecification,
  StyleSpecification,
  LngLatLike,
} from 'maplibre-gl';
import { MAP_INSTANCE, MAP_LOADED, MAP_CONFIG, MapConfig } from '../../tokens/map.tokens';
import { MapThemeService, Theme } from '../../services/map-theme.service';

export type MapViewport = {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
};
export type MapStyleOption = string | StyleSpecification;
export type MapRef = MapLibreMap;

@Component({
  selector: 'map-gl',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'map-gl-host block h-full w-full overflow-hidden',
  },
  template: `
    <div #mapContainer class="map-gl-container relative h-full w-full overflow-hidden" [class]="className()">
      @if (!isLoaded() || loading()) {
        <div class="map-gl-loading absolute inset-0 z-10 flex items-center justify-center">
          <div class="flex gap-1">
            <span class="map-gl-pulse-dot rounded-full"></span>
            <span class="map-gl-pulse-dot rounded-full" style="animation-delay: 150ms"></span>
            <span class="map-gl-pulse-dot rounded-full" style="animation-delay: 300ms"></span>
          </div>
        </div>
      }
      @if (mapInstance()) {
        <ng-content></ng-content>
      }
    </div>
  `,
  styles: [`
    :root {
      --color-background: #ffffff;
      --color-foreground: #020817;
      --color-card: #ffffff;
      --color-card-foreground: #020817;
      --color-popover: #ffffff;
      --color-popover-foreground: #020817;
      --color-primary: #0f172a;
      --color-primary-foreground: #f8fafc;
      --color-secondary: #f1f5f9;
      --color-secondary-foreground: #0f172a;
      --color-muted: #f1f5f9;
      --color-muted-foreground: #64748b;
      --color-accent: #f1f5f9;
      --color-accent-foreground: #0f172a;
      --color-border: #e2e8f0;
      --color-input: #e2e8f0;
      --color-ring: #020817;
      --radius: 0.5rem;
    }

    .dark {
      --color-background: #020817;
      --color-foreground: #f8fafc;
      --color-card: #020817;
      --color-card-foreground: #f8fafc;
      --color-popover: #020817;
      --color-popover-foreground: #f8fafc;
      --color-primary: #f8fafc;
      --color-primary-foreground: #0f172a;
      --color-secondary: #1e293b;
      --color-secondary-foreground: #f8fafc;
      --color-muted: #1e293b;
      --color-muted-foreground: #94a3b8;
      --color-accent: #1e293b;
      --color-accent-foreground: #f8fafc;
      --color-border: #1e293b;
      --color-input: #1e293b;
      --color-ring: #cbd5e1;
    }

    .map-gl-host {
      background-color: var(--color-background);
      color: var(--color-foreground);
    }

    .map-gl-loading {
      background-color: color-mix(in srgb, var(--color-background) 50%, transparent);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
    }

    .map-gl-pulse-dot {
      width: 0.375rem;
      height: 0.375rem;
      background-color: color-mix(in srgb, var(--color-muted-foreground) 60%, transparent);
      animation: map-pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    }

    @keyframes map-pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: .5; }
    }

    .maplibregl-popup-content { 
      background: transparent !important; 
      box-shadow: none !important; 
      padding: 0 !important; 
      border-radius: 0 !important; 
    }
    .maplibregl-popup-tip { 
      display: none !important; 
    }

    .animate-in {
      animation-duration: 200ms;
      animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
      animation-fill-mode: forwards;
    }

    .fade-in-0 { animation-name: map-fade-in; }
    .zoom-in-95 { animation-name: map-zoom-in; }

    @keyframes map-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes map-zoom-in {
      from { transform: scale(0.95); }
      to { transform: scale(1); }
    }
  `],
  providers: [
    { provide: MAP_INSTANCE, useFactory: () => signal<MapLibreMap | null>(null) },
    { provide: MAP_LOADED, useFactory: () => signal<boolean>(false) }
  ],
  encapsulation: ViewEncapsulation.None
})
export class MapComponent implements OnInit, OnDestroy {
  @ViewChild('mapContainer', { static: true }) mapContainer!: ElementRef<HTMLDivElement>;

  // Library-specific inputs
  className = input<string>('');
  theme = input<Theme | undefined>();
  styles = input<{ light?: MapStyleOption; dark?: MapStyleOption }>({});
  loading = input<boolean>(false);
  onViewportChange = output<MapViewport>();

  // MapLibre Option Inputs
  center = input<LngLatLike>([0, 0]);
  zoom = input<number>(0);
  bearing = input<number>(0);
  pitch = input<number>(0);
  projection = input<ProjectionSpecification>();
  interactive = input<boolean>(true);
  
  scrollZoom = input<boolean | any>(true);
  dragPan = input<boolean | any>(true);
  dragRotate = input<boolean | any>(true);
  touchZoomRotate = input<boolean | any>(true);
  doubleClickZoom = input<boolean>(true);
  keyboard = input<boolean>(true);
  boxZoom = input<boolean>(true);
  
  renderWorldCopies = input<boolean>(false);
  
  mapOptions = input<Omit<MapOptions, 'container' | 'style' | 'center' | 'zoom' | 'bearing' | 'pitch' | 'interactive' | 'scrollZoom' | 'dragPan' | 'dragRotate' | 'touchZoomRotate' | 'doubleClickZoom' | 'keyboard' | 'boxZoom' | 'renderWorldCopies'>>({});

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private internalUpdate = false;
  private styleTimeout: any;
  private currentStyle: MapStyleOption | null | undefined = null;

  public mapInstance = inject(MAP_INSTANCE);
  public isLoaded = inject(MAP_LOADED);
  private config = inject(MAP_CONFIG);
  private themeService = inject(MapThemeService);

  constructor() {
    if (this.isBrowser) {
      window.addEventListener('error', (e) => {
        if (e.message?.includes('ResizeObserver loop') || e.message?.includes('ResizeObserver loop limit exceeded')) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
      }, true);
    }

    // Sync individual MapLibre options reactively
    effect(() => {
      const map = this.mapInstance();
      if (!map || this.internalUpdate) return;
      const c = this.center();
      const z = this.zoom();
      const b = this.bearing();
      const p = this.pitch();
      untracked(() => {
        map.jumpTo({ center: c, zoom: z, bearing: b, pitch: p });
      });
    });

    // Sync interaction states
    effect(() => {
      const map = this.mapInstance();
      if (!map) return;
      const sz = this.scrollZoom();
      if (sz) map.scrollZoom.enable(typeof sz === 'object' ? sz : undefined); else map.scrollZoom.disable();
      const dp = this.dragPan();
      if (dp) map.dragPan.enable(typeof dp === 'object' ? dp : undefined); else map.dragPan.disable();
      const dr = this.dragRotate();
      if (dr) map.dragRotate.enable(); else map.dragRotate.disable();
      const tzr = this.touchZoomRotate();
      if (tzr) map.touchZoomRotate.enable(typeof tzr === 'object' ? tzr : undefined); else map.touchZoomRotate.disable();
      if (this.doubleClickZoom()) map.doubleClickZoom.enable(); else map.doubleClickZoom.disable();
      if (this.keyboard()) map.keyboard.enable(); else map.keyboard.disable();
      if (this.boxZoom()) map.boxZoom.enable(); else map.boxZoom.disable();
    });

    // Sync styles on theme change
    effect(() => {
      const activeTheme = this.theme() ?? this.themeService.theme();
      const customStyles = this.styles();
      const map = this.mapInstance();
      const newStyle = activeTheme === 'dark' 
        ? (customStyles?.dark ?? this.config.darkStyle) 
        : (customStyles?.light ?? this.config.lightStyle);

      if (map && this.currentStyle !== newStyle) {
         this.currentStyle = newStyle;
         map.setStyle(newStyle as any, { diff: true });
         untracked(() => this.isLoaded.set(false));
      }
    });
  }

  ngOnInit() {
    if (!this.isBrowser || !this.mapContainer) return;

    const activeTheme = this.theme() ?? this.themeService.theme();
    const customStyles = this.styles();
    const initialStyle = activeTheme === 'dark' 
      ? (customStyles?.dark ?? this.config.darkStyle) 
      : (customStyles?.light ?? this.config.lightStyle);

    this.currentStyle = initialStyle;

    const map = new maplibregl.Map({
      container: this.mapContainer.nativeElement,
      style: initialStyle as any,
      center: this.center(),
      zoom: this.zoom(),
      bearing: this.bearing(),
      pitch: this.pitch(),
      interactive: this.interactive(),
      scrollZoom: this.scrollZoom(),
      dragPan: this.dragPan(),
      dragRotate: this.dragRotate(),
      touchZoomRotate: this.touchZoomRotate(),
      doubleClickZoom: this.doubleClickZoom(),
      keyboard: this.keyboard(),
      boxZoom: this.boxZoom(),
      renderWorldCopies: this.renderWorldCopies(),
      attributionControl: { compact: true },
      ...this.mapOptions()
    });

    map.on('load', () => this.isLoaded.set(true));
    
    map.on('styledata', () => {
      clearTimeout(this.styleTimeout);
      this.styleTimeout = setTimeout(() => {
        this.isLoaded.set(true);
        const proj = this.projection();
        if (proj) map.setProjection(proj);
      }, 100);
    });

    map.on('move', () => {
      if (this.internalUpdate) return;
      this.onViewportChange.emit(this.getViewport(map));
    });

    this.mapInstance.set(map);
  }

  private getViewport(map: MapLibreMap): MapViewport {
    const center = map.getCenter();
    return { center: [center.lng, center.lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() };
  }

  ngOnDestroy() {
    clearTimeout(this.styleTimeout);
    const map = this.mapInstance();
    if (map) {
      map.remove();
      this.mapInstance.set(null);
      this.isLoaded.set(false);
    }
  }
}
