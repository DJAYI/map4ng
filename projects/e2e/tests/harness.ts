import AxeBuilder from '@axe-core/playwright';
import { Page, test as base, expect } from '@playwright/test';
import type {} from '../src/main';

export { expect };

export const ALL_LAYERS = { route: true, arc: true, polygon: true, cluster: true };

export class HarnessPage {
  /** Uncaught exceptions and console errors. */
  readonly errors: string[] = [];

  constructor(readonly page: Page) {
    page.on('pageerror', (error) => this.errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') this.errors.push(message.text());
    });
  }

  async open(): Promise<void> {
    await this.page.goto('/');
    await this.page.waitForFunction(() => window.harness?.isLoaded());
    await this.waitForIdle();
  }

  /** Waits until everything is drawn, so that the layers can be clicked. */
  async waitForIdle(): Promise<void> {
    await this.page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          const { map } = window.harness;
          map.once('idle', () => resolve());
          map.triggerRepaint();
        }),
    );
  }

  async setTheme(theme: 'light' | 'dark'): Promise<void> {
    await this.page.evaluate((value) => window.harness.theme.set(value), theme);
    await this.page.waitForFunction(
      (color) =>
        window.harness.isLoaded() &&
        window.harness.map.getPaintProperty('background', 'background-color') === color,
      theme === 'dark' ? '#000' : '#fff',
    );
    await this.waitForIdle();
  }

  async clickMap(longitude: number, latitude: number): Promise<void> {
    const [x, y] = await this.page.evaluate(
      (position) => {
        const { map } = window.harness;
        const { x, y } = map.project(position);
        const box = map.getContainer().getBoundingClientRect();
        return [x + box.x, y + box.y];
      },
      [longitude, latitude] as [number, number],
    );
    await this.page.mouse.click(x, y);
  }

  layers(): Promise<typeof ALL_LAYERS> {
    return this.page.evaluate(() => {
      const ids = window.harness.map.getStyle().layers.map(({ id }) => id);
      return {
        route: ids.includes('route-layer-r'),
        arc: ids.includes('arc-layer-a'),
        polygon: ids.includes('polygon-fill-p'),
        cluster: ids.some((id) => id.startsWith('clusters-')),
      };
    });
  }

  count(event: string): Promise<number> {
    return this.page.evaluate((name) => window.harness.count(name), event);
  }

  async expectCount(event: string, count: number): Promise<void> {
    await expect.poll(() => this.count(event), `"${event}" events`).toBe(count);
  }

  /** For what must not happen: gives it time to. */
  async settle(): Promise<void> {
    await this.page.waitForTimeout(300);
  }
}

export const test = base.extend<{ harness: HarnessPage }>({
  // Automatic, because it also opens the page for the tests that only use `page`.
  harness: [
    async ({ page }, use) => {
      const harness = new HarnessPage(page);
      await harness.open();
      await use(harness);
    },
    { auto: true },
  ],
});

export async function expectAccessible(page: Page): Promise<void> {
  // The entry animations change the contrast while they run.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ html }) => html) }))).toEqual(
    [],
  );
}
