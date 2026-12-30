import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MapMarkerComponent } from './map-marker.component';
import { MAP_INSTANCE, MARKER_INSTANCE } from '../../tokens/map.tokens';
import { signal, Component, ElementRef } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MarkerContentComponent } from './map-marker-content.component';
import { MockMarker, mockMarkerInstance, mockMapInstance } from '../../test-utils';

describe('MapMarkerComponent', () => {
  let component: MapMarkerComponent;
  let fixture: ComponentFixture<MapMarkerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MapMarkerComponent, MarkerContentComponent],
      providers: [
        { provide: MAP_INSTANCE, useValue: signal(mockMapInstance) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MapMarkerComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('longitude', 10);
    fixture.componentRef.setInput('latitude', 20);
    
    vi.clearAllMocks();
  });

  it('should create a marker and add it to the map', () => {
    fixture.detectChanges();
    expect(mockMarkerInstance.addTo).toHaveBeenCalledWith(mockMapInstance);
  });

  it('should sync position when inputs change', () => {
    fixture.detectChanges();
    fixture.componentRef.setInput('longitude', 30);
    fixture.componentRef.setInput('latitude', 40);
    fixture.detectChanges();
    expect(mockMarkerInstance.setLngLat).toHaveBeenCalledWith([30, 40]);
  });

  it('should update draggability', () => {
    fixture.detectChanges();
    fixture.componentRef.setInput('draggable', true);
    fixture.detectChanges();
    expect(mockMarkerInstance.setDraggable).toHaveBeenCalledWith(true);
  });

  it('should emit drag events', () => {
    fixture.detectChanges();
    const emitSpy = vi.spyOn(component.onDragEnd, 'emit');
    const dragEndCall = mockMarkerInstance.on.mock.calls.find((call: any) => call[0] === 'dragend');
    if (dragEndCall) dragEndCall[1]();
    
    expect(emitSpy).toHaveBeenCalled();
  });

  describe('keyboard and screen readers', () => {
    const element = () => fixture.nativeElement.querySelector('div') as HTMLElement;
    const press = (key: string, target = element()) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event;
    };

    it('should use its own label, or the generic one', () => {
      fixture.detectChanges();
      expect(element().getAttribute('aria-label')).toBe('Map marker');
      fixture.componentRef.setInput('ariaLabel', 'Madrid');
      fixture.detectChanges();
      expect(element().getAttribute('aria-label')).toBe('Madrid');
    });

    it('should only be focusable when it does something', async () => {
      fixture.detectChanges();
      expect(element().hasAttribute('tabindex')).toBe(false);

      const other = TestBed.createComponent(MapMarkerComponent);
      other.componentRef.setInput('longitude', 0);
      other.componentRef.setInput('latitude', 0);
      other.componentInstance.onClick.subscribe(() => undefined);
      other.autoDetectChanges();
      await other.whenStable();
      expect(other.nativeElement.querySelector('div').getAttribute('tabindex')).toBe('0');
    });

    it('should act as a click on Enter and space', () => {
      mockMarkerInstance.getPopup.mockReturnValue({});
      fixture.detectChanges();
      const clicks: MouseEvent[] = [];
      component.onClick.subscribe((event) => clicks.push(event));

      expect(press('Enter').defaultPrevented).toBe(true);
      press(' ');
      press('a');
      expect(clicks).toHaveLength(2);
      expect(mockMarkerInstance.togglePopup).toHaveBeenCalledTimes(2);
    });

    it('should leave the keys of its content alone', () => {
      fixture.detectChanges();
      const spy = vi.fn();
      component.onClick.subscribe(spy);
      const button = element().appendChild(document.createElement('button'));
      expect(press('Enter', button).defaultPrevented).toBe(false);
      expect(spy).not.toHaveBeenCalled();
    });
  });
});
