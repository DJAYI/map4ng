import {
  Component,
  ElementRef,
  ViewChild,
  input,
  output,
  effect,
  OnDestroy,
  OnInit,
  Inject,
  untracked,
  ViewEncapsulation,
  signal,
  Optional,
  PLATFORM_ID,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import maplibregl, { Popup, PopupOptions } from 'maplibre-gl';
import { MAP_INSTANCE, MARKER_INSTANCE } from '../../tokens/map.tokens';

@Component({
  selector: 'map-popup',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #popupContainer style="position: absolute; width: 0; height: 0; overflow: hidden;">
      <div
        class="map-popup-card"
        [class]="className()"
      >
        @if (closeButton()) {
          <button
            type="button"
            (click)="handleClose()"
            aria-label="Close popup"
            class="map-popup-close-btn"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="map-popup-close-icon"
            >
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        }
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [`
    .map-popup-card {
       background-color: var(--color-popover, #ffffff);
       color: var(--color-popover-foreground, #020817);
       position: relative;
       max-width: 250px;
       border-radius: 0.375rem;
       border: 1px solid var(--color-border, #e2e8f0);
       padding: 0.75rem;
       box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
       animation: map-popup-in 200ms ease-out forwards;
    }

    .map-popup-close-btn {
       position: absolute;
       top: 0.125rem;
       right: 0.125rem;
       z-index: 10;
       display: inline-flex;
       height: 1.25rem;
       width: 1.25rem;
       cursor: pointer;
       align-items: center;
       justify-content: center;
       border-radius: 0.125rem;
       border: none;
       background: transparent;
       color: var(--color-foreground, #020817);
       transition: background-color 150ms cubic-bezier(0.4, 0, 0.2, 1);
    }

    .map-popup-close-btn:hover {
       background-color: var(--color-muted, #f1f5f9);
    }

    .map-popup-close-btn:focus-visible {
       outline: 2px solid var(--color-ring, #3b82f6);
       outline-offset: 2px;
    }

    .map-popup-close-icon {
       width: 0.875rem;
       height: 0.875rem;
    }

    @keyframes map-popup-in {
      from { opacity: 0; transform: scale(0.95); }
      to { opacity: 1; transform: scale(1); }
    }
  `],
  encapsulation: ViewEncapsulation.None,
})
export class MapPopupComponent implements OnInit, OnDestroy {
  @ViewChild('popupContainer', { static: true })
  popupContainer!: ElementRef<HTMLDivElement>;

  longitude = input.required<number>();
  latitude = input.required<number>();
  className = input<string>('');
  closeButton = input<boolean>(false);
  options = input<Omit<PopupOptions, 'className' | 'closeButton'>>({});
  onClose = output<void>();

  private popup!: Popup;
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private mapInstance = inject(MAP_INSTANCE);

  constructor() {
    // Sync position
    effect(() => {
      const lng = this.longitude();
      const lat = this.latitude();
      if (this.isBrowser && this.popup && this.popup.isOpen()) {
        this.popup.setLngLat([lng, lat]);
      }
    });

    // Add to map
    effect(() => {
      const map = this.mapInstance();
      if (this.isBrowser && map && this.popup) {
        untracked(() => {
          this.popup.setLngLat([this.longitude(), this.latitude()]).addTo(map);
        });
      }
    });
  }

  ngOnInit() {
    if (!this.isBrowser) return;

    this.popup = new maplibregl.Popup({
      offset: 16,
      ...this.options(),
      closeButton: false,
    }).setMaxWidth('none');

    const contentNode = this.popupContainer.nativeElement
      .firstElementChild as HTMLElement;
    this.popup.setDOMContent(contentNode);

    this.popup.on('close', () => {
      this.onClose.emit();
    });
  }

  handleClose() {
    if (this.popup) this.popup.remove();
  }

  ngOnDestroy() {
    if (this.popup) {
      this.popup.remove();
    }
  }
}
