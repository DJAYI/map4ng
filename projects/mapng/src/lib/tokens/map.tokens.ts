import { InjectionToken, WritableSignal } from '@angular/core';
import type { Map as MapLibreMap, Marker } from 'maplibre-gl';

/** Map created by the closest `<map-gl>`; `null` until it is initialized in the browser. */
export const MAP_INSTANCE = new InjectionToken<WritableSignal<MapLibreMap | null>>('MAP_INSTANCE');

/** Whether the current style is loaded. Goes back to `false` while a new style is loading. */
export const MAP_LOADED = new InjectionToken<WritableSignal<boolean>>('MAP_LOADED');

/** Marker created by the closest `<map-marker>`. */
export const MARKER_INSTANCE = new InjectionToken<WritableSignal<Marker | null>>('MARKER_INSTANCE');

export interface MapConfig {
  lightStyle?: string;
  darkStyle?: string;
}

/** Styles used for any theme that `MAP_CONFIG` or the `styles` input leaves out. */
export const DEFAULT_MAP_CONFIG: Required<MapConfig> = {
  lightStyle: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
  darkStyle: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
};

export const MAP_CONFIG = new InjectionToken<MapConfig>('MAP_CONFIG', {
  providedIn: 'root',
  factory: () => DEFAULT_MAP_CONFIG,
});
