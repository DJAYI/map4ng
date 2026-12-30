import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewEncapsulation,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import maplibregl from 'maplibre-gl';
import type {
  ErrorEvent as MapErrorEvent,
  LngLatLike,
  Map as MapLibreMap,
  MapOptions,
  ProjectionSpecification,
  StyleSpecification,
} from 'maplibre-gl';
import { DEFAULT_MAP_CONFIG, MAP_CONFIG, MAP_INSTANCE, MAP_LOADED } from '../../tokens/map.tokens';
import { MAP_LABELS } from '../../tokens/map-labels';
import { MapThemeService, Theme } from '../../services/map-theme.service';

export type MapViewport = {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
};
export type MapStyleOption = string | StyleSpecification;
export type MapRef = MapLibreMap;

/** Handlers that `<map-gl>` exposes as inputs. */
type InteractionHandler =
  | 'scrollZoom'
  | 'dragPan'
  | 'dragRotate'
  | 'touchZoomRotate'
  | 'doubleClickZoom'
  | 'keyboard'
  | 'boxZoom';

export type MapExtraOptions = Omit<
  MapOptions,
  | 'container'
  | 'style'
  | 'center'
  | 'zoom'
  | 'bearing'
  | 'pitch'
  | 'interactive'
  | 'renderWorldCopies'
  | InteractionHandler
>;

// Below these differences the map already is where the inputs ask for.
const COORDINATE_TOLERANCE = 1e-6;
const VIEW_TOLERANCE = 1e-3;

function differs(a: number, b: number, tolerance: number): boolean {
  return Math.abs(a - b) > tolerance;
}

function isSameStyle(a: MapStyleOption | undefined, b: MapStyleOption): boolean {
  if (a === b) return true;
  return typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b);
}

function getViewport(map: MapLibreMap): MapViewport {
  const { lng, lat } = map.getCenter();
  return {
    center: [lng, lat],
    zoom: map.getZoom(),
    bearing: map.getBearing(),
    pitch: map.getPitch(),
  };
}

@Component({
  selector: 'map-gl',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-full w-full overflow-hidden bg-background text-foreground',
  },
  template: `
    <div class="relative h-full w-full overflow-hidden">
      <div #mapContainer [class]="'h-full w-full ' + className()"></div>

      @if (!isLoaded() || loading()) {
        <div
          role="status"
          [attr.aria-label]="labels().loadingMap"
          class="absolute inset-0 z-10 flex items-center justify-center bg-background/50 backdrop-blur-[4px]"
        >
          <div class="flex gap-1">
            <span class="size-1.5 animate-pulse rounded-full bg-muted-foreground/60"></span>
            <span
              class="size-1.5 animate-pulse rounded-full bg-muted-foreground/60"
              style="animation-delay: 150ms"
            ></span>
            <span
              class="size-1.5 animate-pulse rounded-full bg-muted-foreground/60"
              style="animation-delay: 300ms"
            ></span>
          </div>
        </div>
      }

      @if (mapInstance()) {
        <ng-content></ng-content>
      }
    </div>
  `,
  styles: `
    .maplibregl-popup-content {
      background: transparent !important;
      box-shadow: none !important;
      padding: 0 !important;
      border-radius: 0 !important;
    }
    .maplibregl-popup-tip {
      display: none !important;
    }
  `,
  providers: [
    { provide: MAP_INSTANCE, useFactory: () => signal<MapLibreMap | null>(null) },
    { provide: MAP_LOADED, useFactory: () => signal(false) },
  ],
  encapsulation: ViewEncapsulation.None,
})
export class MapComponent implements OnDestroy {
  readonly className = input('');
  readonly theme = input<Theme>();
  readonly styles = input<{ light?: MapStyleOption; dark?: MapStyleOption }>({});
  readonly loading = input(false);
  readonly onViewportChange = output<MapViewport>();

  // Two-way bindable: they follow the map as the user navigates.
  readonly center = model<LngLatLike>([0, 0]);
  readonly zoom = model(0);
  readonly bearing = model(0);
  readonly pitch = model(0);

  readonly projection = input<ProjectionSpecification>();
  /** Turns off every interaction handler, whatever their own inputs say. */
  readonly interactive = input(true);
  readonly scrollZoom = input<NonNullable<MapOptions['scrollZoom']>>(true);
  readonly dragPan = input<NonNullable<MapOptions['dragPan']>>(true);
  readonly dragRotate = input(true);
  readonly touchZoomRotate = input<NonNullable<MapOptions['touchZoomRotate']>>(true);
  readonly doubleClickZoom = input(true);
  readonly keyboard = input(true);
  readonly boxZoom = input(true);
  readonly renderWorldCopies = input(false);

  /** Any other MapLibre option. Only read when the map is created. */
  readonly mapOptions = input<MapExtraOptions>({});

  readonly mapInstance = inject(MAP_INSTANCE);
  readonly isLoaded = inject(MAP_LOADED);

  protected readonly labels = inject(MAP_LABELS);

  private readonly mapContainer = viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');
  private readonly config = inject(MAP_CONFIG);
  private readonly themeService = inject(MapThemeService);

