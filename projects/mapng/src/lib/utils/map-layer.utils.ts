import { effect, inject, untracked } from '@angular/core';
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  MapLayerEventType,
  MapLayerMouseEvent,
} from 'maplibre-gl';
import { MAP_INSTANCE, MAP_LOADED } from '../tokens/map.tokens';

let nextId = 0;

/** Suffix that keeps the source and layer ids of each component instance unique. */
export function createLayerId(): string {
  return `map4ng-${nextId++}`;
}

export interface MapLayerSetup {
  sourceId: () => string;
  layerIds: () => string[];
  /** Existing layer to insert below. Ignored when the current style does not have it. */
  beforeId?: () => string | undefined;
  /** Adds the source and its layers. Runs untracked: later input changes need their own effect. */
  add: (map: MapLibreMap, beforeId: string | undefined) => void;
}

/**
 * Owns the lifecycle of a source and its layers: adds them once the style is loaded, adds them
 * again after every style change (MapLibre drops them) and removes them on destroy.
 *
 * Call it before the effects that update the layers, so that these find them already added.
 */
export function useMapLayers({ sourceId, layerIds, beforeId, add }: MapLayerSetup): void {
  const mapInstance = inject(MAP_INSTANCE);
  const isLoaded = inject(MAP_LOADED);

  effect((onCleanup) => {
    const map = mapInstance();
    if (!map || !isLoaded()) return;

    const source = sourceId();
    const layers = layerIds();
    const before = beforeId?.();

    const ensureLayers = () => {
      if (map.getSource(source)) return;
      untracked(() => add(map, before && map.getLayer(before) ? before : undefined));
    };

    ensureLayers();
    // Also covers `map.setStyle()` called directly by the application.
    map.on('style.load', ensureLayers);

    onCleanup(() => {
      // <map-gl> clears the instance when it destroys the map, which already removes everything.
      if (untracked(mapInstance) !== map) return;
      map.off('style.load', ensureLayers);
      try {
        for (const id of layers) if (map.getLayer(id)) map.removeLayer(id);
        if (map.getSource(source)) map.removeSource(source);
      } catch {
        // The style is being replaced, and the layers go away with it.
      }
    });
  });
}

/** Runs `sync` with the map whenever the style is loaded and a signal read by `sync` changes. */
export function syncWithMap(sync: (map: MapLibreMap) => void): void {
  const mapInstance = inject(MAP_INSTANCE);
  const isLoaded = inject(MAP_LOADED);

  effect(() => {
    const map = mapInstance();
    if (map && isLoaded()) sync(map);
  });
}

export function setSourceData(
  map: MapLibreMap,
  sourceId: string,
  data: GeoJSON.GeoJSON | string,
): void {
  map.getSource<GeoJSONSource>(sourceId)?.setData(data);
}

/** Applies paint properties to a layer. `undefined` restores the default of the property. */
export function setPaint(map: MapLibreMap, layerId: string, paint: object): void {
  if (!map.getLayer(layerId)) return;
  for (const [name, value] of Object.entries(paint)) {
    map.setPaintProperty(layerId, name as Parameters<MapLibreMap['setPaintProperty']>[1], value);
  }
}

export interface LayerInteractions {
  layerId: () => string;
  enabled?: () => boolean;
  /** Whether hovering shows the pointer cursor. Defaults to always. */
  pointer?: () => boolean;
  click?: (event: MapLayerMouseEvent) => void;
  enter?: (event: MapLayerMouseEvent) => void;
  move?: (event: MapLayerMouseEvent) => void;
  leave?: (event: MapLayerMouseEvent) => void;
  /** Runs when the listeners are removed, to undo any hover state. */
  reset?: (map: MapLibreMap) => void;
}

/**
 * Binds mouse events to a layer once per map, however many times the layer is added again, and
 * unbinds them on destroy or when interaction is disabled.
 */
export function useLayerInteractions(options: LayerInteractions): void {
  const mapInstance = inject(MAP_INSTANCE);

  effect((onCleanup) => {
    const map = mapInstance();
    if (!map || options.enabled?.() === false) return;

    const layerId = options.layerId();
    let hovering = false;
    const setHovering = (next: boolean) => {
      if (next === hovering) return;
      hovering = next;
      map.getCanvas().style.cursor = next ? 'pointer' : '';
    };

    const listeners: Partial<Record<keyof MapLayerEventType, (event: MapLayerMouseEvent) => void>> =
      {
        click: (event) => options.click?.(event),
        mouseenter: (event) => {
          if (options.pointer?.() ?? true) setHovering(true);
          options.enter?.(event);
        },
        mouseleave: (event) => {
          setHovering(false);
          options.leave?.(event);
        },
      };
    if (options.move) listeners.mousemove = options.move;

    const entries = Object.entries(listeners) as ['click', (event: MapLayerMouseEvent) => void][];
    for (const [type, listener] of entries) map.on(type, layerId, listener);

    onCleanup(() => {
      if (untracked(mapInstance) !== map) return;
      for (const [type, listener] of entries) map.off(type, layerId, listener);
      setHovering(false);
      options.reset?.(map);
    });
  });
}
