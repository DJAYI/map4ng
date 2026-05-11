import { InjectionToken, signal } from '@angular/core';
import { Map as MapLibreMap } from 'maplibre-gl';

export const MAP_INSTANCE = new InjectionToken<ReturnType<typeof signal<MapLibreMap | null>>>('MAP_INSTANCE');
export const MAP_LOADED = new InjectionToken<ReturnType<typeof signal<boolean>>>('MAP_LOADED');
export const MARKER_INSTANCE = new InjectionToken<ReturnType<typeof signal<any | null>>>('MARKER_INSTANCE');

export interface MapConfig {
  lightStyle?: string;
  darkStyle?: string;
}

export const MAP_CONFIG = new InjectionToken<MapConfig>('MAP_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    lightStyle: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
    darkStyle: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
  })
});
