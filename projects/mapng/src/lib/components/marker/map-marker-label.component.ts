import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  input,
} from '@angular/core';

let nextId = 0;

@Component({
  selector: 'marker-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      [id]="elementId"
      [class]="
        'absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-foreground text-[10px] font-medium ' +
        positionClass() +
        ' ' +
        className()
      "
    >
      <ng-content></ng-content>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
})
export class MarkerLabelComponent {
  /** The marker uses this text as its accessible name. */
  readonly elementId = `map-marker-label-${nextId++}`;
  readonly className = input('');
  readonly position = input<'top' | 'bottom'>('top');

  protected readonly positionClass = computed(() =>
    this.position() === 'top' ? 'bottom-full mb-1' : 'top-full mt-1',
  );
}
