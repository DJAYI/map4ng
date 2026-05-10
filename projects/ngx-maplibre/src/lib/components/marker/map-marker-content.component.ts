import { Component, input, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'marker-content',
  standalone: true,
  template: `
    <div [class]="'cursor-pointer ' + className()">
      <ng-content></ng-content>
    </div>
  `,
  encapsulation: ViewEncapsulation.None
})
export class MarkerContentComponent {
  className = input<string>('');
}
