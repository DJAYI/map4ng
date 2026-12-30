import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  effect,
  inject,
} from '@angular/core';
import { LucideX } from '@lucide/angular';
import { MARKER_INSTANCE } from '../../tokens/map.tokens';
import { CLOSABLE_POPUP_TEMPLATE, ClosablePopupBase } from '../popup/popup-base.directive';

@Component({
  selector: 'marker-popup',
  imports: [LucideX],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: CLOSABLE_POPUP_TEMPLATE,
  encapsulation: ViewEncapsulation.None,
})
export class MarkerPopupComponent extends ClosablePopupBase {
  private readonly markerInstance = inject(MARKER_INSTANCE);

  constructor() {
    super();

    effect((onCleanup) => {
      const marker = this.markerInstance();
      const popup = this.popup();
      if (!marker || !popup) return;

      marker.setPopup(popup);
      // Otherwise the marker would still open the popup of a removed component.
      onCleanup(() => marker.setPopup(null));
    });
  }
}
