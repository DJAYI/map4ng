import { InjectionToken, Provider, Signal, computed, isSignal, signal } from '@angular/core';

/** Texts that the components expose to assistive technology. */
export interface MapLabels {
  map: string;
  loadingMap: string;
  /** Used by the markers without their own `ariaLabel`. */
  marker: string;
  closePopup: string;
  zoomIn: string;
  zoomOut: string;
  resetBearing: string;
  locate: string;
  fullscreen: string;
}

export const DEFAULT_MAP_LABELS: MapLabels = {
  map: 'Map',
  loadingMap: 'Loading map',
  marker: 'Map marker',
  closePopup: 'Close popup',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  resetBearing: 'Reset bearing to north',
  locate: 'Find my location',
  fullscreen: 'Toggle fullscreen',
};

export const MAP_LABELS = new InjectionToken<Signal<MapLabels>>('MAP_LABELS', {
  providedIn: 'root',
  factory: () => signal(DEFAULT_MAP_LABELS).asReadonly(),
});

type PartialLabels = Partial<MapLabels> | Signal<Partial<MapLabels>>;

/**
 * Translates the labels; the ones left out stay in English. Pass a signal to change the language
 * at runtime, or a function to create the labels with `inject()`.
 */
export function provideMapLabels(labels: PartialLabels | (() => PartialLabels)): Provider {
  return {
    provide: MAP_LABELS,
    useFactory: (): Signal<MapLabels> => {
      const source = typeof labels === 'function' && !isSignal(labels) ? labels() : labels;
      return computed(() => ({ ...DEFAULT_MAP_LABELS, ...(isSignal(source) ? source() : source) }));
    },
  };
}
