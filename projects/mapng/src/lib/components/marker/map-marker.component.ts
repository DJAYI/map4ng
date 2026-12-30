import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewEncapsulation,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import maplibregl from 'maplibre-gl';
import type { Alignment, Marker, MarkerOptions, PointLike, PositionAnchor } from 'maplibre-gl';
import { MAP_LABELS } from '../../tokens/map-labels';
import { MAP_INSTANCE, MARKER_INSTANCE } from '../../tokens/map.tokens';
import { MarkerContentComponent } from './map-marker-content.component';
import { MarkerLabelComponent } from './map-marker-label.component';
import { MarkerPopupComponent } from './map-marker-popup.component';
import { MarkerTooltipComponent } from './map-marker-tooltip.component';

export type MarkerPosition = { lng: number; lat: number };

@Component({
  selector: 'map-marker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #markerElement
      style="cursor: pointer;"
      [class]="className()"
      [attr.aria-label]="ariaLabel() || labels().marker"
      [attr.aria-labelledby]="ariaLabel() ? null : textLabel()?.elementId"
      [attr.tabindex]="focusable() ? 0 : null"
      (click)="click$.next($event)"
      (keydown)="handleKeydown($event)"
      (mouseenter)="onMouseEnter.emit($event)"
      (mouseleave)="onMouseLeave.emit($event)"
    >
      <ng-content></ng-content>
      @if (!customContent()) {
        <div
          class="map-marker-default-dot"
          [style.background-color]="color()"
          [style.width.px]="16 * scale()"
          [style.height.px]="16 * scale()"
        ></div>
      }
    </div>
  `,
  styles: `
    .map-marker-default-dot {
      position: relative;
      border-radius: 9999px;
      border: 2px solid white;
      box-shadow:
        0 4px 6px -1px rgb(0 0 0 / 0.1),
        0 2px 4px -2px rgb(0 0 0 / 0.1);
    }
  `,
  providers: [{ provide: MARKER_INSTANCE, useFactory: () => signal<Marker | null>(null) }],
  encapsulation: ViewEncapsulation.None,
})
export class MapMarkerComponent implements OnDestroy {
  readonly longitude = input.required<number>();
  readonly latitude = input.required<number>();
  /** Name for screen readers. By default, the text of its `<marker-label>` if it has one. */
  readonly ariaLabel = input<string>();
  readonly className = input('');
  readonly draggable = input(false);
  readonly offset = input<PointLike>();
  readonly rotation = input(0);
  readonly rotationAlignment = input<Alignment>('auto');
  readonly pitchAlignment = input<Alignment>('auto');
  /** Only read when the marker is created: MapLibre cannot change it later. */
  readonly anchor = input<PositionAnchor>('center');
  readonly color = input('#3b82f6');
  readonly scale = input(1);
  /** Any other MapLibre option. Only read when the marker is created. */
  readonly options = input<
    Omit<
      MarkerOptions,
      | 'element'
      | 'draggable'
      | 'offset'
      | 'rotation'
      | 'rotationAlignment'
      | 'pitchAlignment'
      | 'anchor'
      | 'color'
      | 'scale'
    >
  >({});

  protected readonly click$ = new Subject<MouseEvent>();
  // Not `output()`, which cannot tell whether it has listeners.
  readonly onClick = outputFromObservable(this.click$);
  readonly onMouseEnter = output<MouseEvent>();
  readonly onMouseLeave = output<MouseEvent>();
  readonly onDragStart = output<MarkerPosition>();
  readonly onDrag = output<MarkerPosition>();
  readonly onDragEnd = output<MarkerPosition>();

  readonly markerInstance = inject(MARKER_INSTANCE);

  protected readonly labels = inject(MAP_LABELS);
  protected readonly textLabel = contentChild(MarkerLabelComponent);
  protected readonly customContent = contentChild(MarkerContentComponent);
  /** Markers that do nothing are left out of the tab order. */
  protected readonly focusable = computed(
    () => this.hasClickListener() || !!this.popup() || !!this.tooltip(),
  );
  private readonly hasClickListener = signal(false);
  private readonly popup = contentChild(MarkerPopupComponent);
  private readonly tooltip = contentChild(MarkerTooltipComponent);
  private readonly markerElement = viewChild.required<ElementRef<HTMLDivElement>>('markerElement');
  private readonly mapInstance = inject(MAP_INSTANCE);

  constructor() {
    afterNextRender(() => {
      this.hasClickListener.set(this.click$.observed);
      this.createMarker();
    });

    // One effect per input, so that dragging is not undone when an unrelated input changes.
    effect(() => {
      this.markerInstance()?.setLngLat([this.longitude(), this.latitude()]);
    });
    effect(() => {
      this.markerInstance()?.setDraggable(this.draggable());
    });
    effect(() => {
      this.markerInstance()?.setOffset(this.offset() ?? [0, 0]);
    });
    effect(() => {
      this.markerInstance()?.setRotation(this.rotation());
    });
    effect(() => {
      this.markerInstance()?.setRotationAlignment(this.rotationAlignment());
    });
    effect(() => {
      this.markerInstance()?.setPitchAlignment(this.pitchAlignment());
    });

    effect(() => {
      const map = this.mapInstance();
      const marker = this.markerInstance();
      if (map && marker) untracked(() => marker.addTo(map));
    });
  }

  ngOnDestroy(): void {
    this.markerInstance()?.remove();
    this.markerInstance.set(null);
  }

  /** Same result as a click, for `Enter` and the space bar. */
  protected handleKeydown(event: KeyboardEvent): void {
    // The content can have its own interactive elements.
    if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) {
      return;
    }
    // Keeps the page from scrolling, and MapLibre from toggling the popup by itself.
    event.preventDefault();
    if (event.repeat) return;

    // It does not bubble: for the map it would be a click at the position of the event.
    event.currentTarget?.dispatchEvent(new MouseEvent('click'));
    const marker = this.markerInstance();
    if (marker?.getPopup()) marker.togglePopup();
  }

  private createMarker(): void {
    const marker = new maplibregl.Marker({
      ...this.options(),
      element: this.markerElement().nativeElement,
      anchor: this.anchor(),
    }).setLngLat([this.longitude(), this.latitude()]);

    const position = (): MarkerPosition => {
      const { lng, lat } = marker.getLngLat();
      return { lng, lat };
    };
    marker.on('dragstart', () => this.onDragStart.emit(position()));
    marker.on('drag', () => this.onDrag.emit(position()));
    marker.on('dragend', () => this.onDragEnd.emit(position()));

    this.markerInstance.set(marker);
  }
}