  private readonly activeStyle = computed<MapStyleOption>(() => {
    const { light, dark } = this.styles();
    return (this.theme() ?? this.themeService.theme()) === 'dark'
      ? (dark ?? this.config.darkStyle ?? DEFAULT_MAP_CONFIG.darkStyle)
      : (light ?? this.config.lightStyle ?? DEFAULT_MAP_CONFIG.lightStyle);
  });

  private appliedStyle?: MapStyleOption;
  private isSwitchingStyle = false;
  private isApplyingInputs = false;

  constructor() {
    afterNextRender(() => this.createMap());

    effect(() => this.syncViewport());
    effect(() => this.syncInteractions());
    effect(() => this.syncStyle());

    effect(() => {
      const renderWorldCopies = this.renderWorldCopies();
      this.mapInstance()?.setRenderWorldCopies(renderWorldCopies);
    });

    effect(() => {
      // MapLibre only reads its own `locale` when the map is created.
      const title = this.mapOptions().locale?.['Map.Title'] ?? this.labels().map;
      this.mapInstance()?.getCanvas().setAttribute('aria-label', title);
    });

    // The projection belongs to the style, so it has to be set again on every style.
    effect(() => {
      const projection = this.projection();
      if (projection && this.isLoaded()) this.mapInstance()?.setProjection(projection);
    });
  }

  ngOnDestroy(): void {
    const map = this.mapInstance();
    if (!map) return;
    // Cleared first, so that the children know that their layers go away with the map.
    this.mapInstance.set(null);
    this.isLoaded.set(false);
    map.remove();
  }

  private createMap(): void {
    this.appliedStyle = this.activeStyle();

    const map = new maplibregl.Map({
      attributionControl: { compact: true },
      ...this.mapOptions(),
      container: this.mapContainer().nativeElement,
      style: this.appliedStyle,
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
    });

    map.on('style.load', () => this.finishStyleSwitch());
    map.on('error', (event) => this.handleError(event));
    map.on('move', () => this.handleMove(map));

    this.mapInstance.set(map);
  }

  private handleMove(map: MapLibreMap): void {
    if (this.isApplyingInputs) return;
    const viewport = getViewport(map);
    this.center.set(viewport.center);
    this.zoom.set(viewport.zoom);
    this.bearing.set(viewport.bearing);
    this.pitch.set(viewport.pitch);
    this.onViewportChange.emit(viewport);
  }

  private handleError(event: MapErrorEvent & { sourceId?: string }): void {
    // MapLibre only logs errors by itself when nobody listens to them.
    console.error(event.error);

    // When a new style fails to load MapLibre keeps the previous one, which is still usable.
    if (this.isSwitchingStyle && !event.sourceId) this.finishStyleSwitch();
  }

  private finishStyleSwitch(): void {
    this.isSwitchingStyle = false;
    this.isLoaded.set(true);
  }

  private syncViewport(): void {
    const map = this.mapInstance();
    const center = this.center();
    const zoom = this.zoom();
    const bearing = this.bearing();
    const pitch = this.pitch();
    if (!map) return;

    const target = maplibregl.LngLat.convert(center);
    const current = map.getCenter();
    if (
      !differs(current.lng, target.lng, COORDINATE_TOLERANCE) &&
      !differs(current.lat, target.lat, COORDINATE_TOLERANCE) &&
      !differs(map.getZoom(), zoom, VIEW_TOLERANCE) &&
      !differs(map.getBearing(), bearing, VIEW_TOLERANCE) &&
      !differs(map.getPitch(), pitch, VIEW_TOLERANCE)
    ) {
      return;
    }

    // `jumpTo` fires `move` synchronously; it must not write back to the models.
    this.isApplyingInputs = true;
    try {
      untracked(() => map.jumpTo({ center, zoom, bearing, pitch }));
    } finally {
      this.isApplyingInputs = false;
    }
  }

  private syncInteractions(): void {
    const map = this.mapInstance();
    const interactive = this.interactive();
    const handlers = {
      scrollZoom: this.scrollZoom(),
      dragPan: this.dragPan(),
      dragRotate: this.dragRotate(),
      touchZoomRotate: this.touchZoomRotate(),
      doubleClickZoom: this.doubleClickZoom(),
      keyboard: this.keyboard(),
      boxZoom: this.boxZoom(),
    } satisfies Record<InteractionHandler, unknown>;
    if (!map) return;

    for (const name of Object.keys(handlers) as InteractionHandler[]) {
      const value = handlers[name];
      const handler = map[name] as { enable(options?: object): void; disable(): void };
      if (interactive && value) handler.enable(typeof value === 'object' ? value : undefined);
      else handler.disable();
    }
  }

  private syncStyle(): void {
    const map = this.mapInstance();
    const style = this.activeStyle();
    if (!map || isSameStyle(this.appliedStyle, style)) return;

    this.appliedStyle = style;
    this.isSwitchingStyle = true;
    // Before `setStyle`, which can fire `style.load` synchronously.
    this.isLoaded.set(false);
    map.setStyle(style, {
      diff: true,
      transformStyle: (_, next) => {
        // MapLibre applies the differences right after this, but if there are none it does not fire
        // `style.load`. There is no style only when it has to be loaded from scratch.
        queueMicrotask(() => {
          if (this.isSwitchingStyle && this.mapInstance()?.getStyle()) this.finishStyleSwitch();
        });
        return next;
      },
    });
  }
}
