import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';

@Component({
  selector: 'marker-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="'cursor-pointer ' + className()">
      <ng-content></ng-content>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
})
export class MarkerContentComponent {
  readonly className = input('');
}
