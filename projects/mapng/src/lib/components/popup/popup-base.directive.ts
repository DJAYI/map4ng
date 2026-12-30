import {
  Directive,
  ElementRef,
  OnDestroy,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import maplibregl from 'maplibre-gl';
import type { Popup, PopupOptions } from 'maplibre-gl';
import { MAP_LABELS } from '../../tokens/map-labels';

/**
 * Creates the MapLibre popup shared by `<map-popup>`, `<marker-popup>` and `<marker-tooltip>`.
 * The template must have a `#popupContent` element, which is moved into the popup.
 */
@Directive()
export abstract class PopupBase<Excluded extends keyof PopupOptions> implements OnDestroy {
  readonly className = input('');
  readonly options = input({} as Omit<PopupOptions, Excluded>);

  protected readonly popup = signal<Popup | null>(null);
  protected isDestroyed = false;

  private readonly popupContent = viewChild.required<ElementRef<HTMLElement>>('popupContent');

  constructor() {
    afterNextRender(() => {
      const popup = new maplibregl.Popup({
        offset: 16,
        maxWidth: 'none',
        ...this.options(),
        closeButton: false,
      }).setDOMContent(this.popupContent().nativeElement);
      this.setupPopup(popup);
      this.popup.set(popup);
    });

    effect(() => {
      const { offset = 16, maxWidth = 'none' } = this.options() as PopupOptions;
      this.popup()?.setOffset(offset).setMaxWidth(maxWidth);
    });
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    this.popup()?.remove();
  }

  protected setupPopup(_popup: Popup): void {}
}

/** Popup with an optional close button. */
@Directive()
export abstract class ClosablePopupBase extends PopupBase<'className' | 'closeButton'> {
  readonly closeButton = input(false);
  readonly onClose = output<void>();

  protected readonly labels = inject(MAP_LABELS);

  handleClose(): void {
    this.popup()?.remove();
  }

  protected override setupPopup(popup: Popup): void {
    popup.on('close', () => {
      // Removing the component also closes the popup, but nobody dismissed it.
      if (!this.isDestroyed) this.onClose.emit();
    });
  }
}

export const CLOSABLE_POPUP_TEMPLATE = `
  <div style="position: absolute; width: 0; height: 0; overflow: hidden;">
    <div
      #popupContent
      [class]="'animate-in fade-in zoom-in bg-popover text-popover-foreground relative max-w-[250px] rounded-md border border-border p-3 shadow-md ' + className()"
    >
      @if (closeButton()) {
        <button
          type="button"
          (click)="handleClose()"
          [attr.aria-label]="labels().closePopup"
          class="absolute top-0.5 right-0.5 z-10 inline-flex size-6 cursor-pointer items-center justify-center rounded-sm border-none bg-transparent text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <svg lucideX class="size-3.5"></svg>
        </button>
      }
      <ng-content></ng-content>
    </div>
  </div>
`;
