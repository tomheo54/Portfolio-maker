import { expect, test } from '@playwright/test';
import type { PortfolioSection } from '@beta/core/types';
import {
  BETA_SELECTORS,
  getGalleryCardLocator,
} from './fixtures/beta-selectors';
import {
  assertBetaStorageIsolated,
  assertNoHorizontalOverflow,
  attachErrorListeners,
  clearBetaStorage,
  mockDocxAndAiRoutes,
} from './fixtures/r3-isolation';
import {
  createInf2501SixChapterDoc,
  createR1EdgeCaseBetaDoc,
  createSampleBetaDoc,
  seedBetaDraftInBrowser,
} from './fixtures/sample-docs';
import {
  assertZipContainsMotionAndR1,
  downloadStudioZipBuffer,
  inspectBetaZipBuffer,
  mountOfflineBetaZip,
} from './fixtures/zip-inspector';

test.describe('@beta-e2e @tier4 Tier 4 — Realistic Student Assignment Workloads', () => {
  test.beforeEach(async ({ page }) => {
    await mockDocxAndAiRoutes(page);
    await page.goto('/beta', { waitUntil: 'networkidle' });
    await clearBetaStorage(page);
  });

  test('T4-E2E-01: Pharmacy Student (medical-ruby -> assignment-dossier) Clinical & GMP Portfolio PHARM301', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta', { waitUntil: 'networkidle' });
    await page
      .getByTestId(BETA_SELECTORS.gallery.categoryFilter('medical'))
      .click();
    await getGalleryCardLocator(page, 'medical-ruby')
      .getByTestId(BETA_SELECTORS.gallery.templatePreview('medical-ruby'))
      .click();

    await page
      .getByTestId(BETA_SELECTORS.preview.resolutionButton('1440x900'))
      .click();
    await assertNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto('/beta/create', { waitUntil: 'networkidle' });
    await page
      .getByTestId(BETA_SELECTORS.create.templateOption('medical-ruby'))
      .click();
    await page.getByTestId(BETA_SELECTORS.create.nextStep).click();
    await page.getByTestId(BETA_SELECTORS.create.intakeMultiple).click();
    await page.getByTestId(BETA_SELECTORS.create.docxInput).setInputFiles([
      {
        name: 'Bai_01_Ho_So_Thuc_Hanh.docx',
        mimeType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        buffer: Buffer.from('PK\x03\x04gmp1'),
      },
      {
        name: 'Bai_02_Phan_Tich_Ca_Lam_Sang.docx',
        mimeType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        buffer: Buffer.from('PK\x03\x04gmp2'),
      },
    ]);
    await page.getByTestId(BETA_SELECTORS.create.courseCode).fill('PHARM301');
    await page
      .getByTestId(BETA_SELECTORS.create.instructorName)
      .fill('PGS.TS. Trần Minh Dược');
    await page.getByTestId(BETA_SELECTORS.create.importSubmit).click();
    await page.getByTestId(BETA_SELECTORS.create.openStudio).click();

    await expect(
      page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot),
    ).toHaveAttribute('data-beta-archetype', 'medical-ruby');

    await page
      .getByTestId(BETA_SELECTORS.studio.openTemplatePicker)
      .click();
    await page
      .getByTestId(BETA_SELECTORS.gallery.templateUse('assignment-dossier'))
      .click();
    await expect(
      page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot),
    ).toHaveAttribute('data-beta-archetype', 'assignment-dossier');

    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    await expect(
      page.getByTestId(BETA_SELECTORS.rendered.rubricCourseFooter),
    ).toContainText('PHARM301');

    await assertBetaStorageIsolated(page);
    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T4-E2E-02: Pedagogy Student (pedagogical-mauve -> study-scrapbook) Lesson Plan, About swap, Conclusion prose & mobile reload recovery', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta', { waitUntil: 'networkidle' });
    await seedBetaDraftInBrowser(
      page,
      createSampleBetaDoc({
        slug: 'pedagogy-archive',
        betaArchetype: 'pedagogical-mauve',
        studentName: 'Bản nháp Sư phạm Cũ',
      }),
      'draft-pedagogy-archive',
      'Bản nháp Sư phạm Cũ',
    );

    await page
      .getByTestId(BETA_SELECTORS.gallery.categoryFilter('education'))
      .click();
    await getGalleryCardLocator(page, 'pedagogical-mauve')
      .getByTestId(BETA_SELECTORS.gallery.templateUse('pedagogical-mauve'))
      .click();

    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.aboutSwapMedia)
      .click();
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.aboutShowAvatar)
      .uncheck();

    await page
      .getByTestId(BETA_SELECTORS.studio.canvasSection('contact'))
      .click();
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.conclusionBulletShape(0))
      .selectOption('none');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.conclusionBullets(0))
      .fill('Phản tư giáo án 1\nPhản tư giáo án 2\nPhản tư giáo án 3');

    await page
      .getByTestId(BETA_SELECTORS.studio.openTemplatePicker)
      .click();
    await page
      .getByTestId(BETA_SELECTORS.gallery.templateUse('study-scrapbook'))
      .click();

    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    await expect(
      page.getByTestId(BETA_SELECTORS.studio.autosaveStatus),
    ).toHaveAttribute('data-status', 'saved');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(
      page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot),
    ).toHaveAttribute('data-beta-archetype', 'study-scrapbook');
    await expect(
      page.getByTestId(BETA_SELECTORS.landmarks.studioCanvas),
    ).toContainText('Phản tư giáo án 1');
    await assertNoHorizontalOverflow(page);

    // Exercise UI draft history modal/drawer (`draftHistory`, `draftItem`, `draftDelete`)
    await page.getByTestId(BETA_SELECTORS.studio.draftHistory).click();
    const archiveItem = page.getByTestId(
      BETA_SELECTORS.studio.draftItem('draft-pedagogy-archive'),
    );
    await expect(archiveItem).toBeVisible();
    await page
      .getByTestId(BETA_SELECTORS.studio.draftDelete('draft-pedagogy-archive'))
      .click();
    await expect(archiveItem).toHaveCount(0);
    const remainingItem = page.locator('[data-testid^="beta-studio-draft-item-"]').first();
    await expect(remainingItem).toBeVisible();
    await remainingItem.click();
    await expect(
      page.getByTestId(BETA_SELECTORS.landmarks.studioCanvas),
    ).toContainText('Phản tư giáo án 1');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T4-E2E-03: AI & Software Student (swiss-casestudy) Prompt Engineering Case Studies with partial DOCX & no-media full-width', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/create', { waitUntil: 'networkidle' });
    await page
      .getByTestId(BETA_SELECTORS.create.templateOption('swiss-casestudy'))
      .click();
    await page.getByTestId(BETA_SELECTORS.create.nextStep).click();
    await page.getByTestId(BETA_SELECTORS.create.intakeSingle).click();
    await page.getByTestId(BETA_SELECTORS.create.useSampleDocx).click();

    await page
      .getByTestId(BETA_SELECTORS.create.detectedAssignment(0))
      .locator('input[type="checkbox"]')
      .uncheck();
    await page.getByTestId(BETA_SELECTORS.create.importSubmit).click();
    await page.getByTestId(BETA_SELECTORS.create.openStudio).click();

    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('skills')).click();
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.skillsColumns)
      .selectOption('3');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.revealStyle)
      .selectOption('slide-up');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.transitionPreset)
      .selectOption('slide-deck');

    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    await expect(
      page.getByTestId(BETA_SELECTORS.studio.autosaveStatus),
    ).toHaveAttribute('data-status', 'saved');

    await page.goto('/beta/preview?template=swiss-casestudy', {
      waitUntil: 'networkidle',
    });
    const previewFrame = page.getByTestId(BETA_SELECTORS.preview.frame);
    await expect(previewFrame).toHaveAttribute(
      'data-beta-archetype',
      'swiss-casestudy',
    );
    await expect(previewFrame).toHaveAttribute(
      'data-transition-preset',
      'slide-deck',
    );
    const previewRoot = page.getByTestId(
      BETA_SELECTORS.rendered.portfolioRoot,
    );
    await expect(previewRoot).toHaveAttribute('data-reveal-style', 'slide-up');
    await expect(previewRoot).toHaveAttribute(
      'data-transition-preset',
      'slide-deck',
    );
    await expect
      .poll(() =>
        page
          .locator('[data-section-type="skills"], #skills')
          .first()
          .evaluate(
            (sec) =>
              sec.getAttribute('data-skills-columns') === '3' ||
              Boolean(sec.querySelector('[data-skills-columns="3"]')) ||
              sec.outerHTML.includes('lg:grid-cols-3'),
          ),
      )
      .toBe(true);

    await page
      .getByTestId(BETA_SELECTORS.preview.resolutionButton('1280x800'))
      .click();
    await page.getByTestId(BETA_SELECTORS.preview.sectionChip('projects')).click();
    await page.getByTestId(BETA_SELECTORS.preview.replayButton).click();

    await expect(
      page.locator('[data-has-media="false"]').first(),
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T4-E2E-04: INF2501 Digital Literacy Student (academic-bento) 6-Chapter Course Portfolio with Undo/Redo & offline project pages', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const sixChapterDoc = createInf2501SixChapterDoc({
      betaArchetype: 'academic-bento',
      studentName: 'Trần Hoàng Minh',
      studentId: '25019988',
      studentClass: 'K19-CNTT02',
    });

    await seedBetaDraftInBrowser(page, sixChapterDoc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await page.getByTestId(BETA_SELECTORS.studio.canvasProject('proj-1')).click();
    const docxLabelInput = page.getByTestId(
      BETA_SELECTORS.studio.inspector.projectDocxLabel,
    );
    const initialLabel = await docxLabelInput.inputValue();
    await docxLabelInput.fill('DOCX Chương 1 Đã sửa');
    await expect(docxLabelInput).toHaveValue('DOCX Chương 1 Đã sửa');

    await page.getByTestId(BETA_SELECTORS.studio.undo).click();
    await expect(docxLabelInput).toHaveValue(initialLabel);

    await page.getByTestId(BETA_SELECTORS.studio.redo).click();
    await expect(docxLabelInput).toHaveValue('DOCX Chương 1 Đã sửa');

    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    expect(inspected.projectPages['projects/project-1.html']).toBeTruthy();
    expect(inspected.projectPages['projects/project-2.html']).toBeTruthy();
    expect(inspected.indexHtml).toContain('25019988');
    expect(inspected.indexHtml).toContain('DOCX Chương 1 Đã sửa');

    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/projects/project-1.html', {
      waitUntil: 'networkidle',
    });
    await page.locator('a', { hasText: 'Bài tiếp theo' }).click();
    await expect(page).toHaveURL(/project-2\.html/);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    await expect(
      page.getByTestId(BETA_SELECTORS.rendered.rubricCourseFooter),
    ).toContainText('INF2501');

    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T4-E2E-05: Media & Literature Student (editorial-magazine) Multimedia Essay with videoUrl, 3 links, diamond bullets & fade-morph', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const doc = createR1EdgeCaseBetaDoc('editorial-magazine');
    doc.motion.transitionPreset = 'fade-morph';
    doc.base.sections = doc.base.sections.map((sec): PortfolioSection =>
      sec.type === 'hero'
        ? { ...sec, headline: 'Tiểu luận Đa phương tiện 2026' }
        : sec,
    );

    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/preview?template=editorial-magazine', {
      waitUntil: 'networkidle',
    });
    await page.getByTestId(BETA_SELECTORS.preview.deviceButton('tablet')).click();
    await assertNoHorizontalOverflow(page);
    await page.getByTestId(BETA_SELECTORS.preview.deviceButton('mobile')).click();
    await assertNoHorizontalOverflow(page);

    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    assertZipContainsMotionAndR1(inspected, doc, { strictMotionAssets: true });
    expect(inspected.indexHtml).toContain('Tiểu luận Đa phương tiện 2026');
    expect(inspected.indexHtml).toContain('data-bullet-shape="diamond"');
    expect(inspected.indexHtml).toContain('<iframe');
    expect(inspected.indexHtml).toContain('Phụ lục số liệu');
    expect(inspected.indexHtml).toContain('Slide thuyết trình');
    expect(inspected.indexHtml).toContain('Tài liệu tham khảo');

    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('body')).toHaveAttribute(
      'data-transition-preset',
      'fade-morph',
    );
    await expect(page.locator('iframe').first()).toBeVisible();
    await expect(page.locator('a', { hasText: 'Phụ lục số liệu' })).toBeVisible();
    await expect(
      page.locator('a', { hasText: 'Slide thuyết trình' }),
    ).toBeVisible();
    await expect(
      page.locator('a', { hasText: 'Tài liệu tham khảo' }),
    ).toBeVisible();

    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T4-E2E-06: Capstone Print Submission (academic-print-cv) A4 Dossier with reduced-motion, 1440x900 & 390x844 overflow, and offline ZIP', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const doc = createSampleBetaDoc({ betaArchetype: 'academic-print-cv' });
    doc.base.sections = doc.base.sections.map((sec): PortfolioSection => {
      if (sec.type === 'projects') {
        return {
          ...sec,
          projects: sec.projects.slice(0, 2).map((p) => ({
            ...p,
            takeawayBulletShape: 'none' as const,
            docxUrl: 'https://example.com/capstone.docx',
          })),
        };
      }
      return sec;
    });

    await seedBetaDraftInBrowser(page, doc);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/beta/preview?template=academic-print-cv', {
      waitUntil: 'networkidle',
    });
    await assertNoHorizontalOverflow(page);

    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);

    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    assertZipContainsMotionAndR1(inspected, doc, { strictMotionAssets: true });
    expect(inspected.indexHtml).toContain('no-print');
    expect(inspected.stylesCss).toContain('@media print');
    expect(inspected.stylesCss).toContain('.no-print');
    expect(inspected.manifest.format).toBe('ai-portfolio-factory');
    expect(inspected.projectPages['projects/project-1.html']).toBeTruthy();

    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('#hero')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.goto('https://beta-offline.internal/projects/project-1.html', {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('h1')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
