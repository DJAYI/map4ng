import { expect, test } from './harness';

test.describe('marker', () => {
  test('opens its popup and emits on click', async ({ harness, page }) => {
    await harness.clickMap(0, 25);
    await expect(page.locator('#marker-popup')).toBeVisible();
    expect(await harness.count('marker')).toBe(1);
  });

  for (const key of ['Enter', 'Space']) {
    test(`works with the keyboard: ${key}`, async ({ harness, page }) => {
      const marker = page.getByRole('button', { name: 'Marker with popup' });
      await marker.focus();
      await expect(page.locator('#tooltip')).toBeVisible();

      await page.keyboard.press(key);
      await expect(page.locator('#marker-popup')).toBeVisible();
      expect(await harness.count('marker')).toBe(1);

      await marker.press(key);
      await expect(page.locator('#marker-popup')).toBeHidden();
      expect(await harness.count('marker')).toBe(2);
    });
  }

  test('is named after its visible label', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Visible name' })).toBeAttached();
  });

  test('is not focusable when it does nothing', async ({ page }) => {
    await expect(page.getByLabel('Map marker')).not.toHaveAttribute('tabindex');
  });

  test('does not open a popup that was removed, but still emits', async ({ harness, page }) => {
    await page.evaluate(() => window.harness.showMarkerPopup.set(false));
    await expect(page.locator('#marker-popup')).toHaveCount(0);
    await harness.clickMap(0, 25);
    await harness.expectCount('marker', 1);
    await expect(page.locator('#marker-popup')).toHaveCount(0);
    await expect(page.getByLabel('Marker with popup')).toHaveAttribute('tabindex', '0');
  });
});

test.describe('popup', () => {
  test('honours its options', async ({ page }) => {
    await expect(page.locator('.maplibregl-popup', { has: page.locator('#popup') })).toHaveCSS(
      'max-width',
      '123px',
    );
  });

  test('emits onClose once when the user closes it', async ({ harness, page }) => {
    await page.getByRole('button', { name: 'Close popup' }).click();
    await expect(page.locator('#popup')).toBeHidden();
    await harness.settle();
    expect(await harness.count('popupClose')).toBe(1);
  });

  test('does not emit onClose when it is destroyed', async ({ harness, page }) => {
    await page.evaluate(() => window.harness.showPopup.set(false));
    await expect(page.locator('#popup')).toHaveCount(0);
    await harness.settle();
    expect(await harness.count('popupClose')).toBe(0);
  });
});
