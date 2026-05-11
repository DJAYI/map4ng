import { Component, input, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'marker-label',
  standalone: true,
  template: `
    <div [class]="'absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-foreground text-[10px] font-medium ' + positionClass + ' ' + className()">
      <ng-content></ng-content>
    </div>
  `,
  encapsulation: ViewEncapsulation.None
})
export class MarkerLabelComponent {
  className = input<string>('');
  position = input<'top' | 'bottom'>('top');

  get positionClass() {
    return this.position() === 'top' ? 'bottom-full mb-1' : 'top-full mt-1';
  }
}
