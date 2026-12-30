import { ALL_LAYERS, expect, test } from './harness';

test('interactive=false turns off the handlers', async ({ page }) => {
  await page.evaluate(() => window.harness.interactive.set(false));
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { dragPan, scrollZoom } = window.harness.map;
        return [dragPan.isEnabled(), scrollZoom.isEnabled()];
      }),
    )
    .toEqual([false, false]);
});

test('center accepts any LngLatLike', async ({ page }) => {
  await page.evaluate(() => window.harness.center.set({ lon: 12, lat: 5 }));
  await expect.poll(() => page.evaluate(() => window.harness.map.getCenter().lng)).toBeCloseTo(12);
});

test('the viewport inputs follow the map', async ({ page }) => {
  const viewport = await page.evaluate(() => {
    window.harness.map.jumpTo({ center: [7, 8], zoom: 2 });
    return [...(window.harness.center() as [number, number]), window.harness.zoom()];
  });
  expect(viewport.map(Math.round)).toEqual([7, 8, 2]);
});

test('dragging moves the map', async ({ harness, page }) => {
  await page.evaluate(() => window.harness.zoom.set(4));
  await harness.waitForIdle();
  const box = (await page.locator('map-gl').boundingBox())!;
  const [x, y] = [box.x + 300, box.y + 330];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 80, y, { steps: 5 });
  await page.mouse.up();
  await expect
    .poll(() => page.evaluate(() => (window.harness.center() as [number, number])[0]))
    .toBeGreaterThan(1);
});

test('a style that fails to load leaves the previous map usable', async ({ harness, page }) => {
  await page.evaluate(() => {
    window.harness.styles.update((styles) => ({ ...styles, dark: '/missing.json' }));
    window.harness.theme.set('dark');
  });
  await expect.poll(() => harness.errors.length).toBeGreaterThan(0);
  await expect(page.getByRole('status')).toHaveCount(0);
  expect(await harness.layers()).toEqual(ALL_LAYERS);
});

test('switching to an identical style does not load forever', async ({ harness, page }) => {
  await page.evaluate(() => {
    window.harness.showLayers.set(false);
    window.harness.styles.update(({ light }) => ({ light, dark: '/same.json' }));
  });
  await page.route('/same.json', async (route) =>
    route.fulfill({
      json: await page.evaluate(() => window.harness.styles().light as object),
    }),
  );
  await expect.poll(() => harness.layers()).not.toEqual(ALL_LAYERS);
  const response = page.waitForResponse('**/same.json');
  await page.evaluate(() => window.harness.theme.set('dark'));
  await response;
  await expect.poll(() => page.evaluate(() => window.harness.isLoaded())).toBe(true);
  await expect(page.getByRole('status')).toHaveCount(0);
});

test('can be destroyed and created again', async ({ harness, page }) => {
  await page.evaluate(() => window.harness.showMap.set(false));
  await expect(page.locator('map-gl')).toHaveCount(0);
  await page.evaluate(() => window.harness.showMap.set(true));
  await page.waitForFunction(() => window.harness.isLoaded());
  await expect.poll(() => harness.layers()).toEqual(ALL_LAYERS);
  expect(harness.errors).toEqual([]);
});

test('does not log errors in normal use', async ({ harness }) => {
  await harness.setTheme('dark');
  await harness.setTheme('light');
  expect(harness.errors).toEqual([]);
});

test('does not swallow the errors of the application', async ({ page }) => {
  const wasNotCancelled = await page.evaluate(() =>
    window.dispatchEvent(
      new ErrorEvent('error', { message: 'ResizeObserver loop limit exceeded', cancelable: true }),
    ),
  );
  expect(wasNotCancelled).toBe(true);
});
