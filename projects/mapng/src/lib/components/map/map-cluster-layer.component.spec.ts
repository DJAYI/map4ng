import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeMap } from '../../test-utils';
import { MAP_INSTANCE, MAP_LOADED } from '../../tokens/map.tokens';
import { MapClusterLayerComponent } from './map-cluster-layer.component';

describe('MapClusterLayerComponent', () => {
  let map: FakeMap;
  let fixture: ComponentFixture<MapClusterLayerComponent<unknown>>;

  const layerId = (prefix: string) => [...map.layers.keys()].find((id) => id.startsWith(prefix))!;
  const source = () => [...map.sources.values()][0];
  const event = (coordinates: number[], lng = coordinates[0], properties = {}) => ({
    lngLat: { lng, lat: coordinates[1] },
    features: [{ properties, geometry: { type: 'Point', coordinates } }],
  });
  const clickCluster = () =>
    map.fire('click', layerId('clusters-'), event([1, 2], 1, { cluster_id: 7, point_count: 5 }));

  beforeEach(() => {
    map = new FakeMap();
    TestBed.configureTestingModule({
      providers: [
        { provide: MAP_INSTANCE, useValue: signal(map) },
        { provide: MAP_LOADED, useValue: signal(true) },
      ],
    });
    fixture = TestBed.createComponent(MapClusterLayerComponent);
    fixture.componentRef.setInput('data', '/first.geojson');
    fixture.detectChanges();
  });

  it('expands the cluster on click when nobody listens to onClusterClick', async () => {
    clickCluster();
    await vi.waitFor(() => expect(map.easeTo).toHaveBeenCalledWith({ center: [1, 2], zoom: 10 }));
  });

  it('emits onClusterClick instead of expanding when there are listeners', async () => {
    const listener = vi.fn();
    fixture.componentInstance.onClusterClick.subscribe(listener);
    clickCluster();
    await Promise.resolve();
    expect(listener).toHaveBeenCalledWith({ clusterId: 7, coordinates: [1, 2], pointCount: 5 });
    expect(map.easeTo).not.toHaveBeenCalled();
  });

  it('emits onPointClick on the copy of the world that was clicked', () => {
    const listener = vi.fn();
    fixture.componentInstance.onPointClick.subscribe(listener);
    map.fire('click', layerId('unclustered-point-'), event([170, 0], -190));
    expect(listener.mock.calls[0][0].coordinates).toEqual([-190, 0]);
  });

  it('shows the pointer cursor on points only when they are clickable', () => {
    map.fire('mouseenter', layerId('unclustered-point-'), event([0, 0]));
    expect(map.getCanvas().style.cursor).toBe('');
    fixture.componentInstance.onPointClick.subscribe(() => {});
    map.fire('mouseenter', layerId('unclustered-point-'), event([0, 0]));
    expect(map.getCanvas().style.cursor).toBe('pointer');
  });

  it('loads a new data URL, without requesting the first one twice', () => {
    expect(source().setData).not.toHaveBeenCalled();
    fixture.componentRef.setInput('data', '/second.geojson');
    fixture.detectChanges();
    expect(source().setData).toHaveBeenCalledExactlyOnceWith('/second.geojson');
  });
});
