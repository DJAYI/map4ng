import { inject, signal } from '@angular/core';
import { MAP_INSTANCE, MAP_LOADED } from './lib/tokens/map.tokens';

/**
 * Hook-like function to access the map instance and its loaded state.
 * Must be used within a component provided by MapComponent.
 */
export function injectMap() {
  const map = inject(MAP_INSTANCE);
  const isLoaded = inject(MAP_LOADED);
  return { map, isLoaded };
}

export * from './lib/tokens/map.tokens';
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
