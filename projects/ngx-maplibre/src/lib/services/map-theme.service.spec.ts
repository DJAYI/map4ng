import { TestBed } from '@angular/core/testing';
import { MapThemeService } from './map-theme.service';
import { PLATFORM_ID } from '@angular/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('MapThemeService', () => {
  let service: MapThemeService;

  beforeEach(() => {
    // Mock matchMedia
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    TestBed.configureTestingModule({
      providers: [
        MapThemeService,
        { provide: PLATFORM_ID, useValue: 'browser' }
      ]
    });
    service = TestBed.inject(MapThemeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should detect light/dark theme', () => {
    expect(service.theme()).toBeDefined();
  });

  it('should toggle theme', () => {
    const initial = service.theme();
    service.toggleTheme();
    expect(service.theme()).not.toBe(initial);
  });

  it('should set theme explicitly', () => {
    service.setTheme('dark');
    expect(service.theme()).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    
    service.setTheme('light');
    expect(service.theme()).toBe('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);
  });
});
