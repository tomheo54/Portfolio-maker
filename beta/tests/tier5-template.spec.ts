import { expect, test } from '@playwright/test';
import { BETA_SELECTORS } from './fixtures/beta-selectors';
import {
  clearBetaStorage,
  mockDocxAndAiRoutes,
} from './fixtures/r3-isolation';
import {
  createR1EdgeCaseBetaDoc,
  seedBetaDraftInBrowser,
} from './fixtures/sample-docs';

test.describe('@beta-e2e @tier5 Template picker', () => {
  test.beforeEach(async ({ page }) => {
    await mockDocxAndAiRoutes(page);
    await page.goto('/beta', { waitUntil: 'networkidle' });
    await clearBetaStorage(page);
  });

  test('template picker previews all archetypes and preserves portfolio content when selected by keyboard', async ({
    page,
  }) => {
    const doc = createR1EdgeCaseBetaDoc('assignment-dossier');
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    const dialog = page.getByRole('dialog', {
      name: 'Đổi mẫu giao diện Portfolio v2',
    });

    await page.getByTestId(BETA_SELECTORS.studio.openTemplatePicker).click();
    await expect(dialog).toBeVisible();
    await expect(
      dialog.locator('[data-testid^="beta-template-miniature-"]'),
    ).toHaveCount(25);
    await expect(
      dialog.locator('[data-testid^="beta-template-use-"]'),
    ).toHaveCount(25);

    const activeOption = dialog.getByTestId(
      'beta-template-use-assignment-dossier',
    );
    await expect(activeOption).toHaveAttribute('aria-pressed', 'true');
    await expect(activeOption).toHaveClass(/bg-amber-800/);
    await expect(
      dialog.getByTestId('beta-template-use-swiss-casestudy'),
    ).toHaveAttribute('aria-pressed', 'false');

    const nextOption = dialog.getByTestId('beta-template-use-swiss-casestudy');
    await nextOption.focus();
    await expect(nextOption).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(dialog).not.toBeVisible();
    await expect(root).toHaveAttribute(
      'data-beta-archetype',
      'swiss-casestudy',
    );
    await expect(root).toContainText(
      'Bài 1: Kiểm nghiệm Dược phẩm & Video Thực hành GMP',
    );
    await expect(
      root.locator('a[href="https://example.com/assignments/bai-1-gmp.docx"]'),
    ).toHaveCount(1);
  });
});
