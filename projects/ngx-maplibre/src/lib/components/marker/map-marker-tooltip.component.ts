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
  PLATFORM_ID,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import maplibregl, { Popup, PopupOptions } from 'maplibre-gl';
import { MAP_INSTANCE, MARKER_INSTANCE } from '../../tokens/map.tokens';

@Component({
  selector: 'marker-tooltip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #tooltipContainer style="position: absolute; width: 0; height: 0; overflow: hidden; pointer-events: none;">
      <div
        class="marker-tooltip-content"
        [class]="className()"
      >
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [`
    .marker-tooltip-content {
       background-color: var(--color-foreground, #020817);
       color: var(--color-background, #ffffff);
       pointer-events: none;
       border-radius: 0.375rem;
       padding: 0.25rem 0.5rem;
       font-size: 0.75rem;
       line-height: 1rem;
       text-wrap: balance;
       white-space: nowrap;
       box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
       max-width: 300px;
       animation: marker-tooltip-in 200ms ease-out forwards;
    }

    @keyframes marker-tooltip-in {
      from { opacity: 0; transform: scale(0.95); }
      to { opacity: 1; transform: scale(1); }
    }
  `],
  encapsulation: ViewEncapsulation.None,
})
export class MarkerTooltipComponent implements OnInit, OnDestroy {
  @ViewChild('tooltipContainer', { static: true })
  tooltipContainer!: ElementRef<HTMLDivElement>;

  className = input<string>('');
  options = input<
    Omit<PopupOptions, 'className' | 'closeButton' | 'closeOnClick'>
  >({});

  private tooltip!: Popup;
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private mapInstance = inject(MAP_INSTANCE);
  private markerInstance = inject(MARKER_INSTANCE);

  private show = () => {
    const map = this.mapInstance();
    const marker = this.markerInstance();
    if (map && marker && this.tooltip) {
      this.tooltip.setLngLat(marker.getLngLat()).addTo(map);
    }
  };
  private hide = () => this.tooltip && this.tooltip.remove();

  constructor() {
    effect(() => {
      const marker = this.markerInstance();
      if (this.isBrowser && marker && this.tooltip) {
        const element = marker.getElement();
        element.addEventListener('mouseenter', this.show);
        element.addEventListener('mouseleave', this.hide);
      }
    });
  }

  ngOnInit() {
    if (!this.isBrowser) return;

    this.tooltip = new maplibregl.Popup({
      offset: 16,
      ...this.options(),
      closeOnClick: true,
      closeButton: false,
    }).setMaxWidth('none');

    const contentNode = this.tooltipContainer.nativeElement
      .firstElementChild as HTMLElement;
    this.tooltip.setDOMContent(contentNode);
  }

  ngOnDestroy() {
    if (this.tooltip) this.tooltip.remove();
    const marker = this.markerInstance();
    if (this.isBrowser && marker) {
      const element = marker.getElement();
      element.removeEventListener('mouseenter', this.show);
      element.removeEventListener('mouseleave', this.hide);
    }
  }
}
