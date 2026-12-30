import { vi } from 'vitest';

// Here and not in each spec: the specs share their modules, so with different mocks
// the result would depend on the order in which they run.
vi.mock('maplibre-gl', async () => {
  const { MockMap, MockMarker, MockPopup } = await import('./lib/test-utils');
  const { LngLat } = await vi.importActual<typeof import('maplibre-gl')>('maplibre-gl');
  const mock = { Map: MockMap, Marker: MockMarker, Popup: MockPopup, LngLat };
  return { ...mock, default: mock };
});
