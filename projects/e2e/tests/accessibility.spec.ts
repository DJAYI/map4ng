import { expect, expectAccessible, test } from './harness';

test('passes AXE in light', async ({ page }) => {
  await expectAccessible(page);
});

test('passes AXE in dark', async ({ harness, page }) => {
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await harness.setTheme('dark');
  await expectAccessible(page);
});

test('passes AXE with a marker popup open', async ({ page }) => {
  await page.getByRole('button', { name: 'Marker with popup' }).press('Enter');
  await expect(page.locator('#marker-popup')).toBeVisible();
  await expectAccessible(page);
});

test('the dark class recolours the controls', async ({ page }) => {
  const controls = page.locator('map-controls button').first().locator('..');
  await expect(controls).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await expect(controls).toHaveCSS('background-color', 'rgb(2, 8, 23)');
});

test('the labels can be translated at runtime', async ({ page }) => {
  await page.evaluate(() =>
    window.harness.labels.set({
      map: 'Mapa',
      marker: 'Marcador',
      zoomIn: 'Acercar',
      closePopup: 'Cerrar',
    }),
  );
  await expect(page.getByRole('button', { name: 'Acercar' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Zoom out' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cerrar' })).toBeVisible();
  await expect(page.getByLabel('Marcador', { exact: true })).toBeVisible();
  await expect(page.locator('canvas.maplibregl-canvas')).toHaveAttribute('aria-label', 'Mapa');
});
