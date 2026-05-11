import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MarkerPopupComponent } from './map-marker-popup.component';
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

describe('MarkerPopupComponent', () => {
  let component: MarkerPopupComponent;
  let fixture: ComponentFixture<MarkerPopupComponent>;
  let mockMap: any;
  let mockMarker: any;

  beforeEach(async () => {
    const { mockMapInstance, mockMarkerInstance } = await import('../../test-utils');
    mockMap = mockMapInstance;
    mockMarker = mockMarkerInstance;

    await TestBed.configureTestingModule({
      imports: [MarkerPopupComponent],
      providers: [
        { provide: MAP_INSTANCE, useValue: signal(mockMap) },
        { provide: MARKER_INSTANCE, useValue: signal(mockMarker) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MarkerPopupComponent);
    component = fixture.componentInstance;
    
    vi.clearAllMocks();
  });

  it('should initialize and attach to marker', async () => {
    const { mockPopupInstance } = await import('../../test-utils');
    fixture.detectChanges();
    expect(mockMarker.setPopup).toHaveBeenCalledWith(mockPopupInstance);
  });

  it('should emit onClose', async () => {
    const { mockPopupInstance } = await import('../../test-utils');
    fixture.detectChanges();
    const emitSpy = vi.spyOn(component.onClose, 'emit');
    
    const closeCall = mockPopupInstance.on.mock.calls.find((call: any) => call[0] === 'close');
    if (closeCall) closeCall[1]();
    
    expect(emitSpy).toHaveBeenCalled();
  });
});
