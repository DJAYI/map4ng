import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MarkerLabelComponent } from './map-marker-label.component';
import { describe, it, expect, beforeEach } from 'vitest';

describe('MarkerLabelComponent', () => {
  let component: MarkerLabelComponent;
  let fixture: ComponentFixture<MarkerLabelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MarkerLabelComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(MarkerLabelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render content with custom class', () => {
    fixture.componentRef.setInput('className', 'custom-label');
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const div = compiled.querySelector('div');
    expect(div?.classList.contains('custom-label')).toBe(true);
  });

  it('should apply top position classes', () => {
    fixture.componentRef.setInput('position', 'top');
    fixture.detectChanges();
    const container = fixture.nativeElement.querySelector('div');
    expect(container.classList.contains('bottom-full')).toBe(true);
    expect(container.classList.contains('mb-1')).toBe(true);
  });

  it('should apply bottom position classes', () => {
    fixture.componentRef.setInput('position', 'bottom');
    fixture.detectChanges();
    const container = fixture.nativeElement.querySelector('div');
    expect(container.classList.contains('top-full')).toBe(true);
    expect(container.classList.contains('mt-1')).toBe(true);
  });
});
