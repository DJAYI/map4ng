import { vi } from 'vitest';

export const mockMapInstance = {
  on: vi.fn(),
  off: vi.fn(),
  remove: vi.fn(),
  setProjection: vi.fn(),
  setStyle: vi.fn(),
  jumpTo: vi.fn(),
  easeTo: vi.fn(),
  flyTo: vi.fn(),
  getCenter: vi.fn().mockReturnValue({ lng: -2, lat: 16 }),
  getZoom: vi.fn().mockReturnValue(1.5),
  getBearing: vi.fn().mockReturnValue(0),
  getPitch: vi.fn().mockReturnValue(0),
  isMoving: vi.fn().mockReturnValue(false),
  getContainer: vi.fn().mockReturnValue(document.createElement('div')),
  getCanvas: vi.fn().mockReturnValue({ style: {} }),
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
  queryRenderedFeatures: vi.fn().mockReturnValue([])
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
  getLngLat: vi.fn().mockReturnValue({ lng: 0, lat: 0 })
};

export class MockMap { constructor() { return mockMapInstance; } }
export class MockMarker { constructor() { return mockMarkerInstance; } }
export class MockPopup { constructor() { return mockPopupInstance; } }
