import { expect, test } from '@playwright/test';
import { installR3WriteGuard } from './fixtures/r3-isolation';

const ROUTES = [
  { path: '/beta', landmarkTestId: 'beta-gallery-main' },
  { path: '/beta/create', landmarkTestId: 'beta-create-main' },
  { path: '/beta/preview', landmarkTestId: 'beta-preview-main' },
  { path: '/beta/studio', landmarkTestId: 'beta-studio-main' },
] as const;

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

for (const viewport of VIEWPORTS) {
  test.describe(`@smoke Beta v2 Smoke (${viewport.name} ${viewport.width}x${viewport.height})`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const route of ROUTES) {
      test(`renders ${route.path} with HTTP 200, zero errors, and zero horizontal overflow`, async ({
        page,
      }) => {
        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];

        page.on('console', (msg) => {
          if (msg.type() === 'error') {
            consoleErrors.push(msg.text());
          }
        });
        page.on('pageerror', (err) => {
          pageErrors.push(err.message);
        });

        const guard = await installR3WriteGuard(page);
        const response = await page.goto(route.path, {
          waitUntil: 'domcontentloaded',
        });

        expect(response?.status()).toBe(200);
        await expect(page.getByTestId(route.landmarkTestId)).toBeVisible();

        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));

        expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
        guard.assertZeroUnstubbedWrites();
        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
      });
    }
  });
}
