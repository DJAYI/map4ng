import { InjectionToken, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DEFAULT_MAP_LABELS, MAP_LABELS, provideMapLabels } from './map-labels';

describe('provideMapLabels', () => {
  it('should be in English by default', () => {
    expect(TestBed.inject(MAP_LABELS)()).toEqual(DEFAULT_MAP_LABELS);
  });

  it('should keep the default of the labels left out', () => {
    TestBed.configureTestingModule({ providers: [provideMapLabels({ zoomIn: 'Acercar' })] });
    expect(TestBed.inject(MAP_LABELS)()).toEqual({ ...DEFAULT_MAP_LABELS, zoomIn: 'Acercar' });
  });

  it('should follow a signal', () => {
    const labels = signal({ zoomIn: 'Acercar' });
    TestBed.configureTestingModule({ providers: [provideMapLabels(labels)] });
    const result = TestBed.inject(MAP_LABELS);
    expect(result().zoomIn).toBe('Acercar');
    labels.set({ zoomIn: 'Aproximar' });
    expect(result().zoomIn).toBe('Aproximar');
  });

  it('should let a function inject its dependencies', () => {
    const LABELS = new InjectionToken('LABELS', { factory: () => signal({ zoomIn: 'Acercar' }) });
    TestBed.configureTestingModule({ providers: [provideMapLabels(() => inject(LABELS))] });
    expect(TestBed.inject(MAP_LABELS)().zoomIn).toBe('Acercar');
  });
});
