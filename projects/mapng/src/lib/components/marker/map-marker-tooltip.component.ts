import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  effect,
  inject,
} from '@angular/core';
import { MAP_INSTANCE, MARKER_INSTANCE } from '../../tokens/map.tokens';
import { PopupBase } from '../popup/popup-base.directive';

@Component({
  selector: 'marker-tooltip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="position: absolute; width: 0; height: 0; overflow: hidden; pointer-events: none;">
      <div
        #popupContent
        role="tooltip"
        [class]="
          'animate-in fade-in zoom-in bg-foreground text-background pointer-events-none max-w-[300px] whitespace-nowrap rounded-md px-2 py-1 text-[10px] leading-tight shadow-md ' +
          className()
        "
      >
        <ng-content></ng-content>
      </div>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
})
export class MarkerTooltipComponent extends PopupBase<
  'className' | 'closeButton' | 'closeOnClick'
> {
  private readonly mapInstance = inject(MAP_INSTANCE);
  private readonly markerInstance = inject(MARKER_INSTANCE);

  constructor() {
    super();

    effect((onCleanup) => {
      const map = this.mapInstance();
      const marker = this.markerInstance();
      const tooltip = this.popup();
      if (!map || !marker || !tooltip) return;

      const show = () => {
        tooltip.setLngLat(marker.getLngLat());
        if (!tooltip.isOpen()) tooltip.addTo(map);
      };
      const hide = () => tooltip.remove();

      const element = marker.getElement();
      const listeners = { mouseenter: show, focusin: show, mouseleave: hide, focusout: hide };
      for (const [type, listener] of Object.entries(listeners)) {
        element.addEventListener(type, listener);
      }
      onCleanup(() => {
        for (const [type, listener] of Object.entries(listeners)) {
          element.removeEventListener(type, listener);
        }
      });
    });
  }
}
