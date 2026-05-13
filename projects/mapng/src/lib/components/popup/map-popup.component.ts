import {
  Component,
  ElementRef,
  ViewChild,
  input,
  output,
  effect,
  OnDestroy,
  Inject,
  untracked,
  ViewEncapsulation,
  signal,
  PLATFORM_ID,
  ChangeDetectionStrategy,
  inject,
  afterNextRender,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import maplibregl, { Popup, PopupOptions } from 'maplibre-gl';
import { MAP_INSTANCE, MARKER_INSTANCE } from '../../tokens/map.tokens';
import { LucideX, provideLucideIcons } from '@lucide/angular';

@Component({
  selector: 'map-popup',
  standalone: true,
  imports: [LucideX],
  providers: [provideLucideIcons(LucideX)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #popupContainer style="position: absolute; width: 0; height: 0; overflow: hidden;">
      <div
        [class]="'animate-in fade-in zoom-in bg-popover text-popover-foreground relative max-w-[250px] rounded-md border border-border p-3 shadow-md ' + className()"
      >
        @if (closeButton()) {
          <button
            type="button"
            (click)="handleClose()"
            aria-label="Close popup"
            class="absolute top-0.5 right-0.5 z-10 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-sm border-none bg-transparent text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <svg lucideX class="size-3.5"></svg>
          </button>
        }
        <ng-content></ng-content>
      </div>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
})
export class MapPopupComponent implements OnDestroy {
  @ViewChild('popupContainer', { static: true })
  popupContainer!: ElementRef<HTMLDivElement>;

  longitude = input.required<number>();
  latitude = input.required<number>();
  className = input<string>('');
  closeButton = input<boolean>(false);
  options = input<Omit<PopupOptions, 'className' | 'closeButton'>>({});
  onClose = output<void>();

  private popupInstance = signal<Popup | null>(null);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private mapInstance = inject(MAP_INSTANCE);

  constructor() {
    afterNextRender(() => {
      const popup = new maplibregl.Popup({
        offset: 16,
        ...this.options(),
        closeButton: false,
      }).setMaxWidth('none');

      const contentNode = this.popupContainer.nativeElement
        .firstElementChild as HTMLElement;
      popup.setDOMContent(contentNode);

      popup.on('close', () => {
        this.onClose.emit();
      });

      this.popupInstance.set(popup);
    });

    // Sync position
    effect(() => {
      const lng = this.longitude();
      const lat = this.latitude();
      const popup = this.popupInstance();
      if (this.isBrowser && popup && popup.isOpen()) {
        popup.setLngLat([lng, lat]);
      }
    });

    // Add to map
    effect(() => {
      const map = this.mapInstance();
      const popup = this.popupInstance();
      if (this.isBrowser && map && popup) {
        untracked(() => {
          popup.setLngLat([this.longitude(), this.latitude()]).addTo(map);
        });
      }
    });
  }

  handleClose() {
    const popup = this.popupInstance();
    if (popup) popup.remove();
  }

  ngOnDestroy() {
    const popup = this.popupInstance();
    if (popup) {
      popup.remove();
    }
  }
}
