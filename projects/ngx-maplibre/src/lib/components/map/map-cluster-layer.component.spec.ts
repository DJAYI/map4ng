import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MapClusterLayerComponent } from './map-cluster-layer.component';
import { MAP_INSTANCE, MAP_LOADED } from '../../tokens/map.tokens';
import { signal } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { mockMapInstance } from '../../test-utils';

describe('MapClusterLayerComponent', () => {
  let component: MapClusterLayerComponent;
  let fixture: ComponentFixture<MapClusterLayerComponent>;

  beforeEach(async () => {
    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [MapClusterLayerComponent],
      providers: [
        { provide: MAP_INSTANCE, useValue: signal(mockMapInstance) },
        { provide: MAP_LOADED, useValue: signal(true) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MapClusterLayerComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('data', { type: 'FeatureCollection', features: [] });
  });

  it('should initialize with clustering enabled', () => {
    mockMapInstance.getSource.mockReturnValue(null);
    fixture.detectChanges();
    expect(mockMapInstance.addSource).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      cluster: true
    }));
  });

  it('should handle cluster click expansion', async () => {
    mockMapInstance.getLayer.mockReturnValue({});
    mockMapInstance.getSource.mockReturnValue(null);
    fixture.detectChanges();
    
    const mockSource = { getClusterExpansionZoom: vi.fn().mockResolvedValue(10) };
    mockMapInstance.getSource.mockReturnValue(mockSource);
    mockMapInstance.queryRenderedFeatures.mockReturnValue([{
      properties: { cluster_id: 1, point_count: 5 },
      geometry: { type: 'Point', coordinates: [0, 0] }
    }]);

    const clickCall = mockMapInstance.on.mock.calls.find((call: any) => 
      call[0] === 'click' && typeof call[1] === 'string' && call[1].startsWith('clusters-')
    );
    if (clickCall) {
      await clickCall[2]({ point: [0, 0] });
    }

    expect(mockSource.getClusterExpansionZoom).toHaveBeenCalled();
    expect(mockMapInstance.easeTo).toHaveBeenCalledWith(expect.objectContaining({ zoom: 10 }));
  });

  it('should emit onPointClick', async () => {
    mockMapInstance.getLayer.mockReturnValue({});
    mockMapInstance.getSource.mockReturnValue(null);
    
    fixture.detectChanges();
    await fixture.whenStable();
    
    mockMapInstance.getSource.mockReturnValue({ setData: vi.fn() });
    
    const emitSpy = vi.spyOn(component.onPointClick, 'emit');
    (component.onPointClick as any).observed = true;

    const clickCall = mockMapInstance.on.mock.calls.find((call: any) => 
      call[0] === 'click' && typeof call[1] === 'string' && call[1].includes('unclustered-point-')
    );
    
    if (clickCall) {
      clickCall[2]({ 
        features: [{ properties: { id: 1 }, geometry: { type: 'Point', coordinates: [0, 0] } }],
        lngLat: { lng: 0, lat: 0 }
      });
    }

    expect(emitSpy).toHaveBeenCalled();
  });

  it('should emit onClusterClick', async () => {
    mockMapInstance.getLayer.mockReturnValue({});
    mockMapInstance.getSource.mockReturnValue(null);
    fixture.detectChanges();
    
    const emitSpy = vi.spyOn(component.onClusterClick, 'emit');
    (component.onClusterClick as any).observed = true;

    const clickCall = mockMapInstance.on.mock.calls.find((call: any) => 
      call[0] === 'click' && typeof call[1] === 'string' && call[1].startsWith('clusters-')
    );
    
    if (clickCall) {
      clickCall[2]({ 
        point: [0, 0],
        lngLat: { lng: 0, lat: 0 }
      });
    }

    expect(emitSpy).toHaveBeenCalled();
  });
});
