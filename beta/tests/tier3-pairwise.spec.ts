import { expect, test } from '@playwright/test';
import type { PortfolioSection } from '@beta/core/types';
import {
  BETA_LABELS,
  BETA_SELECTORS,
  getAllGalleryCardsLocator,
  getGalleryCardLocator,
} from './fixtures/beta-selectors';
import {
  assertNoHorizontalOverflow,
  attachErrorListeners,
  clearBetaStorage,
  mockDocxAndAiRoutes,
} from './fixtures/r3-isolation';
import {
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

test.describe('@beta-e2e @tier3 Tier 3 — Pairwise Cross-Feature Matrix', () => {
  test.beforeEach(async ({ page }) => {
    await mockDocxAndAiRoutes(page);
    await page.goto('/beta', { waitUntil: 'networkidle' });
    await clearBetaStorage(page);
  });

  test('T3-PW-01: Category(academic) × Layout(dossier) -> Preview(1440x900, Jump Chip #projects, Replay) -> Switch to swiss-casestudy preserving content', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const customDoc = createR1EdgeCaseBetaDoc('assignment-dossier');
    await seedBetaDraftInBrowser(page, customDoc);

    await page.goto('/beta', { waitUntil: 'networkidle' });
    await page
      .getByTestId(BETA_SELECTORS.gallery.categoryFilter('academic'))
      .click();
    await page
      .getByTestId(BETA_SELECTORS.gallery.layoutFilter('dossier'))
      .click();

    await expect(getAllGalleryCardsLocator(page)).toHaveCount(3);
    await getGalleryCardLocator(page, 'assignment-dossier')
      .getByTestId(BETA_SELECTORS.gallery.templatePreview('assignment-dossier'))
      .click();

    await expect(page).toHaveURL(/\/beta\/preview\?template=assignment-dossier/);
    await page
      .getByTestId(BETA_SELECTORS.preview.resolutionButton('1440x900'))
      .click();
    await page.getByTestId(BETA_SELECTORS.preview.replayButton).click();
    await page.getByTestId(BETA_SELECTORS.preview.sectionChip('projects')).click();

    await page.getByTestId(BETA_SELECTORS.preview.useInStudioButton).click();
    await expect(page).toHaveURL(/\/beta\/studio/);

    await page
      .getByTestId(BETA_SELECTORS.studio.openTemplatePicker)
      .click();
    await page
      .getByTestId(BETA_SELECTORS.gallery.templateUse('swiss-casestudy'))
      .click();

    await expect(
      page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot),
    ).toHaveAttribute('data-beta-archetype', 'swiss-casestudy');
    await expect(
      page.getByTestId(BETA_SELECTORS.landmarks.studioCanvas),
    ).toContainText('Kiểm nghiệm Dược phẩm');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T3-PW-02: medical-ruby (Original Temp) + docxUrl + videoUrl + Conclusion(timeline, bulletShape=none) -> Offline ZIP parity', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const medDoc = createR1EdgeCaseBetaDoc('medical-ruby');

    await seedBetaDraftInBrowser(page, medDoc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    await expect(root).toHaveAttribute('data-beta-archetype', 'medical-ruby');
    await expect(root).toHaveAttribute('data-base-template', 'medical-ruby');
    await expect(
      page.locator(BETA_SELECTORS.rendered.medicalRubyRibbon).first(),
    ).toBeVisible();

    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    assertZipContainsMotionAndR1(inspected, medDoc);
    expect(inspected.indexHtml).toContain('medical-ruby-hero');
    expect(inspected.indexHtml).toContain('data-conclusion-layout="timeline"');

    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('.medical-ruby-hero')).toBeVisible();
    await expect(
      page.locator(BETA_SELECTORS.rendered.medicalRubyRibbon).first(),
    ).toBeVisible();
    await expect(
      page.locator('a[href="https://example.com/assignments/bai-1-gmp.docx"]'),
    ).toBeVisible();
    await expect(page.locator('iframe')).toBeVisible();

    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T3-PW-03: assignment-dossier (#1) + 2 images + revealStyle="blur-fade" + transitionPreset="smooth-scroll" -> Offline ZIP assets', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    await page.setViewportSize({ width: 390, height: 844 });
    doc.motion = {
      revealStyle: 'blur-fade',
      staggerMs: 70,
      transitionPreset: 'smooth-scroll',
      cardElevation: true,
      enableReplay: true,
      enableHswControls: true,
    };

    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    await expect(root).toHaveAttribute(
      'data-beta-archetype',
      'assignment-dossier',
    );
    const projectSection = doc.base.sections.find(
      (section) => section.type === 'projects',
    );
    if (projectSection?.type === 'projects') {
      await expect(root).toContainText(projectSection.projects[0].title);
    }
    await assertNoHorizontalOverflow(page);

    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    assertZipContainsMotionAndR1(inspected, doc, { strictMotionAssets: true });

    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('body')).toHaveAttribute(
      'data-beta-archetype',
      'assignment-dossier',
    );
    await expect(page.locator('body')).toHaveAttribute(
      'data-reveal-style',
      'blur-fade',
    );

    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T3-PW-04: study-scrapbook (#2) + 0-media project + Conclusion(masonry, bulletShape=none) + Mobile 390x844 0px overflow', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const doc = createR1EdgeCaseBetaDoc('study-scrapbook');
    doc.base.sections = doc.base.sections.map((sec): PortfolioSection =>
      sec.type === 'contact' && sec.conclusion
        ? { ...sec, conclusion: { ...sec.conclusion, layout: 'masonry' as const } }
        : sec,
    );

    await page.setViewportSize({ width: 390, height: 844 });
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    const noMediaCard = page.getByTestId(
      BETA_SELECTORS.rendered.projectCard('proj-no-media'),
    );
    await expect(noMediaCard).toHaveAttribute('data-has-media', 'false');
    await expect(noMediaCard).not.toContainText('Chưa có hình ảnh');
    await expect(
      page.locator('[data-conclusion-layout="masonry"]').first(),
    ).toBeVisible();
    const summaryRatio = await noMediaCard.evaluate((card) => {
      const cardRect = card.getBoundingClientRect();
      const cs = getComputedStyle(card);
      const padX =
        parseFloat(cs.paddingLeft || '0') + parseFloat(cs.paddingRight || '0');
      const innerWidth = Math.max(1, cardRect.width - padX);
      const summaryP = card.querySelector('p');
      return summaryP ? summaryP.getBoundingClientRect().width / innerWidth : 0;
    });
    expect(summaryRatio).toBeGreaterThanOrEqual(0.9);
    await assertNoHorizontalOverflow(page);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T3-PW-05: swiss-casestudy (#3) + showPromptComparison + .mp4 video + staggerMs=150 + slide-deck + offline project page nav', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const doc = createSampleBetaDoc({ betaArchetype: 'swiss-casestudy' });
    await page.setViewportSize({ width: 390, height: 844 });
    doc.motion = {
      ...doc.motion,
      staggerMs: 150,
      transitionPreset: 'slide-deck',
    };
    doc.base.sections = doc.base.sections.map((sec): PortfolioSection =>
      sec.type === 'projects'
        ? {
            ...sec,
            projects: sec.projects.map((p, idx) =>
              idx === 0
                ? {
                    ...p,
                    mediaType: 'video' as const,
                    videoUrl: 'https://example.com/demo-bai-1.mp4',
                    showPromptComparison: true,
                    promptComparison: {
                      initialPrompt: 'Prompt ban đầu',
                      improvedPrompt: 'Prompt cải tiến',
                      aiOutput: 'Kết quả AI mẫu',
                    },
                  }
                : p,
            ),
          }
        : sec,
    );

    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    await expect(root).toHaveAttribute(
      'data-beta-archetype',
      'swiss-casestudy',
    );
    await expect(root).toContainText('Prompt cải tiến');
    await assertNoHorizontalOverflow(page);

    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    assertZipContainsMotionAndR1(inspected, doc, { strictMotionAssets: true });
    expect(inspected.indexHtml).toContain('<video');
    expect(inspected.indexHtml).toContain('Prompt cải tiến');

    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    const offlineDelays = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('[data-beta-reveal]')).map(
        (el) => el.style.getPropertyValue('--beta-reveal-delay').trim(),
      ),
    );
    expect(offlineDelays).toContain('150ms');

    await page.goto('https://beta-offline.internal/projects/project-1.html', {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('video')).toBeVisible();
    await page.locator('a', { hasText: 'Bài tiếp theo' }).click();
    await expect(page).toHaveURL(/project-2\.html/);

    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T3-PW-06: academic-bento (#4) + About(showAvatar=false) + Skills(cardColumns=4, cardAlign=center) + 1920x1080 preset', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const doc = createSampleBetaDoc({ betaArchetype: 'academic-bento' });
    await page.setViewportSize({ width: 390, height: 844 });
    doc.base.sections = doc.base.sections.map((sec): PortfolioSection => {
      if (sec.type === 'about') return { ...sec, showAvatar: false };
      if (sec.type === 'skills') {
        return { ...sec, cardColumns: 4, cardAlign: 'center' as const };
      }
      return sec;
    });

    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/preview?template=academic-bento', {
      waitUntil: 'networkidle',
    });
    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    await expect(root).toHaveAttribute('data-beta-archetype', 'academic-bento');
    const ownerName = doc.base.profileOwner?.fullName;
    expect(ownerName).toBeTruthy();
    if (ownerName) await expect(root).toContainText(ownerName);
    await assertNoHorizontalOverflow(page);
    await page
      .getByTestId(BETA_SELECTORS.preview.resolutionButton('1920x1080'))
      .click();
    await expect(
      page.getByTestId(BETA_SELECTORS.preview.frame),
    ).toHaveAttribute('data-resolution-preset', '1920x1080');
    await expect(
      page.locator('[data-section-type="about"] img'),
    ).toHaveCount(0);

    const skillsSection = root
      .locator('[data-section-type="skills"], #skills')
      .first();
    await expect(skillsSection).toBeVisible();
    await expect
      .poll(() =>
        skillsSection.evaluate((sec) => {
          const html = sec.outerHTML;
          const hasCols4 =
            sec.getAttribute('data-skills-columns') === '4' ||
            Boolean(sec.querySelector('[data-skills-columns="4"]')) ||
            html.includes('lg:grid-cols-4');
          const hasAlignCenter =
            sec.getAttribute('data-skills-align') === 'center' ||
            Boolean(sec.querySelector('[data-skills-align="center"]')) ||
            Boolean(
              Array.from(sec.querySelectorAll<HTMLElement>('*')).find(
                (el) =>
                  el.style.justifySelf === 'center' ||
                  el.style.margin === '0px auto' ||
                  el.style.margin === '0 auto',
              ),
            );
          return hasCols4 && hasAlignCenter;
        }),
      )
      .toBe(true);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T3-PW-07: editorial-magazine (#5) + takeawayBulletShape="star" + mediaPosition="top" + 3 links + 1280x800 ZIP parity', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const doc = createR1EdgeCaseBetaDoc('editorial-magazine');
    await page.setViewportSize({ width: 390, height: 844 });
    doc.base.sections = doc.base.sections.map((sec): PortfolioSection =>
      sec.type === 'projects'
        ? {
            ...sec,
            projects: sec.projects.map((p) => ({
              ...p,
              takeawayBulletShape: 'star' as const,
              mediaPosition: 'top' as const,
            })),
          }
        : sec,
    );

    await page.setViewportSize({ width: 1280, height: 800 });
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await expect(
      page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot),
    ).toHaveAttribute('data-beta-archetype', 'editorial-magazine');
    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    await expect(root).toContainText(
      'Bài 1: Kiểm nghiệm Dược phẩm & Video Thực hành GMP',
    );
    await assertNoHorizontalOverflow(page);

    const topMediaCard = page.getByTestId(
      BETA_SELECTORS.rendered.projectCard('proj-video-docx'),
    );
    await expect
      .poll(() =>
        topMediaCard.evaluate((card) => {
          const attr =
            card.getAttribute('data-project-media-position') ||
            card
              .querySelector('[data-project-media-position]')
              ?.getAttribute('data-project-media-position');
          if (attr === 'top') return true;
          const media = card.querySelector('iframe, video, img');
          const text = card.querySelector('p');
          if (!media || !text) return false;
          return (
            media.getBoundingClientRect().top <= text.getBoundingClientRect().top
          );
        }),
      )
      .toBe(true);

    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    assertZipContainsMotionAndR1(inspected, doc, { strictMotionAssets: true });
    expect(inspected.indexHtml).toContain('data-bullet-shape="star"');
    expect(inspected.indexHtml).toContain('Phụ lục số liệu');
    expect(inspected.indexHtml).toContain('Slide thuyết trình');
    expect(inspected.indexHtml).toContain('Tài liệu tham khảo');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T3-PW-08: academic-print-cv (#6) + Conclusion(compact, bulletShape=none) + docxUrl + prefers-reduced-motion', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const doc = createR1EdgeCaseBetaDoc('academic-print-cv');
    await page.setViewportSize({ width: 390, height: 844 });
    doc.base.sections = doc.base.sections.map((sec): PortfolioSection =>
      sec.type === 'contact' && sec.conclusion
        ? { ...sec, conclusion: { ...sec.conclusion, layout: 'compact' as const } }
        : sec,
    );

    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    await expect(root).toHaveAttribute(
      'data-beta-archetype',
      'academic-print-cv',
    );
    await expect(root).toContainText(
      'Bài 1: Kiểm nghiệm Dược phẩm & Video Thực hành GMP',
    );
    await assertNoHorizontalOverflow(page);

    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    assertZipContainsMotionAndR1(inspected, doc, { strictMotionAssets: true });
    expect(inspected.indexHtml).toContain(
      'data-beta-archetype="academic-print-cv"',
    );
    expect(inspected.indexHtml).toContain('data-conclusion-layout="compact"');
    expect(inspected.indexHtml).toContain('no-print');
    expect(inspected.stylesCss).toContain('@media print');
    expect(inspected.stylesCss).toContain('.no-print');
    expect(inspected.projectPages['projects/project-1.html']).toBeTruthy();

    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    const revealOpacity = await page
      .locator('[data-beta-reveal]')
      .first()
      .evaluate((el) => Number(getComputedStyle(el).opacity));
    expect(revealOpacity).toBe(1);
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

  test('T3-PW-09: Gallery creative filter -> Preview circular Prev/Next cycling -> Use in Studio preserves profileOwner & courseInfo', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const customDoc = createSampleBetaDoc({
      studentName: 'Đặng Ngọc Bích',
      betaArchetype: 'study-scrapbook',
    });
    await seedBetaDraftInBrowser(page, customDoc);

    await page.goto('/beta', { waitUntil: 'networkidle' });
    await page
      .getByTestId(BETA_SELECTORS.gallery.categoryFilter('creative'))
      .click();
    await expect(getAllGalleryCardsLocator(page)).toHaveCount(12);

    await getGalleryCardLocator(page, 'study-scrapbook')
      .getByTestId(BETA_SELECTORS.gallery.templatePreview('study-scrapbook'))
      .click();

    await page.getByTestId(BETA_SELECTORS.preview.nextTemplateButton).click();
    await expect(page.getByTestId(BETA_SELECTORS.preview.frame)).toHaveAttribute(
      'data-beta-archetype',
      'swiss-casestudy',
    );
    await page.getByTestId(BETA_SELECTORS.preview.useInStudioButton).click();

    await expect(page).toHaveURL(/\/beta\/studio/);
    await expect(
      page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot),
    ).toHaveAttribute('data-beta-archetype', 'swiss-casestudy');
    await expect(
      page.getByTestId(BETA_SELECTORS.landmarks.studioCanvas),
    ).toContainText('Đặng Ngọc Bích');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T3-PW-10: pedagogical-mauve -> Multi-DOCX intake -> Non-destructive switch to study-scrapbook -> Offline ZIP manifest preserves order & courseInfo', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/create', { waitUntil: 'networkidle' });
    await page
      .getByTestId(BETA_SELECTORS.create.templateOption('pedagogical-mauve'))
      .click();
    await page.getByTestId(BETA_SELECTORS.create.nextStep).click();
    await page.getByTestId(BETA_SELECTORS.create.intakeMultiple).click();
    await page.getByTestId(BETA_SELECTORS.create.docxInput).setInputFiles([
      {
        name: 'Bai_01_Ho_So_Thuc_Hanh.docx',
        mimeType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        buffer: Buffer.from('PK\x03\x04f1'),
      },
      {
        name: 'Bai_02_Phan_Tich_Ca_Lam_Sang.docx',
        mimeType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        buffer: Buffer.from('PK\x03\x04f2'),
      },
    ]);
    await page
      .getByTestId(BETA_SELECTORS.create.instructorName)
      .fill('ThS. Võ Minh Tâm');
    await page.getByTestId(BETA_SELECTORS.create.importSubmit).click();
    await page.getByTestId(BETA_SELECTORS.create.openStudio).click();

    await page
      .getByTestId(BETA_SELECTORS.studio.openTemplatePicker)
      .click();
    await page
      .getByTestId(BETA_SELECTORS.gallery.templateUse('study-scrapbook'))
      .click();

    const zipBuf = await downloadStudioZipBuffer(
      page,
      BETA_SELECTORS.studio.exportZip,
    );
    const inspected = await inspectBetaZipBuffer(zipBuf);
    expect(inspected.indexHtml).toContain(
      'data-beta-archetype="study-scrapbook"',
    );
    const projectsSec = inspected.manifest.document.sections.find(
      (s) => s.type === 'projects',
    );
    expect(projectsSec?.type).toBe('projects');
    if (projectsSec?.type === 'projects') {
      expect(projectsSec.projects.length).toBeGreaterThanOrEqual(2);
      expect(projectsSec.projects[0].title).toContain('GMP/GSP');
      expect(projectsSec.projects[1].title).toContain('tương tác thuốc');
    }
    const contactSec = inspected.manifest.document.sections.find(
      (s) => s.type === 'contact',
    );
    expect(contactSec?.type).toBe('contact');
    if (contactSec?.type === 'contact') {
      expect(contactSec.courseInfo?.instructorName).toBe('ThS. Võ Minh Tâm');
    }
    expect(inspected.projectPages['projects/project-1.html']).toContain(
      'GMP/GSP',
    );
    expect(inspected.projectPages['projects/project-2.html']).toContain(
      'tương tác thuốc',
    );

    expect(BETA_LABELS.useTemplate).toBe('Dùng mẫu này');
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
