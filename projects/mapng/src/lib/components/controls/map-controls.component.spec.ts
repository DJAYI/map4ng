import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MapControlsComponent } from './map-controls.component';
import { MAP_INSTANCE } from '../../tokens/map.tokens';
import { signal } from '@angular/core';
import { vi } from 'vitest';

describe('MapControlsComponent', () => {
  let component: MapControlsComponent;
  let fixture: ComponentFixture<MapControlsComponent>;
  let mockMap: any;

  beforeEach(async () => {
    mockMap = {
      zoomTo: vi.fn(),
      getZoom: vi.fn().mockReturnValue(10),
      getPitch: vi.fn().mockReturnValue(0),
      getBearing: vi.fn().mockReturnValue(0),
      resetNorthPitch: vi.fn(),
      getContainer: vi.fn().mockReturnValue(document.createElement('div')),
      on: vi.fn(),
      off: vi.fn(),
      flyTo: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [MapControlsComponent],
      providers: [
        { provide: MAP_INSTANCE, useValue: signal(mockMap) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MapControlsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render zoom buttons by default', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[aria-label="Zoom in"]')).toBeTruthy();
    expect(compiled.querySelector('[aria-label="Zoom out"]')).toBeTruthy();
  });

  it('should call map zoom methods', () => {
    const zoomInBtn = fixture.nativeElement.querySelector('[aria-label="Zoom in"]') as HTMLButtonElement;
    zoomInBtn.click();
    expect(mockMap.zoomTo).toHaveBeenCalledWith(11, expect.anything());

    const zoomOutBtn = fixture.nativeElement.querySelector('[aria-label="Zoom out"]') as HTMLButtonElement;
    zoomOutBtn.click();
    expect(mockMap.zoomTo).toHaveBeenCalledWith(9, expect.anything());
  });

  it('should render compass and handle reset', () => {
    fixture.componentRef.setInput('showCompass', true);
    fixture.detectChanges();

    const compassBtn = fixture.nativeElement.querySelector('[aria-label="Reset bearing to north"]') as HTMLButtonElement;
    expect(compassBtn).toBeTruthy();
    
    compassBtn.click();
    expect(mockMap.resetNorthPitch).toHaveBeenCalled();
  });

  it('should handle locate action', async () => {
    fixture.componentRef.setInput('showLocate', true);
    fixture.detectChanges();

    // Mock geolocation
    const mockPos = { coords: { longitude: 1, latitude: 2 } };
    vi.stubGlobal('navigator', {
      ...navigator,
      geolocation: {
        getCurrentPosition: vi.fn().mockImplementation((success) => success(mockPos))
      }
    });

    const emitSpy = vi.spyOn(component.onLocate, 'emit');
    const locateBtn = fixture.nativeElement.querySelector('[aria-label="Find my location"]') as HTMLButtonElement;
    locateBtn.click();

    expect(mockMap.flyTo).toHaveBeenCalled();
    expect(emitSpy).toHaveBeenCalledWith({ longitude: 1, latitude: 2 });
    
    vi.unstubAllGlobals();
  });

  it('should handle fullscreen toggle', () => {
    fixture.componentRef.setInput('showFullscreen', true);
    fixture.detectChanges();

    const fullscreenBtn = fixture.nativeElement.querySelector('[aria-label="Toggle fullscreen"]') as HTMLButtonElement;
    
    // Mock document methods
    vi.stubGlobal('document', {
      ...document,
      fullscreenElement: null
    });
    const container = mockMap.getContainer();
    container.requestFullscreen = vi.fn();
    
    fullscreenBtn.click();
    expect(container.requestFullscreen).toHaveBeenCalled();
    
    vi.unstubAllGlobals();
  });

  describe('when the location is not available', () => {
    const locate = (geolocation?: object) => {
      fixture.componentRef.setInput('showLocate', true);
      fixture.detectChanges();
      vi.stubGlobal('navigator', geolocation ? { geolocation } : {});
      const errors: unknown[] = [];
      component.onLocateError.subscribe((error) => errors.push(error));
      const button = fixture.nativeElement.querySelector('[aria-label="Find my location"]');
      button.click();
      fixture.detectChanges();
      return { errors, button };
    };

    afterEach(() => vi.unstubAllGlobals());

    it.each([
      [1, 'permission-denied'],
      [2, 'position-unavailable'],
      [3, 'timeout'],
    ])('should report the browser error %i as %s', (code, expected) => {
      const { errors, button } = locate({
        getCurrentPosition: (_: unknown, fail: (error: object) => void) =>
          fail({ code, message: 'why' }),
      });
      expect(errors).toEqual([{ code: expected, message: 'why' }]);
      expect(button.disabled).toBe(false);
    });

    it('should report browsers without geolocation', () => {
      expect(locate().errors).toEqual([expect.objectContaining({ code: 'unsupported' })]);
    });
  });
});
