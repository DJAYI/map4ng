import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MapMarkerComponent } from './map-marker.component';
import { MAP_INSTANCE, MARKER_INSTANCE } from '../../tokens/map.tokens';
import { signal, Component, ElementRef } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MarkerContentComponent } from './map-marker-content.component';
import { MockMarker, mockMarkerInstance, mockMapInstance } from '../../test-utils';

vi.mock('maplibre-gl', async () => {
  const { MockMarker } = await import('../../test-utils');
  return {
    default: { Marker: MockMarker },
    Marker: MockMarker,
  };
});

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
});
