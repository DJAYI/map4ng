import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MapComponent } from './map.component';
import { MapThemeService } from '../../services/map-theme.service';
import { signal, PLATFORM_ID, Component } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { injectMap } from '../../../public-api';
import { mockMapInstance } from '../../test-utils';
import { DEFAULT_MAP_CONFIG, MAP_CONFIG } from '../../tokens/map.tokens';

@Component({
  standalone: true,
  template: `<div>Map Child</div>`
})
class MapChildComponent {
  mapInfo = injectMap();
}

describe('MapComponent', () => {
  let component: MapComponent;
  let fixture: ComponentFixture<MapComponent>;
  let mockThemeService: any;

  beforeEach(async () => {
    mockThemeService = {
      theme: signal('light')
    };

    await TestBed.configureTestingModule({
      imports: [MapComponent, MapChildComponent],
      providers: [
        { provide: MapThemeService, useValue: mockThemeService },
        { provide: PLATFORM_ID, useValue: 'browser' }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MapComponent);
    component = fixture.componentInstance;
    
    vi.clearAllMocks();
  });

  it('should initialize MapLibre GL instance', () => {
    fixture.detectChanges();
    expect(component.mapInstance()).toBeDefined();
  });

  it('should show loading indicator by default', () => {
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.animate-pulse')).toBeTruthy();
  });

  it('should hide loading indicator when isLoaded is true', () => {
    fixture.detectChanges();
    component.isLoaded.set(true);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.animate-pulse')).toBeFalsy();
  });

  const fire = (type: string, event: object = {}) => {
    for (const [name, listener] of mockMapInstance.on.mock.calls) {
      if (name === type) listener(event);
    }
    fixture.detectChanges();
  };

  it('disables every handler when interactive is false', () => {
    fixture.componentRef.setInput('interactive', false);
    fixture.detectChanges();
    expect(mockMapInstance.dragPan.enable).not.toHaveBeenCalled();
    expect(mockMapInstance.dragPan.disable).toHaveBeenCalled();
    expect(mockMapInstance.keyboard.disable).toHaveBeenCalled();
  });

  it('is not loaded while the style of the new theme loads', () => {
    fixture.detectChanges();
    fire('style.load');
    expect(component.isLoaded()).toBe(true);

    fixture.componentRef.setInput('theme', 'dark');
    fixture.detectChanges();
    expect(mockMapInstance.setStyle).toHaveBeenCalledWith(
      DEFAULT_MAP_CONFIG.darkStyle,
      expect.objectContaining({ diff: true }),
    );
    expect(component.isLoaded()).toBe(false);

    fire('style.load');
    expect(component.isLoaded()).toBe(true);
  });

  it('keeps the previous style usable when the new one fails, but not for tile errors', () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    fixture.detectChanges();
    fire('style.load');
    fixture.componentRef.setInput('theme', 'dark');
    fixture.detectChanges();

    fire('error', { error: new Error('tile'), sourceId: 'tiles' });
    expect(component.isLoaded()).toBe(false);
    fire('error', { error: new Error('style') });
    expect(component.isLoaded()).toBe(true);
    expect(logged).toHaveBeenCalledTimes(2);
    logged.mockRestore();
  });

  it('writes the viewport back to the models and emits it', () => {
    const emitted = vi.fn();
    component.onViewportChange.subscribe(emitted);
    fixture.detectChanges();
    fire('move');
    expect(component.center()).toEqual([-2, 16]);
    expect(component.zoom()).toBe(1.5);
    expect(emitted).toHaveBeenCalledExactlyOnceWith({
      center: [-2, 16],
      zoom: 1.5,
      bearing: 0,
      pitch: 0,
    });
  });
});

describe('MapComponent with a partial MAP_CONFIG', () => {
  it('uses the default style for the theme that is missing', () => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: MapThemeService, useValue: { theme: signal('light') } },
        { provide: MAP_CONFIG, useValue: { lightStyle: '/light.json' } },
      ],
    });
    const fixture = TestBed.createComponent(MapComponent);
    fixture.detectChanges();
    fixture.componentRef.setInput('theme', 'dark');
    fixture.detectChanges();
    expect(mockMapInstance.setStyle).toHaveBeenCalledWith(
      DEFAULT_MAP_CONFIG.darkStyle,
      expect.objectContaining({ diff: true }),
    );
  });
});
