import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MarkerTooltipComponent } from './map-marker-tooltip.component';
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

describe('MarkerTooltipComponent', () => {
  let component: MarkerTooltipComponent;
  let fixture: ComponentFixture<MarkerTooltipComponent>;
  let mockMap: any;
  let mockMarker: any;

  beforeEach(async () => {
    const { mockMapInstance, mockMarkerInstance } = await import('../../test-utils');
    mockMap = mockMapInstance;
    mockMarker = mockMarkerInstance;

    await TestBed.configureTestingModule({
      imports: [MarkerTooltipComponent],
      providers: [
        { provide: MAP_INSTANCE, useValue: signal(mockMap) },
        { provide: MARKER_INSTANCE, useValue: signal(mockMarker) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MarkerTooltipComponent);
    component = fixture.componentInstance;
    
    vi.clearAllMocks();
  });

  it('should initialize tooltip popup', async () => {
    const { mockPopupInstance } = await import('../../test-utils');
    fixture.detectChanges();
    expect(mockPopupInstance.setDOMContent).toHaveBeenCalled();
  });

  it('should show tooltip on mouseenter', async () => {
    const { mockPopupInstance } = await import('../../test-utils');
    fixture.detectChanges();
    const element = mockMarker.getElement();
    element.dispatchEvent(new MouseEvent('mouseenter'));
    
    expect(mockPopupInstance.setLngLat).toHaveBeenCalled();
    expect(mockPopupInstance.addTo).toHaveBeenCalledWith(mockMap);
  });
});
