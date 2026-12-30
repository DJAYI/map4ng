import { vi } from 'vitest';

export const mockMapInstance = {
  on: vi.fn(),
  off: vi.fn(),
  remove: vi.fn(),
  setProjection: vi.fn(),
  setStyle: vi.fn(),
  setRenderWorldCopies: vi.fn(),
  jumpTo: vi.fn(),
  easeTo: vi.fn(),
  flyTo: vi.fn(),
  getCenter: vi.fn().mockReturnValue({ lng: -2, lat: 16 }),
  getZoom: vi.fn().mockReturnValue(1.5),
  getBearing: vi.fn().mockReturnValue(0),
  getPitch: vi.fn().mockReturnValue(0),
  isMoving: vi.fn().mockReturnValue(false),
  getContainer: vi.fn().mockReturnValue(document.createElement('div')),
  getCanvas: vi.fn().mockReturnValue(document.createElement('canvas')),
  scrollZoom: { enable: vi.fn(), disable: vi.fn() },
  dragPan: { enable: vi.fn(), disable: vi.fn() },
  dragRotate: { enable: vi.fn(), disable: vi.fn() },
  touchZoomRotate: { enable: vi.fn(), disable: vi.fn() },
  doubleClickZoom: { enable: vi.fn(), disable: vi.fn() },
  keyboard: { enable: vi.fn(), disable: vi.fn() },
  boxZoom: { enable: vi.fn(), disable: vi.fn() },
  addSource: vi.fn(),
  removeSource: vi.fn(),
  getSource: vi.fn(),
  addLayer: vi.fn(),
  removeLayer: vi.fn(),
  getLayer: vi.fn(),
  setPaintProperty: vi.fn(),
  setLayoutProperty: vi.fn(),
  setFeatureState: vi.fn(),
  queryRenderedFeatures: vi.fn().mockReturnValue([]),
};

export const mockMarkerInstance = {
  setLngLat: vi.fn().mockReturnThis(),
  addTo: vi.fn().mockReturnThis(),
  remove: vi.fn(),
  getElement: vi.fn().mockReturnValue(document.createElement('div')),
  on: vi.fn(),
  off: vi.fn(),
  setDraggable: vi.fn(),
  isDraggable: vi.fn().mockReturnValue(false),
  getLngLat: vi.fn().mockReturnValue({ lng: 0, lat: 0 }),
  setOffset: vi.fn(),
  setRotation: vi.fn(),
  getRotation: vi.fn().mockReturnValue(0),
  setRotationAlignment: vi.fn(),
  getRotationAlignment: vi.fn().mockReturnValue('auto'),
  setPitchAlignment: vi.fn(),
  getPitchAlignment: vi.fn().mockReturnValue('auto'),
  setPopup: vi.fn(),
  getPopup: vi.fn(),
  togglePopup: vi.fn(),
};

export const mockPopupInstance = {
  setDOMContent: vi.fn().mockReturnThis(),
  setLngLat: vi.fn().mockReturnThis(),
  addTo: vi.fn().mockReturnThis(),
  remove: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
  isOpen: vi.fn().mockReturnValue(true),
  setMaxWidth: vi.fn().mockReturnThis(),
  setOffset: vi.fn().mockReturnThis(),
  getLngLat: vi.fn().mockReturnValue({ lng: 0, lat: 0 }),
};

export class MockMap {
  constructor() {
    return mockMapInstance;
  }
}
export class MockMarker {
  constructor() {
    return mockMarkerInstance;
  }
}
export class MockPopup {
  constructor() {
    return mockPopupInstance;
  }
}

type Listener = (event: unknown) => void;

/**
 * Map that keeps track of its sources, layers and listeners, to test their whole lifecycle.
 * Unlike `mockMapInstance`, each test creates its own.
 */
export class FakeMap {
  readonly sources = new Map<string, { data: unknown; setData: ReturnType<typeof vi.fn> }>();
  readonly layers = new Map<string, { id: string; beforeId?: string }>();
  readonly paint = new Map<string, unknown>();
  readonly easeTo = vi.fn();
  readonly setLayoutProperty = vi.fn();
  readonly setFeatureState = vi.fn();
  private readonly canvas = document.createElement('canvas');
  private listeners: { type: string; layerId?: string; listener: Listener }[] = [];

  getCanvas = () => this.canvas;
  getSource = (id: string) => this.sources.get(id);
  getLayer = (id: string) => this.layers.get(id);
  removeSource = (id: string) => this.sources.delete(id);
  removeLayer = (id: string) => this.layers.delete(id);

  addSource(id: string, source: { data: unknown }) {
    const entry = {
      data: source.data,
      setData: vi.fn((data: unknown) => (entry.data = data)),
      setClusterOptions: vi.fn(),
      getClusterExpansionZoom: vi.fn().mockResolvedValue(10),
    };
    this.sources.set(id, entry);
  }

  addLayer(layer: { id: string }, beforeId?: string) {
    this.layers.set(layer.id, { ...layer, beforeId });
  }

  setPaintProperty(layerId: string, name: string, value: unknown) {
    this.paint.set(`${layerId}/${name}`, value);
  }

  on(type: string, layerOrListener: string | Listener, listener?: Listener) {
    this.listeners.push(
      typeof layerOrListener === 'string'
        ? { type, layerId: layerOrListener, listener: listener! }
        : { type, listener: layerOrListener },
    );
  }

  off(type: string, layerOrListener: string | Listener, listener?: Listener) {
    const target = listener ?? layerOrListener;
    this.listeners = this.listeners.filter((l) => l.type !== type || l.listener !== target);
  }

  /** Fires an event, on a layer or on the map. */
  fire(type: string, layerId?: string, event: object = {}) {
    for (const l of [...this.listeners]) {
      if (l.type === type && l.layerId === layerId) l.listener({ target: this, ...event });
    }
  }

  /** What `setStyle` does to everything added at runtime. */
  dropStyle() {
    this.sources.clear();
    this.layers.clear();
    this.paint.clear();
  }

  get listenerCount() {
    return this.listeners.length;
  }
}
