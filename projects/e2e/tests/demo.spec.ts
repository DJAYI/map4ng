import { expect, test } from '@playwright/test';
import { expectAccessible } from './harness';

test.beforeEach(async ({ page }) => {
  // The demo uses the default styles: replaced, so that the tests do not depend on the network.
  await page.route('https://basemaps.cartocdn.com/**', (route) =>
    route.fulfill({ json: { version: 8, sources: {}, layers: [] } }),
  );
});

for (const path of ['/', '/lines', '/data']) {
  test(`${path} works and passes AXE in both themes`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto(path);
    await expect(page.getByRole('button', { name: 'Acercar' })).toBeVisible();
    await expect(page.getByLabel('Cargando mapa')).toHaveCount(0);
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Tema oscuro' }).click();
    await expect(page.locator('html')).toHaveClass('dark');
    await expect(page.getByLabel('Cargando mapa')).toHaveCount(0);
    await expectAccessible(page);
    expect(errors).toEqual([]);
  });
}

test('shows why the location is not available', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Buscar mi ubicación' }).click();
  await expect(page.getByText('No has dado permiso para usar tu ubicación.')).toBeVisible();
});
