import { expect, test } from './harness';

test('do not submit the form around the map', async ({ harness, page }) => {
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(() => page.evaluate(() => window.harness.zoom())).toBeGreaterThan(1.5);
  expect(await harness.count('submit')).toBe(0);
});

test('stay visible in fullscreen', async ({ page }) => {
  await page.getByRole('button', { name: 'Toggle fullscreen' }).click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        document.fullscreenElement?.contains(document.querySelector('map-controls')),
      ),
    )
    .toBe(true);
});

test('release their listeners when they are destroyed', async ({ page }) => {
  const countListeners = () =>
    page.evaluate(() => {
      const { _listeners } = window.harness.map as unknown as {
        _listeners: Record<string, unknown[]>;
      };
      return _listeners['pitch']?.length ?? 0;
    });
  expect(await countListeners()).toBe(1);
  await page.evaluate(() => window.harness.showControls.set(false));
  await expect.poll(countListeners).toBe(0);
});

test.describe('location', () => {
  test('moves the map to the user', async ({ context, harness, page }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ longitude: 10, latitude: 20 });
    await page.getByRole('button', { name: 'Find my location' }).click();
    await harness.expectCount('locate', 1);
    await expect
      .poll(() => page.evaluate(() => window.harness.map.getCenter().lng))
      .toBeCloseTo(10, 1);
  });

  test('reports that the permission was denied', async ({ harness, page }) => {
    // Headless browsers deny the permissions that were not granted.
    const button = page.getByRole('button', { name: 'Find my location' });
    await button.click();
    await harness.expectCount('locateError:permission-denied', 1);
    await expect(button).toBeEnabled();
  });

  test('is ignored if it arrives after the controls are destroyed', async ({ harness, page }) => {
    await page.evaluate(() => {
      navigator.geolocation.getCurrentPosition = (success) => {
        window.addEventListener('resolve-location', () =>
          success({ coords: { longitude: 1, latitude: 1 } } as GeolocationPosition),
        );
      };
    });
    await page.getByRole('button', { name: 'Find my location' }).click();
    await page.evaluate(() => window.harness.showControls.set(false));
    await expect(page.locator('map-controls')).toHaveCount(0);
    await page.evaluate(() => window.dispatchEvent(new Event('resolve-location')));
    await harness.settle();
    expect(await harness.count('locate')).toBe(0);
    expect(harness.errors).toEqual([]);
  });
});
