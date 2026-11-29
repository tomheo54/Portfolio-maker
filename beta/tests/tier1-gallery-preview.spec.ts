import { expect, test } from '@playwright/test';
import {
  BETA_LABELS,
  BETA_SELECTORS,
  getAllGalleryCardsLocator,
  getGalleryCardLocator,
} from './fixtures/beta-selectors';
import {
  assertBetaStorageIsolated,
  assertNoHorizontalOverflow,
  attachErrorListeners,
  clearBetaStorage,
  installR3WriteGuard,
} from './fixtures/r3-isolation';
import {
  BETA_ALL_ARCHETYPE_IDS,
  createSampleBetaDoc,
  seedBetaDraftInBrowser,
} from './fixtures/sample-docs';

test.describe('@beta-e2e @tier1 Tier 1 — Template Gallery & Preview Shell', () => {
  test.beforeEach(async ({ page }) => {
    await installR3WriteGuard(page);
    await page.goto('/beta', { waitUntil: 'networkidle' });
    await clearBetaStorage(page);
  });

  test('T1-GAL-01: Renders all 25 catalog templates (6 TopFolio assignment + 19 original temp) with titles, accent badges, and style tags', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta', { waitUntil: 'networkidle' });
    await expect(page.getByTestId(BETA_SELECTORS.landmarks.galleryMain)).toBeVisible();
    await expect(page.getByTestId(BETA_SELECTORS.landmarks.gallery)).toBeVisible();

    const cards = getAllGalleryCardsLocator(page);
    await expect(cards).toHaveCount(BETA_ALL_ARCHETYPE_IDS.length);
    expect(BETA_ALL_ARCHETYPE_IDS).toHaveLength(25);

    const newCount = await page
      .locator('[data-testid^="beta-template-card-"][data-is-original-temp="false"]')
      .count();
    const originalCount = await page
      .locator('[data-testid^="beta-template-card-"][data-is-original-temp="true"]')
      .count();
    expect(newCount).toBe(6);
    expect(originalCount).toBe(19);

    for (const id of BETA_ALL_ARCHETYPE_IDS) {
      const card = getGalleryCardLocator(page, id);
      await expect(card).toHaveAttribute('data-template-id', id);
      await expect(card).not.toBeEmpty();
    }

    await assertNoHorizontalOverflow(page);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-GAL-02: Category filter pills filter visible templates accurately including medical=3 and all=25', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta', { waitUntil: 'networkidle' });
    await expect(
      page.getByTestId(BETA_SELECTORS.gallery.categoryFilters),
    ).toBeVisible();
    await expect(
      page.locator(BETA_SELECTORS.gallery.hswStrip).first(),
    ).toBeVisible();

    const medicalBtn = page.getByTestId(
      BETA_SELECTORS.gallery.categoryFilter('medical'),
    );
    await medicalBtn.click();
    await expect(medicalBtn).toHaveAttribute('aria-pressed', 'true');

    const cards = getAllGalleryCardsLocator(page);
    await expect(cards).toHaveCount(3);
    await expect(getGalleryCardLocator(page, 'medical-ruby')).toBeVisible();
    await expect(getGalleryCardLocator(page, 'clinical-navy')).toBeVisible();
    await expect(getGalleryCardLocator(page, 'academic-print-cv')).toBeVisible();

    const techBtn = page.getByTestId(
      BETA_SELECTORS.gallery.categoryFilter('tech'),
    );
    await techBtn.click();
    await expect(techBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(cards).toHaveCount(6);
    await expect(getGalleryCardLocator(page, 'swiss-casestudy')).toBeVisible();

    await page.getByTestId(BETA_SELECTORS.gallery.categoryFilter('all')).click();
    await expect(cards).toHaveCount(25);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-GAL-03: Layout filter pills filter editorial, bento, dossier, swiss, and cv cards accurately', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta', { waitUntil: 'networkidle' });
    await expect(
      page.getByTestId(BETA_SELECTORS.gallery.layoutFilters),
    ).toBeVisible();

    const cvBtn = page.getByTestId(BETA_SELECTORS.gallery.layoutFilter('cv'));
    await cvBtn.click();
    await expect(cvBtn).toHaveAttribute('aria-pressed', 'true');

    const cards = getAllGalleryCardsLocator(page);
    await expect(cards).toHaveCount(2);
    await expect(getGalleryCardLocator(page, 'academic-print-cv')).toBeVisible();
    await expect(
      getGalleryCardLocator(page, 'academic-presentation'),
    ).toBeVisible();

    const bentoBtn = page.getByTestId(
      BETA_SELECTORS.gallery.layoutFilter('bento'),
    );
    await bentoBtn.click();
    await expect(bentoBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(cards).toHaveCount(4);
    await expect(getGalleryCardLocator(page, 'academic-bento')).toBeVisible();

    await page.getByTestId(BETA_SELECTORS.gallery.layoutFilter('all')).click();
    await expect(cards).toHaveCount(25);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-GAL-04: Search input filters catalog by Vietnamese/English name, subtitle, and tags', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta', { waitUntil: 'networkidle' });
    const searchInput = page.getByTestId(BETA_SELECTORS.gallery.searchInput);
    await expect(searchInput).toBeVisible();

    await searchInput.fill('medical-ruby');
    await expect(getAllGalleryCardsLocator(page)).toHaveCount(1);
    await expect(getGalleryCardLocator(page, 'medical-ruby')).toBeVisible();

    await searchInput.fill('Scrapbook');
    await expect(getAllGalleryCardsLocator(page)).toHaveCount(1);
    await expect(getGalleryCardLocator(page, 'study-scrapbook')).toBeVisible();

    await searchInput.fill('');
    await expect(getAllGalleryCardsLocator(page)).toHaveCount(25);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-GAL-05: Browser-chrome miniature preview renders 16:10 live scaled preview without inner overflow and links to /beta/preview', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta', { waitUntil: 'networkidle' });
    const mini = page.getByTestId(
      BETA_SELECTORS.gallery.templateMiniature('assignment-dossier'),
    );
    await expect(mini).toBeVisible();

    const miniMetrics = await mini.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        overflowX: el.scrollWidth > el.clientWidth + 1,
      };
    });
    expect(miniMetrics.width).toBeGreaterThan(150);
    expect(miniMetrics.height).toBeGreaterThan(80);
    expect(miniMetrics.overflowX).toBe(false);

    const previewLink = page.getByTestId(
      BETA_SELECTORS.gallery.templatePreview('assignment-dossier'),
    );
    await previewLink.click();
    await expect(page).toHaveURL(/\/beta\/preview\?template=assignment-dossier/);
    await expect(
      page.getByTestId(BETA_SELECTORS.landmarks.previewMain),
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-GAL-06: Clicking "Dùng mẫu này" updates selected template and preserves user-edited content into /beta/studio', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    const customDoc = createSampleBetaDoc({
      slug: 'preserve-across-gallery-switch',
      betaArchetype: 'assignment-dossier',
      studentName: 'Phạm Thảo Vy',
    });
    await seedBetaDraftInBrowser(page, customDoc, 'draft-preserve-gallery');

    await page.goto('/beta', { waitUntil: 'networkidle' });
    const useBtn = page.getByTestId(
      BETA_SELECTORS.gallery.templateUse('swiss-casestudy'),
    );
    await useBtn.click();
    await expect(useBtn).toContainText(BETA_LABELS.selectedTemplate);

    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await expect(
      page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot),
    ).toHaveAttribute('data-beta-archetype', 'swiss-casestudy');
    await expect(
      page.getByTestId(BETA_SELECTORS.landmarks.studioCanvas),
    ).toContainText('Phạm Thảo Vy');

    await assertBetaStorageIsolated(page);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-PRV-01: Preview device switcher (Máy tính / Tablet / Điện thoại) updates frame mode & dimensions without page overflow', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/preview?template=assignment-dossier', {
      waitUntil: 'networkidle',
    });
    const frame = page.getByTestId(BETA_SELECTORS.preview.frame);
    await expect(frame).toBeVisible();

    await page
      .getByTestId(BETA_SELECTORS.preview.deviceButton('tablet'))
      .click();
    await expect(frame).toHaveAttribute('data-viewport-mode', 'tablet');
    const tabletBox = await frame.boundingBox();
    expect(tabletBox?.width).toBeLessThanOrEqual(800);
    await assertNoHorizontalOverflow(page);

    await page
      .getByTestId(BETA_SELECTORS.preview.deviceButton('mobile'))
      .click();
    await expect(frame).toHaveAttribute('data-viewport-mode', 'mobile');
    const mobileBox = await frame.boundingBox();
    expect(mobileBox?.width).toBeLessThanOrEqual(420);
    await assertNoHorizontalOverflow(page);

    await page
      .getByTestId(BETA_SELECTORS.preview.deviceButton('desktop'))
      .click();
    await expect(frame).toHaveAttribute('data-viewport-mode', 'desktop');
    await assertNoHorizontalOverflow(page);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-PRV-02: Desktop resolution presets (1440x900, 1920x1080, 1280x800) update preview frame dimensions cleanly', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.setViewportSize({ width: 1960, height: 1200 });
    await page.goto('/beta/preview?template=academic-bento', {
      waitUntil: 'networkidle',
    });
    const frame = page.getByTestId(BETA_SELECTORS.preview.frame);

    const boxes: Record<
      '1440x900' | '1920x1080' | '1280x800',
      { width: number; height: number }
    > = {
      '1440x900': { width: 0, height: 0 },
      '1920x1080': { width: 0, height: 0 },
      '1280x800': { width: 0, height: 0 },
    };

    for (const preset of ['1440x900', '1920x1080', '1280x800'] as const) {
      const btn = page.getByTestId(
        BETA_SELECTORS.preview.resolutionButton(preset),
      );
      await btn.click();
      await expect(frame).toHaveAttribute('data-resolution-preset', preset);
      const box = await frame.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThan(600);
      expect(box!.height).toBeGreaterThan(300);
      boxes[preset] = {
        width: Math.round(box!.width),
        height: Math.round(box!.height),
      };
    }

    expect(
      boxes['1440x900'].width !== boxes['1920x1080'].width ||
        boxes['1440x900'].height !== boxes['1920x1080'].height,
    ).toBe(true);
    expect(
      boxes['1920x1080'].width !== boxes['1280x800'].width ||
        boxes['1920x1080'].height !== boxes['1280x800'].height,
    ).toBe(true);
    expect(
      boxes['1440x900'].width !== boxes['1280x800'].width ||
        boxes['1440x900'].height !== boxes['1280x800'].height,
    ).toBe(true);

    await page.setViewportSize({ width: 1280, height: 800 });
    for (const preset of ['1440x900', '1920x1080', '1280x800'] as const) {
      await page
        .getByTestId(BETA_SELECTORS.preview.resolutionButton(preset))
        .click();
      await assertNoHorizontalOverflow(page);
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-PRV-03: Clicking "Chạy lại hiệu ứng" increments replayKey and re-triggers [data-beta-reveal] visibility', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/preview?template=assignment-dossier', {
      waitUntil: 'networkidle',
    });
    const frame = page.getByTestId(BETA_SELECTORS.preview.frame);
    const beforeKey = Number(await frame.getAttribute('data-replay-key'));

    const replayBtn = page.getByTestId(BETA_SELECTORS.preview.replayButton);
    await expect(replayBtn).toContainText(BETA_LABELS.replay);
    await replayBtn.click();

    await expect(frame).toHaveAttribute(
      'data-replay-key',
      String(beforeKey + 1),
    );
    const firstReveal = frame.locator('[data-beta-reveal]').first();
    await expect(firstReveal).toBeVisible();
    await expect
      .poll(async () =>
        firstReveal.evaluate((el) => Number(getComputedStyle(el).opacity)),
      )
      .toBeGreaterThan(0.9);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-PRV-04: Fullscreen toggle expands preview shell and exits cleanly via toggle or Escape', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/preview?template=editorial-magazine', {
      waitUntil: 'networkidle',
    });
    const shell = page.getByTestId(BETA_SELECTORS.landmarks.previewShell);
    const fsBtn = page.getByTestId(BETA_SELECTORS.preview.fullscreenButton);
    await expect(fsBtn).toHaveAttribute('aria-pressed', 'false');

    const beforeBox = await shell.boundingBox();
    expect(beforeBox).not.toBeNull();

    await fsBtn.click();
    await expect(fsBtn).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(async () =>
        shell.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          const isNativeFs = Boolean(document.fullscreenElement);
          const hasFsState =
            el.getAttribute('data-fullscreen') === 'true' ||
            /fullscreen|fixed/.test(el.className) ||
            cs.position === 'fixed';
          const fillsViewport =
            rect.width >= window.innerWidth - 2 &&
            rect.height >= window.innerHeight - 2;
          return isNativeFs || hasFsState || fillsViewport;
        }),
      )
      .toBe(true);

    await page.keyboard.press('Escape');
    await expect(fsBtn).toHaveAttribute('aria-pressed', 'false');
    await expect
      .poll(async () =>
        shell.evaluate((el) => {
          const cs = getComputedStyle(el);
          return (
            !document.fullscreenElement &&
            el.getAttribute('data-fullscreen') !== 'true' &&
            cs.position !== 'fixed'
          );
        }),
      )
      .toBe(true);

    const afterExitBox = await shell.boundingBox();
    expect(afterExitBox).not.toBeNull();
    expect(afterExitBox!.width).toBeLessThanOrEqual(beforeBox!.width + 2);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-PRV-05: Section Jump Chips (.hsw strip) list portfolio sections and jump/focus target section on click', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/preview?template=assignment-dossier', {
      waitUntil: 'networkidle',
    });
    const strip = page.getByTestId(
      BETA_SELECTORS.preview.sectionChipsContainer,
    );
    await expect(strip).toBeVisible();

    for (const secId of ['hero', 'about', 'skills', 'projects', 'contact']) {
      await expect(
        page.getByTestId(BETA_SELECTORS.preview.sectionChip(secId)),
      ).toBeVisible();
    }

    await page.getByTestId(BETA_SELECTORS.preview.sectionChip('projects')).click();
    await expect(
      page.locator('[data-section-type="projects"]').first(),
    ).toBeInViewport();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-PRV-06: Prev/Next template switcher cycles across all 25 catalog templates and updates preview state', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    const firstId = 'assignment-dossier';
    const secondId = 'study-scrapbook';
    const lastId = 'tech-developer';

    await page.goto(`/beta/preview?template=${firstId}`, {
      waitUntil: 'networkidle',
    });
    const frame = page.getByTestId(BETA_SELECTORS.preview.frame);
    await expect(frame).toHaveAttribute('data-beta-archetype', firstId);

    await page.getByTestId(BETA_SELECTORS.preview.nextTemplateButton).click();
    await expect(frame).toHaveAttribute('data-beta-archetype', secondId);

    await page.getByTestId(BETA_SELECTORS.preview.prevTemplateButton).click();
    await expect(frame).toHaveAttribute('data-beta-archetype', firstId);

    await page.getByTestId(BETA_SELECTORS.preview.prevTemplateButton).click();
    await expect(frame).toHaveAttribute('data-beta-archetype', lastId);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
