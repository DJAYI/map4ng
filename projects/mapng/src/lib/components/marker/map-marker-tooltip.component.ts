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
  afterNextRender,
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
        [class]="'animate-in fade-in zoom-in bg-foreground text-background pointer-events-none max-w-[300px] whitespace-nowrap rounded-md px-2 py-1 text-[10px] leading-tight shadow-md ' + className()"
      >
        <ng-content></ng-content>
      </div>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
})
export class MarkerTooltipComponent implements OnDestroy {
  @ViewChild('tooltipContainer', { static: true })
  tooltipContainer!: ElementRef<HTMLDivElement>;

  className = input<string>('');
  options = input<
    Omit<PopupOptions, 'className' | 'closeButton' | 'closeOnClick'>
  >({});

  private tooltipInstance = signal<Popup | null>(null);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private mapInstance = inject(MAP_INSTANCE);
  private markerInstance = inject(MARKER_INSTANCE);

  private show = () => {
    const map = this.mapInstance();
    const marker = this.markerInstance();
    const tooltip = this.tooltipInstance();
    if (map && marker && tooltip) {
      tooltip.setLngLat(marker.getLngLat()).addTo(map);
    }
  };
  private hide = () => {
    const tooltip = this.tooltipInstance();
    if (tooltip) tooltip.remove();
  };

  constructor() {
    afterNextRender(() => {
      const tooltip = new maplibregl.Popup({
        offset: 16,
        ...this.options(),
        closeOnClick: true,
        closeButton: false,
      }).setMaxWidth('none');

      const contentNode = this.tooltipContainer.nativeElement
        .firstElementChild as HTMLElement;
      tooltip.setDOMContent(contentNode);

      this.tooltipInstance.set(tooltip);
    });

    effect(() => {
      const marker = this.markerInstance();
      const tooltip = this.tooltipInstance();
      if (this.isBrowser && marker && tooltip) {
        const element = marker.getElement();
        element.addEventListener('mouseenter', this.show);
        element.addEventListener('mouseleave', this.hide);
      }
    });
  }

  ngOnDestroy() {
    const tooltip = this.tooltipInstance();
    if (tooltip) tooltip.remove();
    const marker = this.markerInstance();
    if (this.isBrowser && marker) {
      const element = marker.getElement();
      element.removeEventListener('mouseenter', this.show);
      element.removeEventListener('mouseleave', this.hide);
    }
  }
}
