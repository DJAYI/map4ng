import { ALL_LAYERS, expect, test } from './harness';

test('are drawn on first load', async ({ harness }) => {
  expect(await harness.layers()).toEqual(ALL_LAYERS);
});

test('survive a theme change, and each click is one event', async ({ harness }) => {
  await harness.setTheme('dark');
  expect(await harness.layers()).toEqual(ALL_LAYERS);

  await harness.clickMap(-50, -25);
  await harness.settle();
  expect(await harness.count('polygon')).toBe(1);
});

test('survive a style set directly on the map', async ({ harness, page }) => {
  await page.evaluate(() =>
    window.harness.map.setStyle({ version: 8, sources: {}, layers: [] }, { diff: false }),
  );
  await expect.poll(() => harness.layers()).toEqual(ALL_LAYERS);
});

test('survive fast theme changes', async ({ harness, page }) => {
  for (let i = 0; i < 7; i++) {
    await page.evaluate((dark) => window.harness.theme.set(dark ? 'dark' : 'light'), i % 2 === 0);
    await page.waitForTimeout(15);
  }
  await harness.setTheme('dark');
  expect(await harness.layers()).toEqual(ALL_LAYERS);
});

test('can be toggled many times', async ({ harness, page }) => {
  for (let i = 0; i < 6; i++) {
    await page.evaluate((show) => window.harness.showLayers.set(show), i % 2 === 1);
    await page.waitForTimeout(30);
  }
  await expect.poll(() => harness.layers()).toEqual(ALL_LAYERS);
  expect(harness.errors).toEqual([]);
});

test('release their listeners when they are destroyed', async ({ page }) => {
  const countListeners = () =>
    page.evaluate(() => {
      const { _delegatedListeners } = window.harness.map as unknown as {
        _delegatedListeners?: Record<string, unknown[]>;
      };
      return Object.values(_delegatedListeners ?? {}).flat().length;
    });
  expect(await countListeners()).toBeGreaterThan(0);
  await page.evaluate(() => window.harness.showLayers.set(false));
  await expect.poll(countListeners).toBe(0);
});

test('clusters and points emit clicks', async ({ harness }) => {
  await harness.clickMap(-20, -20);
  await harness.expectCount('point', 1);
  await harness.clickMap(20, -20);
  await harness.expectCount('cluster', 1);
});

test('the dash of a route can be removed', async ({ page }) => {
  await page.evaluate(() => window.harness.dashArray.set(undefined));
  await expect
    .poll(() =>
      page.evaluate(
        () => window.harness.map.getPaintProperty('route-layer-r', 'line-dasharray') ?? null,
      ),
    )
    .toBeNull();
});

test('the coordinates of a route can change', async ({ page }) => {
  await page.evaluate(() =>
    window.harness.route.set([
      [0, 0],
      [5, 5],
      [9, 9],
    ]),
  );
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const source = window.harness.map.getSource('route-source-r') as unknown as {
          getData(): Promise<GeoJSON.FeatureCollection<GeoJSON.LineString>>;
        };
        return (await source.getData()).features[0].geometry.coordinates.length;
      }),
    )
    .toBe(3);
});

test('arcs cross the antimeridian on both sides of the map', async ({ harness, page }) => {
  await page.evaluate(() => {
    window.harness.center.set([0, 0]);
    window.harness.zoom.set(0);
    window.harness.arcs.set([{ id: 1, from: [140, 0], to: [-140, 0] }]);
  });
  // Whether there is an arc in the column of pixels of each longitude.
  const drawnAt = () =>
    page.evaluate(() => {
      const { map } = window.harness;
      return [160, -160, 0].map((longitude) => {
        const { x } = map.project([longitude, 0]);
        const column: [[number, number], [number, number]] = [
          [x - 2, 0],
          [x + 2, map.getContainer().clientHeight],
        ];
        return map.queryRenderedFeatures(column, { layers: ['arc-layer-a'] }).length > 0;
      });
    });
  await harness.waitForIdle();
  await expect.poll(drawnAt).toEqual([true, true, false]);
});
