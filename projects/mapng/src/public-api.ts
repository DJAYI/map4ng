import { Signal, inject } from '@angular/core';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { MAP_INSTANCE, MAP_LOADED } from './lib/tokens/map.tokens';

/**
 * Hook-like function to access the map instance and its loaded state.
 * Must be used within a component provided by MapComponent.
 */
export function injectMap(): { map: Signal<MapLibreMap | null>; isLoaded: Signal<boolean> } {
  return { map: inject(MAP_INSTANCE), isLoaded: inject(MAP_LOADED) };
}

export * from './lib/tokens/map.tokens';
export * from './lib/tokens/map-labels';
export * from './lib/services/map-theme.service';
export * from './lib/components/map/map.component';
export * from './lib/components/map/map-route.component';
export * from './lib/components/map/map-arc.component';
export * from './lib/components/map/map-cluster-layer.component';
export * from './lib/components/map/map-polygon.component';
export * from './lib/components/marker/map-marker.component';
export * from './lib/components/marker/map-marker-content.component';
export * from './lib/components/marker/map-marker-label.component';
export * from './lib/components/marker/map-marker-tooltip.component';
export * from './lib/components/marker/map-marker-popup.component';
export * from './lib/components/popup/map-popup.component';
export * from './lib/components/controls/map-controls.component';
