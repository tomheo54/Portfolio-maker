import { expect, test } from '@playwright/test';
import {
  BETA_LABELS,
  BETA_SELECTORS,
  getAllGalleryCardsLocator,
} from './fixtures/beta-selectors';
import {
  assertNoHorizontalOverflow,
  attachErrorListeners,
  clearBetaStorage,
  installR3WriteGuard,
} from './fixtures/r3-isolation';
import {
  createImageSrcXssDoc,
  createR1EdgeCaseBetaDoc,
  createSampleBetaDoc,
  createXssSanitizationDoc,
  seedBetaDraftInBrowser,
} from './fixtures/sample-docs';
import {
  downloadStudioZipBuffer,
  inspectBetaZipBuffer,
  mountOfflineBetaZip,
  runBetaExportViaTsx,
} from './fixtures/zip-inspector';

test.describe('@beta-e2e @tier2 Tier 2 — Boundary Value & Corner Cases', () => {
  test.beforeEach(async ({ page }) => {
    await installR3WriteGuard(page);
    await page.goto('/beta', { waitUntil: 'networkidle' });
    await clearBetaStorage(page);
  });

  test('T2-BVA-01: Empty filter intersection (medical × bento & non-matching query) shows empty-state and resets to 25 cards', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta', { waitUntil: 'networkidle' });
    await page
      .getByTestId(BETA_SELECTORS.gallery.categoryFilter('medical'))
      .click();
    await page
      .getByTestId(BETA_SELECTORS.gallery.layoutFilter('bento'))
      .click();

    await expect(getAllGalleryCardsLocator(page)).toHaveCount(0);
    await expect(
      page.getByTestId(BETA_SELECTORS.gallery.emptyState),
    ).toBeVisible();

    const resetBtn = page.getByTestId(BETA_SELECTORS.gallery.resetFilters);
    await expect(resetBtn).toContainText(BETA_LABELS.resetFilters);
    await resetBtn.click();
    await expect(getAllGalleryCardsLocator(page)).toHaveCount(25);

    await page
      .getByTestId(BETA_SELECTORS.gallery.searchInput)
      .fill('zzz-khong-ton-tai');
    await expect(getAllGalleryCardsLocator(page)).toHaveCount(0);
    await expect(
      page.getByTestId(BETA_SELECTORS.gallery.emptyState),
    ).toBeVisible();
    await resetBtn.click();
    await expect(getAllGalleryCardsLocator(page)).toHaveCount(25);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T2-BVA-02: Invalid ?template= URL param in /beta/preview falls back safely with 0 errors', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    const response = await page.goto(
      '/beta/preview?template=invalid-archetype-999',
      { waitUntil: 'networkidle' },
    );
    expect(response?.status()).toBe(200);

    const frame = page.getByTestId(BETA_SELECTORS.preview.frame);
    await expect(frame).toBeVisible();
    const archetype = await frame.getAttribute('data-beta-archetype');
    expect(archetype).toBeTruthy();
    expect(archetype).not.toBe('invalid-archetype-999');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T2-BVA-03: No-media assignment renders 100% full-width in Canvas and exported ZIP without dashed placeholder', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const edgeDoc = createR1EdgeCaseBetaDoc('study-scrapbook');

    await seedBetaDraftInBrowser(page, edgeDoc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    const noMediaCard = page.getByTestId(
      BETA_SELECTORS.rendered.projectCard('proj-no-media'),
    );
    await expect(noMediaCard).toHaveAttribute('data-has-media', 'false');
    await expect(noMediaCard).not.toContainText('Chưa có hình ảnh');
    await expect(
      noMediaCard.locator('.project-media-stack, img, iframe, video'),
    ).toHaveCount(0);

    const widthMetrics = await noMediaCard.evaluate((card) => {
      const html = card.outerHTML;
      const hasNoMediaClass =
        card.classList.contains('no-media') ||
        Boolean(card.querySelector('.no-media, .lg\\:col-span-12')) ||
        html.includes('lg:col-span-12') ||
        html.includes('no-media');
      const cardRect = card.getBoundingClientRect();
      const cs = getComputedStyle(card);
      const padX =
        parseFloat(cs.paddingLeft || '0') + parseFloat(cs.paddingRight || '0');
      const innerWidth = Math.max(1, cardRect.width - padX);
      const summaryP = card.querySelector('p');
      const summaryRatio = summaryP
        ? summaryP.getBoundingClientRect().width / innerWidth
        : 0;
      return { hasNoMediaClass, summaryRatio };
    });
    expect(widthMetrics.hasNoMediaClass).toBe(true);
    expect(widthMetrics.summaryRatio).toBeGreaterThanOrEqual(0.95);

    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    expect(inspected.indexHtml).toContain('project-grid no-media');
    expect(inspected.indexHtml).not.toContain('Chưa có hình ảnh');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T2-BVA-04: prefers-reduced-motion: reduce forces immediate reveal visibility across preview, studio, and offline ZIP', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.goto('/beta/preview?template=assignment-dossier', {
      waitUntil: 'networkidle',
    });
    const previewReveal = page
      .getByTestId(BETA_SELECTORS.preview.frame)
      .locator('[data-beta-reveal]')
      .first();
    await expect(previewReveal).toBeVisible();
    const previewStyle = await previewReveal.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        opacity: Number(cs.opacity),
        transitionDuration: cs.transitionDuration,
      };
    });
    expect(previewStyle.opacity).toBe(1);
    expect(previewStyle.transitionDuration).toBe('0s');

    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    const offline = await mountOfflineBetaZip(page, inspected);

    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    const zipReveal = page.locator('[data-beta-reveal]').first();
    const zipStyle = await zipReveal.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        opacity: Number(cs.opacity),
        transform: cs.transform,
        filter: cs.filter,
      };
    });
    expect(zipStyle.opacity).toBe(1);
    expect(zipStyle.transform).toBe('none');
    expect(zipStyle.filter).toBe('none');

    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('@m1-ready T2-BVA-05: XSS payloads & javascript:/data: URLs are escaped/sanitized in standalone HTML and offline ZIP', async ({
    page,
  }) => {
    const xssDoc = createXssSanitizationDoc();
    let dialogTriggered = false;
    page.on('dialog', () => {
      dialogTriggered = true;
    });

    const { inlineHtml, inspected } = await runBetaExportViaTsx(xssDoc);
    expect(inlineHtml).not.toContain('<script>alert("xss")</script>');
    expect(inlineHtml).not.toContain('<script>alert(1)</script>');
    expect(inlineHtml).not.toContain('<img src=x onerror=alert(1)>');
    expect(inlineHtml).not.toContain('href="javascript:alert(1)"');
    expect(inlineHtml).not.toContain('href="data:text/html');

    expect(inspected.indexHtml).not.toContain('<script>alert("xss")</script>');
    expect(inspected.indexHtml).not.toContain('<script>alert(1)</script>');
    expect(inspected.indexHtml).not.toContain('href="javascript:');
    expect(inspected.indexHtml).not.toContain('href="data:text/html');
    expect(inspected.indexHtml).toContain(
      'Liên kết video không hợp lệ hoặc không được hỗ trợ nhúng an toàn.',
    );

    const project1Html = inspected.projectPages['projects/project-1.html'];
    expect(project1Html).toBeTruthy();
    expect(project1Html).not.toContain('<script>alert("xss")</script>');
    expect(project1Html).not.toContain('href="javascript:');

    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });

    await expect(page.locator('#hero')).toContainText(
      'Sinh viên <Test> & "Quotes" \'Single\'',
    );
    await expect(
      page.locator('a', { hasText: 'Unsafe CTA' }),
    ).toHaveAttribute('href', '#');
    await expect(
      page.locator('a', { hasText: 'Data URI CTA' }),
    ).toHaveAttribute('href', '#');
    await expect(
      page.locator('a', { hasText: 'Evil JS Link' }),
    ).toHaveCount(0);
    await expect(
      page.locator('a', { hasText: 'Evil Data Link' }),
    ).toHaveCount(0);
    await expect(
      page.locator('a', { hasText: 'Valid Link' }),
    ).toHaveAttribute('href', 'https://example.com/safe');
    await expect(
      page.locator('a', { hasText: 'Unsafe DOCX Link' }),
    ).toHaveCount(0);

    expect(dialogTriggered).toBe(false);
    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
  });

  test('T2-BVA-06: 0px horizontal overflow matrix at 390, 768, 1024, 1280, and 1440px on all /beta* routes and exported ZIP', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const viewports = [
      { width: 1440, height: 900 },
      { width: 1280, height: 800 },
      { width: 1024, height: 900 },
      { width: 768, height: 900 },
      { width: 390, height: 844 },
    ];
    const routes = ['/beta', '/beta/create', '/beta/preview', '/beta/studio'];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const routePath of routes) {
        await page.goto(routePath, { waitUntil: 'networkidle' });
        await assertNoHorizontalOverflow(page);
      }
    }

    await seedBetaDraftInBrowser(page, createR1EdgeCaseBetaDoc());
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    const offline = await mountOfflineBetaZip(page, inspected);

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto('https://beta-offline.internal/index.html', {
        waitUntil: 'networkidle',
      });
      await assertNoHorizontalOverflow(page);
    }

    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T2-BVA-07: Motion staggerMs boundaries (0, 300) and revealStyle="none" apply exact CSS delay & instant visibility', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await seedBetaDraftInBrowser(page, createSampleBetaDoc());
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    const staggerInput = page.getByTestId(
      BETA_SELECTORS.studio.inspector.staggerMs,
    );
    const canvas = page.getByTestId(BETA_SELECTORS.landmarks.studioCanvas);

    await staggerInput.fill('0');
    await expect
      .poll(() =>
        canvas.evaluate((root) => {
          const nodes = Array.from(
            root.querySelectorAll<HTMLElement>('[data-beta-reveal]'),
          );
          if (nodes.length === 0) return false;
          return nodes.every((el) => {
            const val = el.style.getPropertyValue('--beta-reveal-delay').trim();
            return val === '0ms' || val === '';
          });
        }),
      )
      .toBe(true);

    await staggerInput.fill('300');
    await expect
      .poll(() =>
        canvas.evaluate((root) => {
          const projScope =
            root.querySelector('[data-section-type="projects"]') ?? root;
          const nodes = Array.from(
            projScope.querySelectorAll<HTMLElement>('[data-beta-reveal]'),
          );
          const delays = nodes.map((el) =>
            el.style.getPropertyValue('--beta-reveal-delay').trim(),
          );
          return delays.includes('300ms');
        }),
      )
      .toBe(true);

    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.revealStyle)
      .selectOption('none');
    await expect(
      page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot),
    ).toHaveAttribute('data-reveal-style', 'none');
    const firstReveal = canvas.locator('[data-beta-reveal]').first();
    await expect
      .poll(async () =>
        firstReveal.evaluate((el) => Number(getComputedStyle(el).opacity)),
      )
      .toBe(1);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T2-BVA-08: Undo/Redo enforces MAX_BETA_HISTORY_SNAPSHOTS=5 cap after 6 distinct edits', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await seedBetaDraftInBrowser(page, createSampleBetaDoc());
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await page.getByTestId(BETA_SELECTORS.studio.canvasProject('proj-1')).click();
    const labelInput = page.getByTestId(
      BETA_SELECTORS.studio.inspector.projectDocxLabel,
    );
    const undoBtn = page.getByTestId(BETA_SELECTORS.studio.undo);
    const redoBtn = page.getByTestId(BETA_SELECTORS.studio.redo);

    for (let i = 1; i <= 6; i += 1) {
      await page
        .getByTestId(BETA_SELECTORS.studio.inspector.staggerMs)
        .fill(String(i * 20));
      await labelInput.fill(`DOCX v${i}`);
    }

    await expect(labelInput).toHaveValue('DOCX v6');
    const projCard = page.getByTestId(
      BETA_SELECTORS.rendered.projectCard('proj-1'),
    );
    await expect(projCard).toContainText('DOCX v6');

    // 1st undo reverts label edit (`DOCX v6` -> `DOCX v5`)
    await undoBtn.click();
    await expect(labelInput).toHaveValue('DOCX v5');
    await expect(projCard).toContainText('DOCX v5');

    // Remaining 4 undos hit the 5-snapshot cap (`DOCX v3`, `staggerMs=80`)
    for (let u = 0; u < 4; u += 1) {
      await undoBtn.click();
    }
    await expect(labelInput).toHaveValue('DOCX v3');
    await expect(projCard).toContainText('DOCX v3');
    await expect(undoBtn).toBeDisabled();
    await expect(redoBtn).toBeEnabled();

    await redoBtn.click();
    await expect(labelInput).toHaveValue('DOCX v4');
    await expect(projCard).toContainText('DOCX v4');
    await expect(undoBtn).toBeEnabled();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T2-BVA-09: IndexedDB QuotaExceededError surfaces explicit error status instead of false saved indicator', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await seedBetaDraftInBrowser(page, createSampleBetaDoc());
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await page.evaluate(() => {
      IDBObjectStore.prototype.put = function () {
        throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
      };
    });

    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    const statusEl = page.getByTestId(
      BETA_SELECTORS.studio.autosaveStatus,
    );
    await expect(statusEl).toHaveAttribute('data-status', 'error');
    await expect(
      page.getByTestId(BETA_SELECTORS.landmarks.studioMain),
    ).toContainText(/QuotaExceededError|dung lượng|đầy/i);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T2-BVA-10: docxUrl and videoUrl remain mutually independent when toggling mediaType image <-> video', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const edgeDoc = createR1EdgeCaseBetaDoc('assignment-dossier');

    await seedBetaDraftInBrowser(page, edgeDoc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await page
      .getByTestId(BETA_SELECTORS.studio.canvasProject('proj-video-docx'))
      .click();

    const mediaTypeSelect = page.getByTestId(
      BETA_SELECTORS.studio.inspector.projectMediaType,
    );
    const videoInput = page.getByTestId(
      BETA_SELECTORS.studio.inspector.projectVideoUrl,
    );
    const docxInput = page.getByTestId(
      BETA_SELECTORS.studio.inspector.projectDocxUrl,
    );

    await expect(videoInput).toHaveValue(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    );
    await expect(docxInput).toHaveValue(
      'https://example.com/assignments/bai-1-gmp.docx',
    );

    await mediaTypeSelect.selectOption('image');
    await expect(docxInput).toHaveValue(
      'https://example.com/assignments/bai-1-gmp.docx',
    );
    await expect(videoInput).toHaveValue(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    );

    await mediaTypeSelect.selectOption('video');
    const rendered = page.getByTestId(
      BETA_SELECTORS.rendered.projectCard('proj-video-docx'),
    );
    await expect(
      rendered.locator('a[href="https://example.com/assignments/bai-1-gmp.docx"]'),
    ).toBeVisible();
    await expect(rendered.locator('iframe, video')).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T2-BVA-11: bulletShape="none" on Project takeaways and Conclusion cards renders multi-line prose with zero bullet markers', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const edgeDoc = createR1EdgeCaseBetaDoc('assignment-dossier');

    await seedBetaDraftInBrowser(page, edgeDoc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    const noMediaCard = page.getByTestId(
      BETA_SELECTORS.rendered.projectCard('proj-no-media'),
    );
    const takeawayBlock = noMediaCard.locator('[data-bullet-shape="none"]');
    await expect(takeawayBlock).toBeVisible();
    const takeawayText = await takeawayBlock.innerText();
    expect(takeawayText).not.toMatch(/^[•—★✔◆■]/m);

    const conclusionNone = page
      .getByTestId(BETA_SELECTORS.studio.canvasSection('contact'))
      .locator('[data-bullet-shape="none"]');
    await expect(conclusionNone.first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T2-BVA-12: Empty Hero headline hides eyebrow pill and .hsw strip behaves cleanly on desktop and touch mobile', async ({
    page,
    browser,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const doc = createSampleBetaDoc();
    const originalHeadline =
      doc.base.sections.find((s) => s.type === 'hero')?.headline ?? '';
    doc.base.sections = doc.base.sections.map((sec) =>
      sec.type === 'hero' ? { ...sec, headline: '' } : sec,
    );

    await seedBetaDraftInBrowser(page, doc);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/beta/preview?template=assignment-dossier', {
      waitUntil: 'networkidle',
    });

    const heroSection = page.locator('#hero, [data-section-type="hero"]').first();
    await expect(heroSection).toBeVisible();
    await expect(heroSection).toContainText('Nguyễn Văn A');
    if (originalHeadline.trim()) {
      await expect(heroSection).not.toContainText(originalHeadline.trim());
    }
    const emptyEyebrows = await heroSection.evaluate((heroEl) => {
      const candidates = Array.from(
        heroEl.querySelectorAll<HTMLElement>('.chapter-eyebrow, [data-hero-eyebrow]'),
      );
      return candidates.filter((el) => el.innerText.trim() === '').length;
    });
    expect(emptyEyebrows).toBe(0);

    const hswStrip = page.getByTestId(
      BETA_SELECTORS.preview.sectionChipsContainer,
    );
    await expect(hswStrip).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Narrow desktop viewport (non-touch) triggers .hsw overflow so arrow buttons scroll track
    await page.setViewportSize({ width: 340, height: 800 });
    const hswTrack = hswStrip.locator('.hsw-track');
    const rightArrow = hswStrip.locator('.hsw-b.r');
    const leftArrow = hswStrip.locator('.hsw-b.l');
    const overflowsDesktop = await hswTrack.evaluate(
      (el) => el.scrollWidth > el.clientWidth + 1,
    );
    expect(overflowsDesktop).toBe(true);
    await expect(rightArrow).toBeVisible();
    await rightArrow.click();
    await expect
      .poll(() => hswTrack.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(0);
    await expect(leftArrow).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Touch mobile context (hasTouch: true -> @media (hover: none)) hides .hsw-b arrow buttons
    const touchContext = await browser.newContext({
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    try {
      const touchPage = await touchContext.newPage();
      await installR3WriteGuard(touchPage);
      await touchPage.goto('/beta', { waitUntil: 'networkidle' });
      await seedBetaDraftInBrowser(touchPage, doc);
      await touchPage.goto('/beta/preview?template=assignment-dossier', {
        waitUntil: 'networkidle',
      });

      const touchHsw = touchPage.getByTestId(
        BETA_SELECTORS.preview.sectionChipsContainer,
      );
      await expect(touchHsw).toBeVisible();
      const touchArrows = touchHsw.locator('.hsw-b');
      const arrowCount = await touchArrows.count();
      for (let i = 0; i < arrowCount; i += 1) {
        await expect(touchArrows.nth(i)).toBeHidden();
      }
      await assertNoHorizontalOverflow(touchPage);
    } finally {
      await touchContext.close();
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T2-BVA-13: Image src XSS payloads (hero.avatar.url, project.media[].url, backgroundIllustration.customUrl) are sanitized in HTML and ZIP exports', async ({
    page,
  }) => {
    const imgXssDoc = createImageSrcXssDoc();
    let dialogTriggered = false;
    page.on('dialog', () => {
      dialogTriggered = true;
    });

    const { inlineHtml, inspected } = await runBetaExportViaTsx(imgXssDoc);
    expect(inlineHtml).not.toContain('javascript:');
    expect(inspected.indexHtml).not.toContain('javascript:');
    const project1Html = inspected.projectPages['projects/project-1.html'];
    expect(project1Html).toBeTruthy();
    expect(project1Html).not.toContain('javascript:');

    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('img[src^="javascript:"]')).toHaveCount(0);

    expect(dialogTriggered).toBe(false);
    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
  });
});
