import { expect, test } from '@playwright/test';
import { BETA_SELECTORS } from './fixtures/beta-selectors';
import {
  assertNoHorizontalOverflow,
  clearBetaStorage,
  mockDocxAndAiRoutes,
} from './fixtures/r3-isolation';
import {
  createSampleBetaDoc,
  seedBetaDraftInBrowser,
} from './fixtures/sample-docs';

test.describe('@beta-e2e @tier5 global theme', () => {
  test.beforeEach(async ({ page }) => {
    await mockDocxAndAiRoutes(page);
    await page.goto('/beta', { waitUntil: 'networkidle' });
    await clearBetaStorage(page);
  });

  test('global theme edits update Canvas and Preview and survive draft reload', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    const themePanel = page.getByTestId('beta-inspector-theme-panel');
    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    const revealStyle = page.getByTestId(
      BETA_SELECTORS.studio.inspector.revealStyle,
    );
    const initialRevealStyle = await revealStyle.inputValue();

    await expect(themePanel).toBeVisible();
    await page.getByText('Mục lục điều hướng').click();
    await expect(
      page.getByTestId('beta-theme-primary-color'),
    ).toHaveAccessibleName('Màu chủ đạo');
    await expect(
      page.getByTestId('beta-theme-toc-enabled'),
    ).toHaveAccessibleName('Hiển thị mục lục');
    await page.getByTestId('beta-theme-primary-color').fill('#123456');
    await page
      .getByTestId('beta-theme-heading-font')
      .selectOption('Space Grotesk');
    await page.getByTestId('beta-theme-body-font').selectOption('Lora');
    await page.getByText('Nền minh họa').click();
    await page
      .getByTestId('beta-theme-background-mode')
      .selectOption('preset');
    await page
      .getByTestId('beta-theme-background-preset')
      .selectOption('vintage-parchment');
    await page.getByTestId('beta-theme-toc-enabled').check();
    await page.getByTestId('beta-theme-toc-placement').selectOption('top');
    await page.getByTestId('beta-theme-toc-side').selectOption('right');
    await page.getByTestId('beta-theme-toc-style').selectOption('outline');

    const renderedTheme = root.locator('.beta-dossier-paper');
    await expect
      .poll(() =>
        renderedTheme.evaluate((element) =>
          getComputedStyle(element).getPropertyValue('--primary').trim(),
        ),
      )
      .toBe('#123456');
    await expect
      .poll(() =>
        renderedTheme.evaluate((element) =>
          getComputedStyle(element).getPropertyValue('--font-heading'),
        ),
      )
      .toContain('Space Grotesk');
    await expect(revealStyle).toHaveValue(initialRevealStyle);

    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    await expect(
      page.getByTestId(BETA_SELECTORS.studio.autosaveStatus),
    ).toHaveAttribute('data-status', 'saved');
    await page.reload({ waitUntil: 'networkidle' });

    await expect(page.getByTestId('beta-theme-primary-color')).toHaveValue(
      '#123456',
    );
    await expect(page.getByTestId('beta-theme-heading-font')).toHaveValue(
      'Space Grotesk',
    );
    await expect(page.getByTestId('beta-theme-body-font')).toHaveValue('Lora');
    await expect(
      page.getByTestId('beta-theme-background-mode'),
    ).toHaveValue('preset');
    await expect(page.getByTestId('beta-theme-background-preset')).toHaveValue(
      'vintage-parchment',
    );
    await expect(page.getByTestId('beta-theme-toc-enabled')).toBeChecked();
    await expect(page.getByTestId('beta-theme-toc-placement')).toHaveValue(
      'top',
    );
    await expect(page.getByTestId('beta-theme-toc-side')).toHaveValue('right');
    await expect(page.getByTestId('beta-theme-toc-style')).toHaveValue(
      'outline',
    );
    await expect(
      page.getByTestId(BETA_SELECTORS.studio.inspector.revealStyle),
    ).toHaveValue(initialRevealStyle);

    await page.goto('/beta/preview?template=assignment-dossier', {
      waitUntil: 'networkidle',
    });
    const previewRoot = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    const previewTheme = previewRoot.locator('.beta-dossier-paper');
    await expect
      .poll(() =>
        previewTheme.evaluate((element) =>
          getComputedStyle(element).getPropertyValue('--primary').trim(),
        ),
      )
      .toBe('#123456');
    await expect
      .poll(() =>
        previewTheme.evaluate((element) =>
          getComputedStyle(element).getPropertyValue('--font-heading'),
        ),
      )
      .toContain('Space Grotesk');
  });

  test('global theme controls load drafts with omitted optional settings', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    delete doc.base.theme.backgroundIllustration;
    delete doc.base.theme.tableOfContents;
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await expect(page.getByTestId('beta-inspector-theme-panel')).toBeVisible();
    await expect(page.getByTestId('beta-theme-background-mode')).toHaveValue(
      'none',
    );
    await expect(page.getByTestId('beta-theme-toc-enabled')).not.toBeChecked();
  });

  test('table of contents stays disabled until enabled and links to rendered sections on mobile and desktop', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    const longAboutTitle =
      'Giới thiệu về quá trình học tập, thực hành và phát triển chuyên môn qua nhiều học kỳ';
    doc.base.sections = doc.base.sections.map((section) => {
      if (section.type === 'about') {
        return { ...section, title: longAboutTitle };
      }
      if (section.type === 'education') {
        return { ...section, items: [] };
      }
      return section;
    });
    delete doc.base.theme.tableOfContents;
    await page.setViewportSize({ width: 390, height: 844 });
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await expect(page.getByTestId('beta-table-of-contents')).toHaveCount(0);
    await page.getByText('Mục lục điều hướng').click();
    await page.getByTestId('beta-theme-toc-enabled').check();
    await page
      .getByTestId('beta-theme-toc-placement')
      .selectOption('top');
    await page.getByTestId('beta-theme-toc-side').selectOption('right');
    await page.getByTestId('beta-theme-toc-style').selectOption('outline');

    const navigation = page.getByTestId('beta-table-of-contents');
    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    await expect(navigation).toHaveAttribute('data-placement', 'top');
    await expect(navigation).toHaveAttribute('data-side', 'right');
    await expect(navigation).toHaveAttribute('data-style', 'outline');
    await expect(navigation).toContainText(longAboutTitle);
    await expect(navigation.getByRole('link')).toHaveCount(
      doc.base.sections.length,
    );

    const hrefs = await navigation
      .getByRole('link')
      .evaluateAll((anchors) =>
        anchors.map((anchor) => anchor.getAttribute('href') ?? ''),
      );
    for (const href of hrefs) {
      expect(href).toMatch(/^#beta-sec-/);
      await expect(root.locator(`[id="${href.slice(1)}"]`)).toHaveCount(1);
    }

    const aboutLink = navigation.getByRole('link', {
      name: longAboutTitle,
    });
    await aboutLink.focus();
    await expect(aboutLink).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#beta-sec-about$/);
    await expect(root.locator('[id="beta-sec-about"]')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await assertNoHorizontalOverflow(page);
  });

  test('table of contents links resolve through a bridged legacy template', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'medical-ruby' });
    doc.base.theme.tableOfContents = {
      placement: 'floating',
      side: 'left',
      style: 'pill',
    };
    await page.setViewportSize({ width: 390, height: 844 });
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    const navigation = page.getByTestId('beta-table-of-contents');
    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    await expect(navigation).toHaveAttribute('data-placement', 'floating');
    await expect(navigation).toHaveAttribute('data-side', 'left');
    await page.getByText('Mục lục', { exact: true }).click();

    const hrefs = await navigation
      .getByRole('link')
      .evaluateAll((anchors) =>
        anchors.map((anchor) => anchor.getAttribute('href') ?? ''),
      );
    for (const href of hrefs) {
      expect(href).toMatch(/^#beta-sec-/);
      await expect(root.locator(`[id="${href.slice(1)}"]`)).toHaveCount(1);
    }

    await assertNoHorizontalOverflow(page);
  });
});
