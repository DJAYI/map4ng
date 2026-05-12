import {
  Component,
  ElementRef,
  ViewChild,
  ContentChild,
  input,
  output,
  effect,
  OnDestroy,
  OnInit,
  AfterContentInit,
  untracked,
  viewChild,
  contentChild,
  signal,
  ViewEncapsulation,
  ChangeDetectionStrategy,
  inject,
  PLATFORM_ID,
  afterNextRender,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import maplibregl, { Marker, MarkerOptions } from 'maplibre-gl';
import { MAP_INSTANCE, MARKER_INSTANCE } from '../../tokens/map.tokens';
import { MarkerContentComponent } from './map-marker-content.component';

@Component({
  selector: 'map-marker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #markerElement style="cursor: pointer;" [class]="className()">
      <ng-content></ng-content>
      @if (!hasCustomContent()) {
        <div
          class="map-marker-default-dot"
          [style.background-color]="color()"
          [style.width.px]="16 * scale()"
          [style.height.px]="16 * scale()"
        ></div>
      }
    </div>
  `,
  styles: [`
    .map-marker-default-dot {
       position: relative;
       border-radius: 9999px;
       border: 2px solid white;
       box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
    }
  `],
  providers: [
    { provide: MARKER_INSTANCE, useFactory: () => signal<Marker | null>(null) },
  ],
  encapsulation: ViewEncapsulation.None,
})
export class MapMarkerComponent implements AfterContentInit, OnDestroy {
  @ViewChild('markerElement', { static: true })
  markerElement!: ElementRef<HTMLDivElement>;

  @ContentChild(MarkerContentComponent) customContent?: MarkerContentComponent;
  hasCustomContent = signal(false);

  longitude = input.required<number>();
  latitude = input.required<number>();
  className = input<string>('');
  draggable = input<boolean>(false);
  
  offset = input<maplibregl.PointLike>();
  rotation = input<number>(0);
  rotationAlignment = input<maplibregl.Alignment>('auto');
  pitchAlignment = input<maplibregl.Alignment>('auto');
  anchor = input<any>('center');
  color = input<string>('#3b82f6');
  scale = input<number>(1);

  options = input<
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

  onClick = output<MouseEvent>();
  onMouseEnter = output<MouseEvent>();
  onMouseLeave = output<MouseEvent>();
  onDragStart = output<{ lng: number; lat: number }>();
  onDrag = output<{ lng: number; lat: number }>();
  onDragEnd = output<{ lng: number; lat: number }>();

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private mapInstance = inject(MAP_INSTANCE);
  public markerInstance = inject(MARKER_INSTANCE);

  constructor() {
    afterNextRender(() => {
      const marker = new maplibregl.Marker({
        ...this.options(),
        element: this.markerElement.nativeElement,
        draggable: this.draggable(),
        offset: this.offset(),
        rotation: this.rotation(),
        rotationAlignment: this.rotationAlignment(),
        pitchAlignment: this.pitchAlignment(),
        anchor: this.anchor(),
        color: this.color(),
        scale: this.scale()
      }).setLngLat([this.longitude(), this.latitude()]);

      const element = marker.getElement();
      element.addEventListener('click', (e) => this.onClick.emit(e));
      element.addEventListener('mouseenter', (e) => this.onMouseEnter.emit(e));
      element.addEventListener('mouseleave', (e) => this.onMouseLeave.emit(e));

      marker.on('dragstart', () => {
        const ll = marker.getLngLat();
        this.onDragStart.emit({ lng: ll.lng, lat: ll.lat });
      });
      marker.on('drag', () => {
        const ll = marker.getLngLat();
        this.onDrag.emit({ lng: ll.lng, lat: ll.lat });
      });
      marker.on('dragend', () => {
        const ll = marker.getLngLat();
        this.onDragEnd.emit({ lng: ll.lng, lat: ll.lat });
      });

      this.markerInstance.set(marker);
    });

    // Sync position
    effect(() => {
      const marker = this.markerInstance();
      if (
        this.isBrowser &&
        marker &&
        (Math.abs(marker.getLngLat().lng - this.longitude()) > 0.000001 ||
          Math.abs(marker.getLngLat().lat - this.latitude()) > 0.000001)
      ) {
        marker.setLngLat([this.longitude(), this.latitude()]);
      }
    });

    // Sync draggability
    effect(() => {
      const marker = this.markerInstance();
      if (this.isBrowser && marker && marker.isDraggable() !== this.draggable()) {
        marker.setDraggable(this.draggable());
      }
    });

    // Sync offset
    effect(() => {
      const marker = this.markerInstance();
      const off = this.offset();
      if (this.isBrowser && marker && off) {
        marker.setOffset(off);
      }
    });

    // Sync rotation
    effect(() => {
      const marker = this.markerInstance();
      const rot = this.rotation();
      if (this.isBrowser && marker && marker.getRotation() !== rot) {
        marker.setRotation(rot);
      }
    });

    // Sync rotation alignment
    effect(() => {
      const marker = this.markerInstance();
      const align = this.rotationAlignment();
      if (this.isBrowser && marker && marker.getRotationAlignment() !== align) {
        marker.setRotationAlignment(align);
      }
    });

    // Sync pitch alignment
    effect(() => {
      const marker = this.markerInstance();
      const align = this.pitchAlignment();
      if (this.isBrowser && marker && marker.getPitchAlignment() !== align) {
        marker.setPitchAlignment(align);
      }
    });

    // Add to map when map and marker are both ready
    let isAdded = false;
    effect(() => {
      const map = this.mapInstance();
      const marker = this.markerInstance();
      if (this.isBrowser && map && marker && !isAdded) {
        untracked(() => {
          marker.addTo(map);
          isAdded = true;
        });
      }
    });
  }

  ngAfterContentInit() {
    this.hasCustomContent.set(!!this.customContent);
  }

  ngOnDestroy() {
    const marker = this.markerInstance();
    if (this.isBrowser && marker) {
      marker.remove();
      this.markerInstance.set(null);
    }
  }
}
