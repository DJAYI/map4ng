# @mapcn/mapng

**Independent Angular implementation inspired by [mapcn.dev](https://www.mapcn.dev).**

Modern, High-Performance Map Components for Angular 19+, built on top of [MapLibre GL](https://maplibre.org/).

## ✨ Inspiration & Project Origin

This library is an independent project born from the need of a developer to have a high-quality map component suite for Angular, similar to what [mapcn.dev](https://www.mapcn.dev) offers for React.

While it is **not an official mapcn project**, it was meticulously designed to match the original implementation's premium aesthetics, UX, and declarative API surface, bringing that same polished experience to the Angular ecosystem.

Every component and animation has been built from the ground up to ensure seamless integration with modern Angular features like Signals.

---

## 🛠️ Requirements

- **Angular**: ^19.0.0 (Supports Signals and the latest rendering features).
- **MapLibre GL**: ^5.0.0.
- **Tailwind CSS**: ^4.0.0 (Required for core styling and animations).
- **tailwindcss-animate**: For fluid popup and tooltip transitions.

---

## 🚀 Installation

### 1. Install Package

```bash
npm install @mapcn/mapng maplibre-gl tailwindcss-animate
```

### 2. Configure Tailwind CSS 4

In your global `styles.css`:

```css
@import "tailwindcss";
@plugin "tailwindcss-animate";

/* Ensure Tailwind scans the library for utility classes */
@source "../../node_modules/@mapcn/mapng/fesm2022/mapcn-mapng.mjs";

/* Standard Shadcn-like overrides included in the library via ViewEncapsulation.None */
```

---

## 🧩 Component Composition

The library follows a **composition-first** approach. Components are designed to be nested, providing a clean and declarative way to build complex maps.

```html
<map-gl [center]="[-74.006, 40.7128]" [zoom]="12">
  <!-- Controls are placed relative to the map container -->
  <map-controls position="top-right"></map-controls>

  <!-- Markers can contain custom content, labels, or tooltips -->
  <map-marker [longitude]="-74.006" [latitude]="40.7128">
    <marker-content>
      <div class="h-4 w-4 bg-primary rounded-full border-2 border-white shadow-lg"></div>
    </marker-content>
    <marker-tooltip>New York City</marker-tooltip>
  </map-marker>

  <!-- Data layers are rendered as GeoJSON sources/layers internally -->
  <map-route [coordinates]="pathData" color="#3b82f6"></map-route>
</map-gl>
```

---

## 📖 API Reference

### `<map-gl>`

The primary container. Orchestrates the MapLibre instance and provides context to children.

| Input              | Type                      | Default     | Description                                              |
| ------------------ | ------------------------- | ----------- | -------------------------------------------------------- |
| `center`           | `LngLatLike`              | `[0,0]`     | Center coordinates of the map.                           |
| `zoom`             | `number`                  | `0`         | Initial zoom level.                                      |
| `theme`            | `'light' \| 'dark'`       | `auto`      | Force a specific theme or use system/document detection. |
| `projection`       | `ProjectionSpecification` | `undefined` | Map projection (e.g., `'globe'`).                        |
| `loading`          | `boolean`                 | `false`     | Manually toggle the visual loading overlay.              |
| `interactive`      | `boolean`                 | `true`      | Toggle all map interactions.                             |
| `scrollZoom`       | `boolean \| Options`      | `true`      | Enable/Disable scroll to zoom.                           |
| `dragPan`          | `boolean \| Options`      | `true`      | Enable/Disable dragging the map.                         |
| `onViewportChange` | `Output<MapViewport>`     | -           | Emitted when center, zoom, bearing, or pitch changes.    |

### `<map-marker>`

Creates a MapLibre marker. Supports deep composition for custom icons.

| Input       | Type             | Default      | Description                                          |
| ----------- | ---------------- | ------------ | ---------------------------------------------------- |
| `longitude` | `number`         | **Required** | Longitude position.                                  |
| `latitude`  | `number`         | **Required** | Latitude position.                                   |
| `draggable` | `boolean`        | `false`      | Enable/Disable marker dragging.                      |
| `rotation`  | `number`         | `0`          | Marker rotation in degrees.                          |
| `color`     | `string`         | `#3b82f6`    | Color of the default dot (if no `<marker-content>`). |
| `scale`     | `number`         | `1`          | Scale of the default dot.                            |
| `onDragEnd` | `Output<LngLat>` | -            | Emitted when dragging finishes.                      |

### `<map-controls>`

UI controls for map manipulation.

| Input            | Type      | Default          | Description                         |
| ---------------- | --------- | ---------------- | ----------------------------------- |
| `position`       | `Corner`  | `'bottom-right'` | Placement corner.                   |
| `showZoom`       | `boolean` | `true`           | Show +/- zoom buttons.              |
| `showCompass`    | `boolean` | `false`          | Show the 3D compass/rotation reset. |
| `showLocate`     | `boolean` | `false`          | Show user geolocalization button.   |
| `showFullscreen` | `boolean` | `false`          | Show toggle fullscreen button.      |

### `<map-route>` & `<map-arc>`

Layers for visualizing paths. `MapArc` generates curved lines between two points.

---

## 🤝 Contribution

We welcome contributions from the community!

1. **Fork the repo** and create your branch from `main`.
2. **Install dependencies**: `npm install`.
3. **Make your changes**: Ensure you follow the coding style (Signals-first, reactive logic).
4. **Run tests**: `npm run test` (All PRs must pass the existing test suite).
5. **Submit a PR**: Provide a clear description of the improvements or fixes.

### Local Development

To test the library while developing, use the watch mode:

```bash
npm run watch
```

---

Created with ❤️ by an independent developer, inspired by the excellence of mapcn.
