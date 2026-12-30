# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Angular/TypeScript coding rules live in AGENTS.md:

@AGENTS.md

## What this is

`map4ng` is a published Angular component library wrapping MapLibre GL, styled with Tailwind CSS 4 (inspired by mapcn.dev). The workspace has three projects: the library (`mapng`), a demo app (`demo`) and the page used by the browser tests (`e2e`). Both apps import the library source, not the build. The names differ by context: the Angular project, source folder and tsconfig path alias are `mapng`; the npm package and output folder are `map4ng` (`dist/map4ng`).

## Commands

```bash
pnpm run build     # Release build: ng-packagr → schematics (tsc) → CSS (Tailwind CLI) → npm pack
pnpm exec ng build mapng  # Compile the library only (no CSS or schematics)
pnpm start         # Demo app at http://localhost:4200
pnpm run watch     # Development build in watch mode

pnpm exec ng test --watch=false                                             # All tests once
pnpm exec ng test --watch=false --include='**/map-route.component.spec.ts'  # One spec file
pnpm exec ng test --watch=false --filter='MapRouteComponent'                # By suite/test name (regex)

pnpm run e2e                                    # Browser tests (needs `pnpm exec playwright install chromium` once)
pnpm exec playwright test layers.spec -g 'antimeridian'  # One file / one test

pnpm exec prettier --write --print-width 100 --single-quote <file>  # There is no config file
```

- `pnpm run e2e` starts both apps by itself, but outside CI it reuses servers already running on ports 4200 and 4300. Those must be up to date with the source.
- No linter is configured.
- The package manager is pnpm. It only exposes declared dependencies, so add to `package.json` everything that is imported.
- `overrides` in `pnpm-workspace.yaml` force patched versions of packages that Angular 21's tools pin to vulnerable ones. `tar` 8 is not compatible with `pacote`, so `ng add` with a local file or a git URL fails inside this repository; everything else works. Remove the overrides when moving to Angular 22, which also raises the minimum Angular version of the library's users.
- Tests run on Vitest in jsdom through `@angular/build:unit-test`.

## Architecture

### Map context through DI signals

`MapComponent` (`<map-gl>`) provides two writable signals, `MAP_INSTANCE` (`Map | null`) and `MAP_LOADED` (`boolean`), defined in `tokens/map.tokens.ts`. All other components are projected inside `<map-gl>` and inject them; they never receive the map as an input. `MapMarkerComponent` does the same one level down with `MARKER_INSTANCE`, which its popup and tooltip children consume. `injectMap()` in `public-api.ts` is the consumer-facing shortcut.

Projected children are constructed before the map exists, so both signals start as `null`/`false`, and children must react to them.

### Component pattern

MapLibre objects are created in `afterNextRender` (which also keeps them out of SSR). After that, one `effect()` per concern pushes input changes to the MapLibre object, and `ngOnDestroy` removes it.

- **Layer components** (`map-route`, `map-arc`, `map-polygon`, `map-cluster-layer`) have empty templates and are built on `lib/utils/map-layer.utils.ts`. `useMapLayers()` owns adding, re-adding after a style change, and removal; `syncWithMap()` pushes input changes; `useLayerInteractions()` binds mouse events once per map. Do not call `map.addLayer` or `map.on(type, layerId)` outside these helpers.
- **Popups** (`map-popup`, `marker-popup`, `marker-tooltip`) extend the bases in `popup/popup-base.directive.ts`, which move the `#popupContent` element into a MapLibre popup.
- **DOM components** use `ViewEncapsulation.None`, because MapLibre moves their elements out of the component.
- `map-cluster-layer` and the `onClick` of `map-marker` use `outputFromObservable` over a `Subject`, because `output()` cannot tell whether it has listeners.

### Viewport and theme

- `center`, `zoom`, `bearing` and `pitch` on `<map-gl>` are two-way `model()`s. The map's `move` event writes the models, and an effect calls `jumpTo` when they change. The `isApplyingInputs` flag and the numeric tolerances prevent feedback loops; keep both.
- The theme is the `theme` input if set, otherwise `MapThemeService`, which follows the `light`/`dark` class on `<html>` and then the system preference. Default styles come from `MAP_CONFIG`.
- A theme change sets `MAP_LOADED` to `false` and calls `setStyle`, which drops sources and layers added at runtime. `MAP_LOADED` returns to `true` on `style.load`, or on an error that leaves the previous style in place.

- If the new style is identical to the current one MapLibre fires no event; the `transformStyle` callback in `syncStyle` covers that case.

### Accessible names

Every text for screen readers comes from `MAP_LABELS` (`tokens/map-labels.ts`), which applications translate with `provideMapLabels()`. Do not hardcode an `aria-label` in a template.

### Packaging

- `projects/mapng/styles/lib.css` holds the Tailwind theme tokens and imports the MapLibre CSS. the Tailwind CLI (`build:css`) compiles it to `dist/map4ng/styles/lib.css`, outside ng-packagr. Keep `source(none)` on the Tailwind import: without it Tailwind scans the whole repository and publishes unrelated classes.
- `projects/mapng/schematics/ng-add` is compiled separately. It is a `.cts` file because the package is an ES module: as `.js`, Node would not load it and `ng add` would silently do nothing. It adds the peer dependencies and edits the consumer's main stylesheet. Its dependency versions are hardcoded, so keep them in line with `peerDependencies` in `projects/mapng/package.json`.
- The published version is the one in `projects/mapng/package.json`, not the root `package.json`.
- To release: update that version and `CHANGELOG.md` (Spanish), run `pnpm run build` and publish the tarball: `npm publish dist/map4ng-<version>.tgz`. Never leave a tarball inside `dist/map4ng`: it would be published too.
- New public components must be exported from `projects/mapng/src/public-api.ts`.

## Tests

Helpers are in `projects/mapng/src/lib/test-utils.ts`. For layers use `FakeMap`, which tracks sources, layers and listeners, and add new layer components to the `cases` table in `map-layer.utils.spec.ts` to get the lifecycle tests. The older `mock*Instance` objects are shared singletons: call `vi.clearAllMocks()` in `beforeEach`, and add any new MapLibre method you use to them.

`maplibre-gl` is mocked for all specs in `src/test-setup.ts`. Do not mock it in a spec: they share modules, so the result would depend on their order.

The unit tests do not run MapLibre, so cover rendering, events and accessibility in `projects/e2e/tests`. Those tests drive `HarnessComponent` through `window.harness`, and its styles have no tiles or fonts, to avoid the network. The `harness` fixture opens the page for every test. CI (`.github/workflows/ci.yml`) runs both suites and the release build.

## Documentation

`README.md` (Spanish) is the full API reference. The root copy and `projects/mapng/README.md` (the one published to npm) are identical; update both when the public API changes. `LICENSE` also has a copy there, because ng-packagr only packs files inside the project. npm shows the published copy outside the repository, so its images (`docs/images`) and links need absolute URLs. Keep every `typescript` example complete, so that it compiles when pasted.
