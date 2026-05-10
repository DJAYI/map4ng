import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MapComponent } from './map.component';
import { MapThemeService } from '../../services/map-theme.service';
import { signal, PLATFORM_ID, Component } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { injectMap } from '../../../public-api';

vi.mock('maplibre-gl', async () => {
  const { MockMap } = await import('../../test-utils');
  return {
    default: { Map: MockMap },
    Map: MockMap,
  };
});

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
});
