import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MapRouteComponent } from './map-route.component';
import { MAP_INSTANCE, MAP_LOADED } from '../../tokens/map.tokens';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { mockMapInstance } from '../../test-utils';

describe('MapRouteComponent', () => {
  let component: MapRouteComponent;
  let fixture: ComponentFixture<MapRouteComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MapRouteComponent],
      providers: [
        { provide: MAP_INSTANCE, useValue: signal(mockMapInstance) },
        { provide: MAP_LOADED, useValue: signal(true) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MapRouteComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('coordinates', [[0, 0], [1, 1]]);
    
    vi.clearAllMocks();
  });

  it('should add source and layer on init', () => {
    fixture.detectChanges();
    expect(mockMapInstance.addSource).toHaveBeenCalled();
    expect(mockMapInstance.addLayer).toHaveBeenCalledWith(expect.objectContaining({ type: 'line' }), undefined);
  });

  it('should sync color and width', () => {
    mockMapInstance.getLayer.mockReturnValue({});
    fixture.detectChanges();
    
    fixture.componentRef.setInput('color', '#ff0000');
    fixture.componentRef.setInput('width', 10);
    fixture.detectChanges();
    
    expect(mockMapInstance.setPaintProperty).toHaveBeenCalledWith(expect.anything(), 'line-color', '#ff0000');
    expect(mockMapInstance.setPaintProperty).toHaveBeenCalledWith(expect.anything(), 'line-width', 10);
  });

  it('should emit interactions', () => {
    fixture.detectChanges();
    const clickSpy = vi.spyOn(component.onClick, 'emit');
    const enterSpy = vi.spyOn(component.onMouseEnter, 'emit');
    const leaveSpy = vi.spyOn(component.onMouseLeave, 'emit');

    const clickCall = mockMapInstance.on.mock.calls.find((call: any) => call[0] === 'click' && call[1].startsWith('route-layer-'));
    if (clickCall) clickCall[2]();
    expect(clickSpy).toHaveBeenCalled();

    const enterCall = mockMapInstance.on.mock.calls.find((call: any) => call[0] === 'mouseenter' && call[1].startsWith('route-layer-'));
    if (enterCall) enterCall[2]();
    expect(enterSpy).toHaveBeenCalled();

    const leaveCall = mockMapInstance.on.mock.calls.find((call: any) => call[0] === 'mouseleave' && call[1].startsWith('route-layer-'));
    if (leaveCall) leaveCall[2]();
    expect(leaveSpy).toHaveBeenCalled();
  });
});
