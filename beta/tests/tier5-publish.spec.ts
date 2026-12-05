import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { BETA_SELECTORS } from './fixtures/beta-selectors';
import {
  createSampleBetaDoc,
  seedBetaDraftInBrowser,
} from './fixtures/sample-docs';

test.describe('@beta-e2e @tier5 local website publish', () => {
  test('saves a complete site locally and opens its customizable preview route', async ({
    page,
  }) => {
    const slug = `beta-e2e-${randomUUID()}`;
    const siteDirectory = path.resolve(process.cwd(), slug);
    let siteWasCreated = false;
    const doc = createSampleBetaDoc({
      slug: 'beta-publish-draft',
      studentName: 'Local Preview Student',
    });

    page.on('response', (response) => {
      if (
        response.url().includes('/beta/api/publish') &&
        response.request().method() === 'POST' &&
        response.status() === 201
      ) {
        siteWasCreated = true;
      }
    });

    try {
      await page.goto('/beta/studio', { waitUntil: 'networkidle' });
      await seedBetaDraftInBrowser(page, doc);
      await page.reload({ waitUntil: 'networkidle' });
      await page
        .getByTestId(BETA_SELECTORS.studio.publishSlug)
        .fill(`../${slug}`);

      const publishResponse = page.waitForResponse(
        (response) =>
          response.url().includes('/beta/api/publish') &&
          response.request().method() === 'POST',
        { timeout: 10_000 },
      );
      const stylesheetResponse = page.waitForResponse(
        (response) =>
          response.url().includes(`/beta/p/${slug}/assets/styles.css`),
        { timeout: 10_000 },
      );
      await page.getByTestId(BETA_SELECTORS.studio.publish).click();
      expect((await publishResponse).status()).toBe(201);
      expect((await stylesheetResponse).status()).toBe(200);
      await page.waitForURL(new RegExp(`/beta/p/${slug}/?$`), {
        timeout: 10_000,
      });
      await expect(page.locator('#hero')).toContainText(
        'Local Preview Student',
      );

      const savedHtml = await readFile(
        path.join(siteDirectory, 'index.html'),
        'utf8',
      );
      expect(savedHtml).toContain('Local Preview Student');
      await expect(page.locator('main')).toBeVisible();
      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.locator('#hero')).toContainText('Local Preview Student');

      await page.goto('/beta/studio', { waitUntil: 'networkidle' });
      await page
        .getByTestId(BETA_SELECTORS.studio.publishSlug)
        .fill(slug);
      const duplicatePublish = page.waitForResponse(
        (response) =>
          response.url().includes('/beta/api/publish') &&
          response.request().method() === 'POST',
        { timeout: 10_000 },
      );
      await page.getByTestId(BETA_SELECTORS.studio.publish).click();
      expect((await duplicatePublish).status()).toBe(409);
      expect(
        await readFile(path.join(siteDirectory, 'index.html'), 'utf8'),
      ).toBe(savedHtml);
    } finally {
      if (siteWasCreated) {
        const marker = JSON.parse(
          await readFile(
            path.join(siteDirectory, '.beta-published-site.json'),
            'utf8',
          ),
        ) as { generator?: string; slug?: string };
        if (marker.generator === 'portfolio-v2-beta' && marker.slug === slug) {
          await rm(siteDirectory, { recursive: true, force: true });
        }
      }
    }
  });

  test('local Publish API rejects a traversal slug', async ({ page }) => {
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    const status = await page.evaluate(async () => {
      const response = await fetch('/beta/api/publish?slug=..%2Foutside', {
        method: 'POST',
        headers: { 'Content-Type': 'application/zip' },
        body: new Uint8Array(),
      });
      return response.status;
    });

    expect(status).toBe(400);
  });
});
