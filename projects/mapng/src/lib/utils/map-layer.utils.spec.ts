import { Type, WritableSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MapArcComponent } from '../components/map/map-arc.component';
import { MapClusterLayerComponent } from '../components/map/map-cluster-layer.component';
import { MapPolygonComponent } from '../components/map/map-polygon.component';
import { MapRouteComponent } from '../components/map/map-route.component';
import { FakeMap } from '../test-utils';
import { MAP_INSTANCE, MAP_LOADED } from '../tokens/map.tokens';

const cases: { name: string; type: Type<unknown>; inputs: object; layers: number }[] = [
  {
    name: 'map-route',
    type: MapRouteComponent,
    inputs: {
      coordinates: [
        [0, 0],
        [1, 1],
      ],
    },
    layers: 1,
  },
  {
    name: 'map-arc',
    type: MapArcComponent,
    inputs: { data: [{ id: 1, from: [0, 0], to: [1, 1] }] },
    layers: 2,
  },
  {
    name: 'map-polygon',
    type: MapPolygonComponent,
    inputs: {
      coordinates: [
        [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
      ],
    },
    layers: 2,
  },
  {
    name: 'map-cluster-layer',
    type: MapClusterLayerComponent,
    inputs: { data: { type: 'FeatureCollection', features: [] } },
    layers: 3,
  },
];

let map: FakeMap;
let instance: WritableSignal<FakeMap | null>;
let loaded: WritableSignal<boolean>;

beforeEach(() => {
  map = new FakeMap();
  instance = signal<FakeMap | null>(null);
  loaded = signal(false);
  TestBed.configureTestingModule({
    providers: [
      { provide: MAP_INSTANCE, useValue: instance },
      { provide: MAP_LOADED, useValue: loaded },
    ],
  });
});

function create<T>(type: Type<T>, inputs: object): ComponentFixture<T> {
  const fixture = TestBed.createComponent(type);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return fixture;
}

function load(fixture: ComponentFixture<unknown>) {
  instance.set(map);
  loaded.set(true);
  fixture.detectChanges();
}

describe.each(cases)('layer lifecycle: $name', ({ type, inputs, layers }) => {
  it('waits for a map that loads after the component', () => {
    const fixture = create(type, inputs);
    instance.set(map);
    fixture.detectChanges();
    expect(map.layers.size).toBe(0);

    loaded.set(true);
    fixture.detectChanges();
    expect(map.sources.size).toBe(1);
    expect(map.layers.size).toBe(layers);
  });

  it('adds its layers again after a style change, without duplicating listeners', () => {
    const fixture = create(type, inputs);
    load(fixture);
    const listeners = map.listenerCount;

    loaded.set(false);
    fixture.detectChanges();
    map.dropStyle();
    loaded.set(true);
    fixture.detectChanges();

    expect(map.layers.size).toBe(layers);
    expect(map.listenerCount).toBe(listeners);
  });

  it('adds its layers again when the application calls setStyle directly', () => {
    load(create(type, inputs));
    map.dropStyle();
    map.fire('style.load');
    expect(map.layers.size).toBe(layers);
  });

  it('removes sources, layers and listeners on destroy', () => {
    const fixture = create(type, inputs);
    load(fixture);
    fixture.destroy();
    expect([map.sources.size, map.layers.size, map.listenerCount]).toEqual([0, 0, 0]);
  });

  it('does not touch a map that was destroyed first', () => {
    const fixture = create(type, inputs);
    load(fixture);
    const getLayer = vi.spyOn(map, 'getLayer');
    instance.set(null);
    loaded.set(false);
    fixture.destroy();
    expect(getLayer).not.toHaveBeenCalled();
  });
});

describe('layer inputs', () => {
  const route = [
    [0, 0],
    [1, 1],
  ];
  const sourceData = () => [...map.sources.values()][0].data as GeoJSON.FeatureCollection;

  it('empties the route when it has fewer than two points', () => {
    const fixture = create(MapRouteComponent, { coordinates: route });
    load(fixture);
    expect(sourceData().features.length).toBe(1);
    fixture.componentRef.setInput('coordinates', [[0, 0]]);
    fixture.detectChanges();
    expect(sourceData().features.length).toBe(0);
  });

  it('clears dashArray', () => {
    const fixture = create(MapRouteComponent, { id: 'r', coordinates: route, dashArray: [2, 1] });
    load(fixture);
    expect(map.paint.get('route-layer-r/line-dasharray')).toEqual([2, 1]);
    fixture.componentRef.setInput('dashArray', undefined);
    fixture.detectChanges();
    expect(map.paint.get('route-layer-r/line-dasharray')).toBeUndefined();
  });

  it('toggles interaction after creation and restores the cursor', () => {
    const fixture = create(MapRouteComponent, { id: 'r', coordinates: route });
    const clicked = vi.fn();
    fixture.componentInstance.onClick.subscribe(clicked);
    load(fixture);
    map.fire('mouseenter', 'route-layer-r');
    expect(map.getCanvas().style.cursor).toBe('pointer');

    fixture.componentRef.setInput('interactive', false);
    fixture.detectChanges();
    map.fire('click', 'route-layer-r');
    expect(clicked).not.toHaveBeenCalled();
    expect(map.getCanvas().style.cursor).toBe('');
  });

  it('moves to the new ids when id changes', () => {
    const fixture = create(MapRouteComponent, { id: 'a', coordinates: route });
    load(fixture);
    fixture.componentRef.setInput('id', 'b');
    fixture.detectChanges();
    expect([...map.layers.keys()]).toEqual(['route-layer-b']);
  });

  it('ignores a beforeId that the style does not have', () => {
    const inputs = {
      id: 'p',
      coordinates: [
        [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
      ],
      beforeId: 'labels',
    };
    const fixture = create(MapPolygonComponent, inputs);
    load(fixture);
    expect(map.layers.get('polygon-fill-p')?.beforeId).toBeUndefined();

    map.dropStyle();
    map.addLayer({ id: 'labels' });
    map.fire('style.load');
    expect(map.layers.get('polygon-fill-p')?.beforeId).toBe('labels');
  });

  it('resets arc paint properties that are no longer given', () => {
    const fixture = create(MapArcComponent, {
      id: 'a',
      data: [{ id: 1, from: [0, 0], to: [1, 1] }],
      paint: { 'line-color': 'red', 'line-width': 9 },
    });
    load(fixture);
    fixture.componentRef.setInput('paint', { 'line-color': 'blue' });
    fixture.detectChanges();
    expect(map.paint.get('arc-layer-a/line-color')).toBe('blue');
    expect(map.paint.get('arc-layer-a/line-width')).toBeUndefined();
  });
});
