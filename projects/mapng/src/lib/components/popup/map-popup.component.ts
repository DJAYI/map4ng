import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { LucideX } from '@lucide/angular';
import { MAP_INSTANCE } from '../../tokens/map.tokens';
import { CLOSABLE_POPUP_TEMPLATE, ClosablePopupBase } from './popup-base.directive';

@Component({
  selector: 'map-popup',
  imports: [LucideX],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: CLOSABLE_POPUP_TEMPLATE,
  encapsulation: ViewEncapsulation.None,
})
export class MapPopupComponent extends ClosablePopupBase {
  readonly longitude = input.required<number>();
  readonly latitude = input.required<number>();

  private readonly mapInstance = inject(MAP_INSTANCE);

  constructor() {
    super();

    effect(() => {
      this.popup()?.setLngLat([this.longitude(), this.latitude()]);
    });

    effect(() => {
      const map = this.mapInstance();
      const popup = this.popup();
      if (map && popup) untracked(() => popup.addTo(map));
    });
  }
}
