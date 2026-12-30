import {
  ChangeDetectionStrategy,
  Component,
  WritableSignal,
  signal,
  viewChild,
} from '@angular/core';
import type { LngLatLike, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import {
  MapArcComponent,
  MapArcDatum,
  MapClusterLayerComponent,
  MapComponent,
  MapControlsComponent,
  MapLabels,
  MapMarkerComponent,
  MapPolygonComponent,
  MapPopupComponent,
  MapRouteComponent,
  MapStyleOption,
  MarkerLabelComponent,
  MarkerPopupComponent,
  MarkerTooltipComponent,
  Theme,
} from 'mapng';

/** Styles without tiles or fonts, so that the tests do not depend on the network. */
function plainStyle(color: string, extraLayer?: string): StyleSpecification {
  const layers: StyleSpecification['layers'] = [
    { id: 'background', type: 'background', paint: { 'background-color': color } },
  ];
  if (extraLayer) {
    layers.push({ id: extraLayer, type: 'background', paint: { 'background-opacity': 0 } });
  }
  return { version: 8, sources: {}, layers };
}

function point(longitude: number, latitude: number): GeoJSON.Feature<GeoJSON.Point> {
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Point', coordinates: [longitude, latitude] },
  };
}

@Component({
  selector: 'app-root',
  imports: [
    MapArcComponent,
    MapClusterLayerComponent,
    MapComponent,
    MapControlsComponent,
    MapMarkerComponent,
    MapPolygonComponent,
    MapPopupComponent,
    MapRouteComponent,
    MarkerLabelComponent,
    MarkerPopupComponent,
    MarkerTooltipComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (showMap()) {
      <form (submit)="record('submit'); $event.preventDefault()">
        <div style="width: 600px; height: 400px">
          <map-gl
            [styles]="styles()"
            [theme]="theme()"
            [(center)]="center"
            [(zoom)]="zoom"
            [interactive]="interactive()"
          >
            @if (showLayers()) {
              <map-route
                id="r"
                [coordinates]="route()"
                [dashArray]="dashArray()"
                (onClick)="record('route')"
              />
              <map-arc id="a" beforeId="only-in-light" [data]="arcs()" (onClick)="record('arc')" />
              <map-polygon id="p" [coordinates]="polygon" (onClick)="record('polygon')" />
              <map-cluster-layer
                [data]="points"
                (onClusterClick)="record('cluster')"
                (onPointClick)="record('point')"
              />
            }
            <map-marker
              ariaLabel="Marker with popup"
              [longitude]="0"
              [latitude]="25"
              (onClick)="record('marker')"
            >
              @if (showMarkerPopup()) {
                <marker-popup (onClose)="record('markerPopupClose')">
                  <b id="marker-popup">Popup</b>
                </marker-popup>
              }
              <marker-tooltip><i id="tooltip">Tooltip</i></marker-tooltip>
            </map-marker>
            <map-marker [longitude]="-20" [latitude]="25" />
            <map-marker [longitude]="-40" [latitude]="25">
              <marker-label>Visible name</marker-label>
            </map-marker>
            @if (showPopup()) {
              <map-popup
                [longitude]="40"
                [latitude]="20"
                [closeButton]="true"
                [options]="{ maxWidth: '123px', closeOnClick: false }"
                (onClose)="record('popupClose')"
              >
                <b id="popup">Popup</b>
              </map-popup>
            }
            @if (showControls()) {
              <map-controls
                [showCompass]="true"
                [showLocate]="true"
                [showFullscreen]="true"
                (onLocate)="record('locate')"
                (onLocateError)="record('locateError:' + $event.code)"
              />
            }
          </map-gl>
        </div>
      </form>
    }
  `,
})
export class HarnessComponent {
  readonly showMap = signal(true);
  readonly showLayers = signal(true);
  readonly showMarkerPopup = signal(true);
  readonly showPopup = signal(true);
  readonly showControls = signal(true);

  readonly interactive = signal(true);
  readonly theme = signal<Theme>('light');
  readonly styles = signal<{ light: MapStyleOption; dark: MapStyleOption }>({
    light: plainStyle('#fff', 'only-in-light'),
    dark: plainStyle('#000'),
  });
  readonly center = signal<LngLatLike>([0, 0]);
  readonly zoom = signal(1);
  readonly dashArray = signal<number[] | undefined>([2, 2]);
  readonly route = signal<[number, number][]>([
    [-40, 40],
    [40, 40],
  ]);
  readonly arcs = signal<MapArcDatum[]>([{ id: 1, from: [-40, 10], to: [40, 10] }]);
  readonly polygon: [number, number][][] = [
    [
      [-60, -40],
      [-40, -40],
      [-40, -10],
      [-60, -10],
      [-60, -40],
    ],
  ];
  /** A cluster of ten points, and one on its own. */
  readonly points: GeoJSON.FeatureCollection<GeoJSON.Point> = {
    type: 'FeatureCollection',
    features: [...Array.from({ length: 10 }, (_, i) => point(20 + i * 1e-4, -20)), point(-20, -20)],
  };

  /** Set in `main.ts`, where the labels are provided. */
  labels!: WritableSignal<Partial<MapLabels>>;

  private readonly events: string[] = [];
  private readonly mapComponent = viewChild(MapComponent);

  get map(): MapLibreMap {
    const map = this.mapComponent()?.mapInstance();
    if (!map) throw new Error('There is no map');
    return map;
  }

  isLoaded(): boolean {
    return this.mapComponent()?.isLoaded() ?? false;
  }

  count(event: string): number {
    return this.events.filter((name) => name === event).length;
  }

  protected record(event: string): void {
    this.events.push(event);
  }
}
