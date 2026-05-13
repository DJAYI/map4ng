import {
  Component,
  ElementRef,
  ViewChild,
  input,
  output,
  effect,
  signal,
  model,
  OnDestroy,
  OnInit,
  Inject,
  PLATFORM_ID,
  untracked,
  ViewEncapsulation,
  ChangeDetectionStrategy,
  inject,
  afterNextRender,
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
    class: 'block h-full w-full overflow-hidden bg-background text-foreground',
  },
  template: `
    <div class="relative h-full w-full overflow-hidden">
      <div #mapContainer [class]="'h-full w-full ' + className()"></div>
      
      @if (!isLoaded() || loading()) {
        <div class="absolute inset-0 z-10 flex items-center justify-center bg-background/50 backdrop-blur-[4px]">
          <div class="flex gap-1">
            <span class="size-1.5 animate-pulse rounded-full bg-muted-foreground/60"></span>
            <span class="size-1.5 animate-pulse rounded-full bg-muted-foreground/60" style="animation-delay: 150ms"></span>
            <span class="size-1.5 animate-pulse rounded-full bg-muted-foreground/60" style="animation-delay: 300ms"></span>
          </div>
        </div>
      }
      
      @if (mapInstance()) {
        <ng-content></ng-content>
      }
    </div>
  `,
  styles: [`
    .maplibregl-popup-content { 
      background: transparent !important; 
      box-shadow: none !important; 
      padding: 0 !important; 
      border-radius: 0 !important; 
    }
    .maplibregl-popup-tip { 
      display: none !important; 
    }
  `],
  providers: [
    { provide: MAP_INSTANCE, useFactory: () => signal<MapLibreMap | null>(null) },
    { provide: MAP_LOADED, useFactory: () => signal<boolean>(false) }
  ],
  encapsulation: ViewEncapsulation.None
})
export class MapComponent implements OnDestroy {
  @ViewChild('mapContainer', { static: true }) mapContainer!: ElementRef<HTMLDivElement>;

  // Library-specific inputs
  className = input<string>('');
  theme = input<Theme | undefined>();
  styles = input<{ light?: MapStyleOption; dark?: MapStyleOption }>({});
  loading = input<boolean>(false);
  onViewportChange = output<MapViewport>();

  // MapLibre Option Models (Two-way binding)
  center = model<LngLatLike>([0, 0]);
  zoom = model<number>(0);
  bearing = model<number>(0);
  pitch = model<number>(0);
  
  // Other Inputs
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
  private resizeObserver?: ResizeObserver;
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

    afterNextRender(() => {
      if (!this.mapContainer) return;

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
        
        this.internalUpdate = true;
        const viewport = this.getViewport(map);
        
        // Update models to enable two-way binding
        this.center.set(viewport.center as LngLatLike);
        this.zoom.set(viewport.zoom);
        this.bearing.set(viewport.bearing);
        this.pitch.set(viewport.pitch);
        
        this.onViewportChange.emit(viewport);
        this.internalUpdate = false;
      });

      this.mapInstance.set(map);

      // Automatic resize handling
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => {
          if (map) map.resize();
        });
        this.resizeObserver.observe(this.mapContainer.nativeElement);
      }
    });

    // Sync individual MapLibre options reactively (Consolidated)
    effect(() => {
      const map = this.mapInstance();
      if (!map || this.internalUpdate) return;
      
      const c = this.center();
      const z = this.zoom();
      const b = this.bearing();
      const p = this.pitch();
      
      untracked(() => {
        // Use tolerance to avoid infinite loops due to floating point precision
        const currentCenter = map.getCenter();
        const centerChanged = Array.isArray(c) 
          ? (Math.abs(currentCenter.lng - c[0]) > 0.000001 || Math.abs(currentCenter.lat - c[1]) > 0.000001)
          : (Math.abs(currentCenter.lng - (c as any).lng) > 0.000001 || Math.abs(currentCenter.lat - (c as any).lat) > 0.000001);

        const zoomChanged = Math.abs(map.getZoom() - z) > 0.001;
        const bearingChanged = Math.abs(map.getBearing() - b) > 0.001;
        const pitchChanged = Math.abs(map.getPitch() - p) > 0.001;

        if (centerChanged || zoomChanged || bearingChanged || pitchChanged) {
          this.internalUpdate = true;
          map.jumpTo({ center: c, zoom: z, bearing: b, pitch: p });
          // We must reset this but MapLibre might fire events synchronously or asynchronously
          // jumpTo is usually synchronous for state but move events follow.
          // Since we are in an effect (microtask), this is safe.
          this.internalUpdate = false;
        }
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

      // Deep comparison for style objects to prevent unnecessary setStyle calls
      const styleChanged = typeof newStyle === 'string' 
        ? this.currentStyle !== newStyle
        : JSON.stringify(this.currentStyle) !== JSON.stringify(newStyle);

      if (map && styleChanged) {
         this.currentStyle = newStyle;
         map.setStyle(newStyle as any, { diff: true });
         untracked(() => this.isLoaded.set(false));
      }
    });
  }

  private getViewport(map: MapLibreMap): MapViewport {
    const center = map.getCenter();
    return { center: [center.lng, center.lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() };
  }

  ngOnDestroy() {
    clearTimeout(this.styleTimeout);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    const map = this.mapInstance();
    if (map) {
      map.remove();
      this.mapInstance.set(null);
      this.isLoaded.set(false);
    }
  }
}
