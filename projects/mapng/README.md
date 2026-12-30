# map4ng

[![npm](https://img.shields.io/npm/v/map4ng)](https://www.npmjs.com/package/map4ng)
[![Licencia MIT](https://img.shields.io/npm/l/map4ng)](https://github.com/DJAYI/map4ng/blob/main/LICENSE)

Componentes de mapa para Angular, sobre [MapLibre GL](https://maplibre.org) y Tailwind CSS 4. Inspirado en [mapcn](https://mapcn.dev).

```html
<map-gl [center]="[-3.7, 40.42]" [zoom]="12">
  <map-marker [longitude]="-3.7143" [latitude]="40.418" ariaLabel="Palacio Real">
    <marker-popup>Residencia oficial del rey de España.</marker-popup>
  </map-marker>
  <map-controls />
</map-gl>
```

![Mapa de Madrid con marcadores, un popup abierto y los controles](https://raw.githubusercontent.com/DJAYI/map4ng/main/docs/images/markers.png)

- **Sin configuración**: funciona sin API key, con los mapas de Carto.
- **Declarativo**: marcadores, popups, rutas, arcos, clusters y polígonos como componentes, que reaccionan a sus inputs.
- **Tema claro y oscuro**: cambian a la vez el mapa y los controles.
- **Accesible**: se maneja con el teclado y sus textos se pueden traducir.
- **Sin límites**: acceso directo a la instancia de MapLibre cuando lo necesites.

## Contenido

- [Instalación](#instalación)
- [Primer mapa](#primer-mapa)
- [Ejemplos](#ejemplos)
- [Referencia](#referencia)
- [Temas y estilos](#temas-y-estilos)
- [Usar MapLibre directamente](#usar-maplibre-directamente)
- [Accesibilidad e idiomas](#accesibilidad-e-idiomas)
- [Problemas frecuentes](#problemas-frecuentes)
- [Desarrollo](#desarrollo)

¿Vienes de la versión 1? Consulta los [cambios de la 2.0](https://github.com/DJAYI/map4ng/blob/main/CHANGELOG.md).

## Instalación

Necesitas Angular 19 o superior (se prueba con Angular 21) y [Tailwind CSS 4](https://tailwindcss.com/docs/installation/framework-guides/angular) ya configurado en el proyecto.

```bash
ng add map4ng
```

El comando instala las dependencias y añade los estilos a tu hoja de estilos principal. Si el workspace tiene varias aplicaciones, elige una con `--project`.

<details>
<summary>Instalación manual</summary>

```bash
npm install map4ng maplibre-gl @lucide/angular tailwindcss-animate
```

Añade estas líneas a `src/styles.css`. La ruta de `@source` es relativa a ese archivo:

```css
@import 'tailwindcss';
@plugin 'tailwindcss-animate';
@import 'map4ng/styles/lib.css';
@source '../node_modules/map4ng';
```

</details>

## Primer mapa

```typescript
import { Component } from '@angular/core';
import { MapComponent, MapControlsComponent } from 'map4ng';

@Component({
  selector: 'app-root',
  imports: [MapComponent, MapControlsComponent],
  template: `
    <div class="h-screen">
      <map-gl [center]="[-3.7, 40.42]" [zoom]="5">
        <map-controls />
      </map-gl>
    </div>
  `,
})
export class AppComponent {}
```

Dos cosas que conviene saber desde el principio:

- **El mapa ocupa el alto de su contenedor.** Si el contenedor no tiene alto, el mapa no se ve.
- **Las coordenadas van en el orden `[longitud, latitud]`**, al revés que en Google Maps.

Todos los componentes que siguen se colocan dentro de `<map-gl>`.

## Ejemplos

### Marcadores con popup y tooltip

```typescript
import { Component } from '@angular/core';
import {
  MapComponent,
  MapMarkerComponent,
  MarkerContentComponent,
  MarkerPopupComponent,
  MarkerTooltipComponent,
} from 'map4ng';

@Component({
  selector: 'app-properties-map',
  imports: [
    MapComponent,
    MapMarkerComponent,
    MarkerContentComponent,
    MarkerPopupComponent,
    MarkerTooltipComponent,
  ],
  template: `
    <div class="h-[500px]">
      <map-gl [center]="[-118.24, 34.05]" [zoom]="12">
        @for (property of properties; track property.id) {
          <map-marker
            [longitude]="property.lng"
            [latitude]="property.lat"
            [ariaLabel]="property.name + ', ' + property.price"
          >
            <marker-content>
              <div class="rounded-full border border-border bg-background px-2 py-1 text-xs font-bold">
                {{ property.price }}
              </div>
            </marker-content>
            <marker-tooltip>{{ property.name }}</marker-tooltip>
            <marker-popup [closeButton]="true">
              <p class="pr-6 font-bold">{{ property.name }}</p>
              <p class="text-xs text-muted-foreground">{{ property.price }}</p>
            </marker-popup>
          </map-marker>
        }
      </map-gl>
    </div>
  `,
})
export class PropertiesMapComponent {
  properties = [
    { id: 1, name: 'Casa en el centro', price: '1,2 M$', lng: -118.2437, lat: 34.0522 },
    { id: 2, name: 'Apartamento', price: '850 k$', lng: -118.2537, lat: 34.0622 },
  ];
}
```

Sin `<marker-content>`, el marcador es un punto de color que se ajusta con `color` y `scale`.

### Arcos entre ciudades

![Mapamundi oscuro con arcos entre ciudades; los del Pacífico salen por un borde y entran por el otro](https://raw.githubusercontent.com/DJAYI/map4ng/main/docs/images/arcs.png)

```typescript
import { Component, signal } from '@angular/core';
import { MapArcComponent, MapArcDatum, MapComponent } from 'map4ng';

interface Lane extends MapArcDatum {
  name: string;
  mode: 'air' | 'sea';
}

@Component({
  selector: 'app-lanes-map',
  imports: [MapArcComponent, MapComponent],
  template: `
    <p>{{ hovered()?.name ?? 'Pasa el ratón por un arco' }}</p>
    <div class="h-[500px]">
      <map-gl [center]="[0, 25]" [zoom]="1">
        <map-arc
          [data]="lanes"
          [paint]="{
            'line-color': ['match', ['get', 'mode'], 'air', '#8b5cf6', '#10b981'],
            'line-width': 2,
          }"
          [hoverPaint]="{ 'line-width': 5 }"
          (onHover)="hovered.set($event?.arc ?? null)"
        />
      </map-gl>
    </div>
  `,
})
export class LanesMapComponent {
  hovered = signal<Lane | null>(null);
  lanes: Lane[] = [
    { id: 1, name: 'Shanghái – Los Ángeles', from: [121.5, 31.2], to: [-118.2, 34], mode: 'sea' },
    { id: 2, name: 'Madrid – Bogotá', from: [-3.7, 40.4], to: [-74.1, 4.7], mode: 'air' },
  ];
}
```

`paint` y `hoverPaint` aceptan [expresiones de MapLibre](https://maplibre.org/maplibre-style-spec/expressions/), que pueden leer cualquier propiedad de los datos.

### Ruta y zona de reparto

```typescript
import { Component } from '@angular/core';
import { MapComponent, MapPolygonComponent, MapRouteComponent } from 'map4ng';

@Component({
  selector: 'app-delivery-map',
  imports: [MapComponent, MapPolygonComponent, MapRouteComponent],
  template: `
    <div class="h-[500px]">
      <map-gl [center]="[-74, 40.715]" [zoom]="13">
        <map-polygon [coordinates]="[area]" fillColor="#22c55e" strokeColor="#16a34a" />
        <map-route [coordinates]="path" [width]="5" [dashArray]="[2, 1]" />
      </map-gl>
    </div>
  `,
})
export class DeliveryMapComponent {
  path: [number, number][] = [
    [-74.015, 40.705],
    [-74.005, 40.715],
    [-73.985, 40.725],
  ];
  // El último punto repite el primero, para cerrar el polígono.
  area: [number, number][] = [
    [-74.02, 40.7],
    [-73.98, 40.7],
    [-73.98, 40.73],
    [-74.02, 40.73],
    [-74.02, 40.7],
  ];
}
```

### Miles de puntos agrupados

```typescript
import { Component } from '@angular/core';
import { MapClusterLayerComponent, MapClusterPointEvent, MapComponent } from 'map4ng';

@Component({
  selector: 'app-earthquakes-map',
  imports: [MapClusterLayerComponent, MapComponent],
  template: `
    <div class="h-[500px]">
      <map-gl [center]="[-100, 40]" [zoom]="3">
        <map-cluster-layer [data]="url" (onPointClick)="showPoint($event)" />
      </map-gl>
    </div>
  `,
})
export class EarthquakesMapComponent {
  url = 'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

  showPoint({ feature, coordinates }: MapClusterPointEvent): void {
    console.log(feature.properties, coordinates);
  }
}
```

Al pulsar un cluster, el mapa se acerca hasta separarlo. Si escuchas `(onClusterClick)`, ese zoom automático se desactiva.

### Ubicación del usuario

```typescript
import { Component, signal } from '@angular/core';
import { MapComponent, MapControlsComponent, MapLocateError } from 'map4ng';

@Component({
  selector: 'app-location-map',
  imports: [MapComponent, MapControlsComponent],
  template: `
    <p role="status">{{ message() }}</p>
    <div class="h-[500px]">
      <map-gl>
        <map-controls [showLocate]="true" (onLocateError)="showError($event)" />
      </map-gl>
    </div>
  `,
})
export class LocationMapComponent {
  message = signal('');

  showError({ code }: MapLocateError): void {
    this.message.set(
      code === 'permission-denied'
        ? 'No has dado permiso para usar tu ubicación.'
        : 'No se ha podido obtener tu ubicación.',
    );
  }
}
```

La librería no muestra ningún mensaje si falla la geolocalización: hazlo tú con `onLocateError`.

### Seguir y mover el mapa

`center`, `zoom`, `bearing` y `pitch` admiten doble binding: cambian cuando el usuario mueve el mapa, y el mapa se mueve cuando los cambias tú.

```typescript
import { Component, signal } from '@angular/core';
import type { LngLatLike } from 'maplibre-gl';
import { MapComponent } from 'map4ng';

@Component({
  selector: 'app-viewport-map',
  imports: [MapComponent],
  template: `
    <button type="button" (click)="zoom.set(3)">Alejar</button>
    <p>Zoom: {{ zoom().toFixed(1) }}</p>
    <div class="h-[500px]">
      <map-gl [(center)]="center" [(zoom)]="zoom" [projection]="{ type: 'globe' }" />
    </div>
  `,
})
export class ViewportMapComponent {
  center = signal<LngLatLike>([-74, 40.71]);
  zoom = signal(8);
}
```

## Referencia

| Selector                                    | Clase                      | Para qué sirve                              |
| ------------------------------------------- | -------------------------- | ------------------------------------------- |
| [`<map-gl>`](#map-gl)                       | `MapComponent`             | El mapa; contiene todo lo demás             |
| [`<map-controls>`](#map-controls)           | `MapControlsComponent`     | Zoom, brújula, ubicación, pantalla completa |
| [`<map-marker>`](#map-marker)               | `MapMarkerComponent`       | Marcador en unas coordenadas                |
| [`<marker-content>`](#dentro-de-map-marker) | `MarkerContentComponent`   | Aspecto propio para el marcador             |
| [`<marker-label>`](#dentro-de-map-marker)   | `MarkerLabelComponent`     | Texto encima o debajo del marcador          |
| [`<marker-tooltip>`](#dentro-de-map-marker) | `MarkerTooltipComponent`   | Texto al pasar el ratón o enfocar           |
| [`<marker-popup>`](#dentro-de-map-marker)   | `MarkerPopupComponent`     | Popup al pulsar el marcador                 |
| [`<map-popup>`](#map-popup)                 | `MapPopupComponent`        | Popup sin marcador                          |
| [`<map-route>`](#map-route)                 | `MapRouteComponent`        | Línea entre coordenadas                     |
| [`<map-arc>`](#map-arc)                     | `MapArcComponent`          | Curvas entre pares de puntos                |
| [`<map-cluster-layer>`](#map-cluster-layer) | `MapClusterLayerComponent` | Puntos agrupados                            |
| [`<map-polygon>`](#map-polygon)             | `MapPolygonComponent`      | Áreas con relleno y borde                   |

En las tablas, `*` marca los inputs obligatorios. Los componentes que generan HTML aceptan además `className`, con clases CSS adicionales.

### map-gl

| Input               | Tipo                      | Por defecto | Descripción                                                                              |
| ------------------- | ------------------------- | ----------- | ---------------------------------------------------------------------------------------- |
| `center`            | `LngLatLike`              | `[0, 0]`    | Centro. Admite `[( )]`                                                                   |
| `zoom`              | `number`                  | `0`         | Nivel de zoom. Admite `[( )]`                                                            |
| `bearing`           | `number`                  | `0`         | Rotación en grados. Admite `[( )]`                                                       |
| `pitch`             | `number`                  | `0`         | Inclinación en grados. Admite `[( )]`                                                    |
| `theme`             | `'light' \| 'dark'`       | automático  | Fuerza el estilo claro u oscuro del mapa                                                 |
| `styles`            | `{ light?, dark? }`       | Carto       | Estilo de cada tema: una URL o un `StyleSpecification`                                   |
| `projection`        | `ProjectionSpecification` | —           | Por ejemplo, `{ type: 'globe' }`                                                         |
| `loading`           | `boolean`                 | `false`     | Muestra el indicador de carga                                                            |
| `interactive`       | `boolean`                 | `true`      | `false` desactiva todas las interacciones de esta tabla                                  |
| `scrollZoom`        | `boolean \| opciones`     | `true`      | Zoom con la rueda                                                                        |
| `dragPan`           | `boolean \| opciones`     | `true`      | Arrastrar para mover                                                                     |
| `dragRotate`        | `boolean`                 | `true`      | Arrastrar con el botón derecho para rotar                                                |
| `touchZoomRotate`   | `boolean \| opciones`     | `true`      | Zoom y rotación táctiles                                                                 |
| `doubleClickZoom`   | `boolean`                 | `true`      | Zoom con doble click                                                                     |
| `keyboard`          | `boolean`                 | `true`      | Mover el mapa con el teclado                                                             |
| `boxZoom`           | `boolean`                 | `true`      | Zoom a un rectángulo con `Shift`                                                         |
| `renderWorldCopies` | `boolean`                 | `false`     | Repite el mundo a los lados                                                              |
| `mapOptions`        | `MapExtraOptions`         | `{}`        | Otras [opciones de MapLibre][map-options], como `minZoom`. Solo se leen al crear el mapa |

| Output             | Tipo          | Cuándo emite                                               |
| ------------------ | ------------- | ---------------------------------------------------------- |
| `onViewportChange` | `MapViewport` | En cada movimiento, con `{ center, zoom, bearing, pitch }` |

[map-options]: https://maplibre.org/maplibre-gl-js/docs/API/type-aliases/MapOptions/

### map-controls

| Input            | Tipo                                                           | Por defecto      | Descripción                            |
| ---------------- | -------------------------------------------------------------- | ---------------- | -------------------------------------- |
| `position`       | `'top-left' \| 'top-right' \| 'bottom-left' \| 'bottom-right'` | `'bottom-right'` | Esquina del mapa                       |
| `showZoom`       | `boolean`                                                      | `true`           | Botones de zoom                        |
| `showCompass`    | `boolean`                                                      | `false`          | Brújula; al pulsarla, orienta al norte |
| `showLocate`     | `boolean`                                                      | `false`          | Ir a la ubicación del usuario          |
| `showFullscreen` | `boolean`                                                      | `false`          | Pantalla completa                      |

| Output          | Tipo                      | Cuándo emite                                                                                                |
| --------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `onLocate`      | `{ longitude, latitude }` | Se ha encontrado al usuario                                                                                 |
| `onLocateError` | `MapLocateError`          | No se ha encontrado. `code`: `'unsupported'`, `'permission-denied'`, `'position-unavailable'` o `'timeout'` |

### map-marker

| Input               | Tipo                            | Por defecto                           | Descripción                                                    |
| ------------------- | ------------------------------- | ------------------------------------- | -------------------------------------------------------------- |
| `longitude` \*      | `number`                        |                                       |                                                                |
| `latitude` \*       | `number`                        |                                       |                                                                |
| `ariaLabel`         | `string`                        | [ver abajo](#accesibilidad-e-idiomas) | Nombre para lectores de pantalla                               |
| `color`             | `string`                        | `'#3b82f6'`                           | Color del punto por defecto                                    |
| `scale`             | `number`                        | `1`                                   | Tamaño del punto por defecto                                   |
| `draggable`         | `boolean`                       | `false`                               | Permite arrastrarlo                                            |
| `anchor`            | `PositionAnchor`                | `'center'`                            | Parte que coincide con las coordenadas. Solo se lee al crearlo |
| `offset`            | `PointLike`                     | —                                     | Desplazamiento en píxeles                                      |
| `rotation`          | `number`                        | `0`                                   | Rotación en grados                                             |
| `rotationAlignment` | `'map' \| 'viewport' \| 'auto'` | `'auto'`                              | Con qué se alinea la rotación                                  |
| `pitchAlignment`    | `'map' \| 'viewport' \| 'auto'` | `'auto'`                              | Con qué se alinea la inclinación                               |
| `options`           | `MarkerOptions`                 | `{}`                                  | Otras opciones de MapLibre. Solo se leen al crearlo            |

| Output                               | Tipo           | Cuándo emite                              |
| ------------------------------------ | -------------- | ----------------------------------------- |
| `onClick`                            | `MouseEvent`   | Click, o `Enter` y espacio con el teclado |
| `onMouseEnter`, `onMouseLeave`       | `MouseEvent`   | El ratón entra o sale                     |
| `onDragStart`, `onDrag`, `onDragEnd` | `{ lng, lat }` | Mientras se arrastra                      |

#### Dentro de map-marker

| Componente         | Inputs                                              | Outputs   |
| ------------------ | --------------------------------------------------- | --------- |
| `<marker-content>` | —                                                   | —         |
| `<marker-label>`   | `position`: `'top'` (por defecto) o `'bottom'`      | —         |
| `<marker-tooltip>` | `options`: `PopupOptions`                           | —         |
| `<marker-popup>`   | `closeButton`: `boolean`; `options`: `PopupOptions` | `onClose` |

### map-popup

| Input          | Tipo           | Por defecto | Descripción                                                |
| -------------- | -------------- | ----------- | ---------------------------------------------------------- |
| `longitude` \* | `number`       |             |                                                            |
| `latitude` \*  | `number`       |             |                                                            |
| `closeButton`  | `boolean`      | `false`     | Muestra un botón para cerrarlo                             |
| `options`      | `PopupOptions` | `{}`        | [Opciones de MapLibre][popup-options], como `closeOnClick` |

`onClose` emite cuando se cierra, pero no cuando se destruye el componente. Para mostrar y ocultar el popup, usa `@if`:

```html
@if (selected(); as place) {
  <map-popup [longitude]="place.lng" [latitude]="place.lat" (onClose)="selected.set(null)">
    {{ place.name }}
  </map-popup>
}
```

[popup-options]: https://maplibre.org/maplibre-gl-js/docs/API/type-aliases/PopupOptions/

### map-route

| Input            | Tipo                 | Por defecto | Descripción                         |
| ---------------- | -------------------- | ----------- | ----------------------------------- |
| `coordinates` \* | `[number, number][]` |             | Puntos de la línea                  |
| `color`          | `string`             | `'#3b82f6'` |                                     |
| `width`          | `number`             | `3`         | Grosor en píxeles                   |
| `opacity`        | `number`             | `0.8`       |                                     |
| `dashArray`      | `number[]`           | —           | Guiones: `[largo, espacio]`         |
| `interactive`    | `boolean`            | `true`      | Emite eventos                       |
| `id`             | `string`             | automático  | La capa se llama `route-layer-{id}` |

Outputs: `onClick`, `onMouseEnter` y `onMouseLeave`, sin datos.

### map-arc

| Input         | Tipo            | Por defecto       | Descripción                                      |
| ------------- | --------------- | ----------------- | ------------------------------------------------ |
| `data` \*     | `MapArcDatum[]` |                   | `{ id, from, to }` y las propiedades que quieras |
| `curvature`   | `number`        | `0.2`             | `0` es una recta                                 |
| `samples`     | `number`        | `64`              | Segmentos de la curva                            |
| `paint`       | `MapArcPaint`   | azul, 2 px        | Estilo de la línea                               |
| `hoverPaint`  | `MapArcPaint`   | —                 | Estilo del arco que está bajo el ratón           |
| `layout`      | `MapArcLayout`  | extremos redondos |                                                  |
| `interactive` | `boolean`       | `true`            | Emite eventos                                    |
| `beforeId`    | `string`        | —                 | Capa del mapa debajo de la cual se dibuja        |
| `id`          | `string`        | automático        | La capa se llama `arc-layer-{id}`                |

| Output    | Tipo                  | Cuándo emite                                      |
| --------- | --------------------- | ------------------------------------------------- |
| `onClick` | `MapArcEvent`         | Con `{ arc, longitude, latitude, originalEvent }` |
| `onHover` | `MapArcEvent \| null` | Al entrar en un arco; `null` al salir             |

Cada arco toma el camino más corto, aunque tenga que cruzar el antimeridiano.

### map-cluster-layer

| Input               | Tipo                          | Por defecto                         | Descripción                                           |
| ------------------- | ----------------------------- | ----------------------------------- | ----------------------------------------------------- |
| `data` \*           | `FeatureCollection \| string` |                                     | Puntos GeoJSON, o su URL                              |
| `clusterRadius`     | `number`                      | `50`                                | Distancia en píxeles para agrupar                     |
| `clusterMaxZoom`    | `number`                      | `14`                                | Zoom a partir del cual ya no se agrupa                |
| `clusterThresholds` | `[number, number]`            | `[100, 750]`                        | Puntos a partir de los que cambia el color            |
| `clusterColors`     | `[string, string, string]`    | `['#51bbd6', '#f1f075', '#f28cb1']` | Clusters pequeños, medianos y grandes                 |
| `pointColor`        | `string`                      | `'#3b82f6'`                         | Puntos sueltos                                        |
| `textFont`          | `string[]`                    | `['Open Sans Regular']`             | Fuente del número. Debe existir en el estilo del mapa |

| Output           | Tipo                                     | Cuándo emite                                      |
| ---------------- | ---------------------------------------- | ------------------------------------------------- |
| `onPointClick`   | `{ feature, coordinates }`               | Click en un punto suelto                          |
| `onClusterClick` | `{ clusterId, coordinates, pointCount }` | Click en un cluster. Desactiva el zoom automático |

### map-polygon

| Input            | Tipo                   | Por defecto | Descripción                                            |
| ---------------- | ---------------------- | ----------- | ------------------------------------------------------ |
| `coordinates` \* | `[number, number][][]` |             | El primer anillo es el contorno; los demás, sus huecos |
| `fillColor`      | `string`               | `'#3b82f6'` |                                                        |
| `fillOpacity`    | `number`               | `0.2`       |                                                        |
| `strokeColor`    | `string`               | `'#3b82f6'` |                                                        |
| `strokeWidth`    | `number`               | `2`         | Grosor en píxeles                                      |
| `strokeOpacity`  | `number`               | `0.8`       |                                                        |
| `dashArray`      | `number[]`             | —           | Guiones: `[largo, espacio]`                            |
| `interactive`    | `boolean`              | `true`      | Emite eventos                                          |
| `beforeId`       | `string`               | —           | Capa del mapa debajo de la cual se dibuja              |
| `id`             | `string`               | automático  | La capa de relleno se llama `polygon-fill-{id}`        |

Outputs: `onClick`, `onMouseEnter` y `onMouseLeave`, con el `MapMouseEvent` de MapLibre.

### Servicios y funciones

| Nombre                       | Para qué sirve                                                               |
| ---------------------------- | ---------------------------------------------------------------------------- |
| `MapThemeService`            | Tema actual (`theme()`) y cambios de tema (`setTheme()`, `toggleTheme()`)    |
| `injectMap()`                | Mapa y estado de carga, para componentes dentro de `<map-gl>`                |
| `provideMapLabels()`         | Traduce los textos para lectores de pantalla                                 |
| `MAP_CONFIG`                 | Token con los estilos de mapa por defecto de la aplicación                   |
| `MAP_INSTANCE`, `MAP_LOADED` | Los tokens que devuelve `injectMap()`                                        |
| `MARKER_INSTANCE`            | Token con el `Marker` de MapLibre, para componentes dentro de `<map-marker>` |

## Temas y estilos

### Tema claro y oscuro

La librería sigue la clase `light` o `dark` de `<html>` y, si no hay ninguna, la preferencia del sistema. Puedes cambiar la clase tú, o usar el servicio:

```typescript
import { Component, inject } from '@angular/core';
import { MapThemeService } from 'map4ng';

@Component({
  selector: 'app-theme-button',
  template: `<button type="button" (click)="themes.toggleTheme()">{{ themes.theme() }}</button>`,
})
export class ThemeButtonComponent {
  themes = inject(MapThemeService);
}
```

Los colores de los controles y popups dependen solo de la clase `dark`. Si el usuario prefiere el tema oscuro pero `<html>` no tiene ninguna clase, el mapa se ve oscuro y los controles claros; llama a `setTheme()` al arrancar para que coincidan.

La elección no se guarda entre visitas: si lo necesitas, guárdala tú.

### Otros mapas

Para toda la aplicación, con `MAP_CONFIG`:

```typescript
import { ApplicationConfig } from '@angular/core';
import { MAP_CONFIG } from 'map4ng';

export const appConfig: ApplicationConfig = {
  providers: [
    {
      provide: MAP_CONFIG,
      useValue: {
        lightStyle: 'https://tiles.openfreemap.org/styles/bright',
        darkStyle: 'https://tiles.openfreemap.org/styles/dark',
      },
    },
  ],
};
```

Para un solo mapa, con `[styles]="{ light: '…', dark: '…' }"`. Sirve cualquier [estilo de MapLibre](https://maplibre.org/maplibre-style-spec/).

Si usas `<map-cluster-layer>`, comprueba que el estilo tenga su fuente. Con OpenFreeMap: `[textFont]="['Noto Sans Regular']"`.

> Revisa las condiciones de uso de cada proveedor, también las de Carto, antes de publicar tu aplicación.

### Colores

Cambia las variables en tu hoja de estilos:

```css
@layer base {
  :root {
    --color-background: #fafafa;
    --color-border: #d4d4d8;
  }
  .dark {
    --color-background: #0a0a0a;
    --color-border: #27272a;
  }
}
```

| Variables                                       | Dónde se usan                     |
| ----------------------------------------------- | --------------------------------- |
| `--color-background`, `--color-foreground`      | Controles; el tooltip, invertidas |
| `--color-popover`, `--color-popover-foreground` | Popups                            |
| `--color-border`                                | Bordes de controles y popups      |
| `--color-accent`, `--color-muted`               | Botones al pasar el ratón         |
| `--color-ring`                                  | Foco del teclado                  |

También puedes usarlas en tus plantillas como clases de Tailwind: `bg-background`, `text-muted-foreground`, `border-border`…

## Usar MapLibre directamente

`injectMap()` da acceso al mapa desde cualquier componente que esté dentro de `<map-gl>`. Devuelve dos signals: `map`, que es `null` hasta que se crea el mapa, e `isLoaded`, que es `false` mientras carga un estilo.

Por ejemplo, un mapa de calor:

```typescript
import { Component, effect } from '@angular/core';
import { injectMap } from 'map4ng';

@Component({
  selector: 'app-heatmap',
  template: ``,
})
export class HeatmapComponent {
  private readonly mapRef = injectMap();

  constructor() {
    effect((onCleanup) => {
      const map = this.mapRef.map();
      if (!map || !this.mapRef.isLoaded()) return;

      map.addSource('earthquakes', {
        type: 'geojson',
        data: 'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson',
      });
      map.addLayer({ id: 'heatmap', type: 'heatmap', source: 'earthquakes' });

      onCleanup(() => {
        // Si se ha destruido el mapa, no queda nada que quitar.
        if (this.mapRef.map() !== map) return;
        if (map.getLayer('heatmap')) map.removeLayer('heatmap');
        if (map.getSource('earthquakes')) map.removeSource('earthquakes');
      });
    });
  }
}
```

```html
<map-gl [center]="[-100, 40]" [zoom]="3">
  <app-heatmap />
</map-gl>
```

Al cambiar de tema, MapLibre elimina las capas añadidas a mano. Este `effect` las vuelve a crear, porque `isLoaded` pasa a `false` y de nuevo a `true`.

### Renderizado en el servidor (SSR)

El mapa solo se crea en el navegador, así que no hace falta configurar nada. En el servidor se genera el contenedor con el indicador de carga.

## Accesibilidad e idiomas

Los marcadores con `(onClick)`, popup o tooltip se alcanzan con el tabulador, y se activan con `Enter` o espacio.

Los lectores de pantalla no leen el contenido de un marcador, sino su nombre. Se toma, por este orden, de:

1. `ariaLabel`. Úsalo siempre que haya varios marcadores; si `<marker-content>` muestra texto, inclúyelo.
2. El texto de su `<marker-label>`.
3. Un nombre genérico: «Map marker».

Los textos para lectores de pantalla están en inglés. Para traducirlos:

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideMapLabels } from 'map4ng';

export const appConfig: ApplicationConfig = {
  providers: [
    provideMapLabels({
      map: 'Mapa',
      loadingMap: 'Cargando mapa',
      marker: 'Marcador',
      closePopup: 'Cerrar',
      zoomIn: 'Acercar',
      zoomOut: 'Alejar',
      resetBearing: 'Orientar al norte',
      locate: 'Buscar mi ubicación',
      fullscreen: 'Pantalla completa',
    }),
  ],
};
```

Si la aplicación cambia de idioma sin recargar, pasa un signal, o una función que lo devuelva y que puede usar `inject()`. Los textos propios de MapLibre, como el del botón de atribución, se traducen con `[mapOptions]="{ locale: { … } }"`.

## Problemas frecuentes

**No se ve el mapa.** Casi siempre es porque el contenedor no tiene alto. Dale uno, por ejemplo con `class="h-[500px]"`.

**Los controles o popups se ven sin estilos.** Falta `@import 'map4ng/styles/lib.css'` en tu hoja de estilos principal.

**Un marcador no aparece, o está en otro continente.** Comprueba que no hayas intercambiado la longitud y la latitud.

**Los clusters no muestran el número.** El estilo del mapa no tiene la fuente «Open Sans Regular». Indica otra con [`textFont`](#map-cluster-layer).

**El botón de ubicación no funciona en producción.** Los navegadores solo dan la ubicación en páginas con HTTPS, o en `localhost`.

**La compilación de producción falla con «bundle initial exceeded maximum budget».** MapLibre pesa cerca de 1 MB, que es el límite de un proyecto nuevo de Angular. Carga el mapa aparte, con una [ruta diferida](https://angular.dev/guide/routing/define-routes#lazily-loaded-components-and-routes) o con `@defer`, y la página inicial también cargará antes:

```html
@defer {
  <app-properties-map />
} @placeholder {
  <div class="h-[500px]"></div>
}
```

**Al compilar aparece «CommonJS or AMD dependencies can cause optimization bailouts».** Es por `maplibre-gl` y no afecta al funcionamiento. Para ocultarlo, añade `"allowedCommonJsDependencies": ["maplibre-gl"]` a las opciones de `build` en `angular.json`.

## Desarrollo

Necesitas Node 22.12 o superior y [pnpm](https://pnpm.io/installation).

```bash
pnpm install
pnpm start         # Demo en http://localhost:4200
pnpm test          # Tests unitarios
pnpm run build     # Paquete para publicar, en dist
```

Los tests de navegador usan MapLibre de verdad y comprueban la accesibilidad con AXE:

```bash
pnpm exec playwright install --with-deps chromium   # Solo la primera vez
pnpm run e2e
```

## Licencia

[MIT](https://github.com/DJAYI/map4ng/blob/main/LICENSE)
