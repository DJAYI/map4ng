import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MapPopupComponent } from './map-popup.component';
import { MAP_INSTANCE, MARKER_INSTANCE } from '../../tokens/map.tokens';
import { signal } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';

vi.mock('maplibre-gl', async () => {
  const { MockPopup } = await import('../../test-utils');
  return {
    default: { Popup: MockPopup },
    Popup: MockPopup,
  };
});

describe('MapPopupComponent', () => {
  let component: MapPopupComponent;
  let fixture: ComponentFixture<MapPopupComponent>;
  let mockMap: any;

  beforeEach(async () => {
    const { mockMapInstance } = await import('../../test-utils');
    mockMap = mockMapInstance;

    await TestBed.configureTestingModule({
      imports: [MapPopupComponent],
      providers: [
        { provide: MAP_INSTANCE, useValue: signal(mockMap) },
        { provide: MARKER_INSTANCE, useValue: null }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MapPopupComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('longitude', 0);
    fixture.componentRef.setInput('latitude', 0);
    
    vi.clearAllMocks();
  });

  it('should create a popup and add it to the map', async () => {
    const { mockPopupInstance } = await import('../../test-utils');
    fixture.detectChanges();
    expect(mockPopupInstance.addTo).toHaveBeenCalledWith(mockMap);
  });

  it('should sync position reactively', async () => {
    const { mockPopupInstance } = await import('../../test-utils');
    fixture.detectChanges();
    fixture.componentRef.setInput('longitude', 10);
    fixture.componentRef.setInput('latitude', 20);
    fixture.detectChanges();
    expect(mockPopupInstance.setLngLat).toHaveBeenCalledWith([10, 20]);
  });
});
