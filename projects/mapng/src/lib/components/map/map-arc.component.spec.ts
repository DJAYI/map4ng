import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MapArcComponent } from './map-arc.component';
import { MAP_INSTANCE, MAP_LOADED } from '../../tokens/map.tokens';
import { signal } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { mockMapInstance } from '../../test-utils';

describe('MapArcComponent', () => {
  let component: MapArcComponent;
  let fixture: ComponentFixture<MapArcComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MapArcComponent],
      providers: [
        { provide: MAP_INSTANCE, useValue: signal(mockMapInstance) },
        { provide: MAP_LOADED, useValue: signal(true) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MapArcComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('data', [{ id: 1, from: [0, 0], to: [1, 1] }]);
    
    vi.clearAllMocks();
  });

  it('should initialize and generate arcs', () => {
    fixture.detectChanges();
    expect(mockMapInstance.addSource).toHaveBeenCalled();
    expect(mockMapInstance.addLayer).toHaveBeenCalled();
  });

  it('should sync styles reactively', () => {
    mockMapInstance.getLayer.mockReturnValue({});
    fixture.detectChanges();
    
    fixture.componentRef.setInput('paint', { 'line-color': '#ff0000' });
    fixture.detectChanges();
    
    expect(mockMapInstance.setPaintProperty).toHaveBeenCalledWith(expect.anything(), 'line-color', '#ff0000');
  });

  it('should handle merged hover paint', () => {
    mockMapInstance.getLayer.mockReturnValue({});
    fixture.componentRef.setInput('hoverPaint', { 'line-color': '#00ff00' });
    fixture.detectChanges();
    
    const paintArgCall = mockMapInstance.setPaintProperty.mock.calls.find((call: any) => call[1] === 'line-color');
    const paintArg = paintArgCall ? paintArgCall[2] : null;
    expect(Array.isArray(paintArg)).toBe(true);
    if (Array.isArray(paintArg)) expect(paintArg[0]).toBe('case');
  });

  it('should emit onClick event', () => {
    fixture.detectChanges();
    const emitSpy = vi.spyOn(component.onClick, 'emit');
    
    const clickCall = mockMapInstance.on.mock.calls.find((call: any) => call[0] === 'click' && call[1].startsWith('arc-hit-layer-'));
    if (clickCall) {
      clickCall[2]({ 
        features: [{ id: 1 }],
        lngLat: { lng: 0, lat: 0 }
      });
    }
    
    expect(emitSpy).toHaveBeenCalled();
  });

  it.each([
    ['eastwards', 170, -170, 190],
    ['westwards', -170, 170, -190],
    ['inside the map', -90, 90, 90],
  ])('should take the shortest way %s', (_, from, to, expected) => {
    fixture.componentRef.setInput('data', [{ id: 1, from: [from, 0], to: [to, 10] }]);
    fixture.detectChanges();
    const { coordinates } = mockMapInstance.addSource.mock.calls[0][1].data.features[0].geometry;
    expect(coordinates[0]).toEqual([from, 0]);
    expect(coordinates.at(-1)).toEqual([expected, 10]);
  });
});
