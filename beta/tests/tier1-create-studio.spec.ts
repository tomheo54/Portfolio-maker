import { expect, test } from '@playwright/test';
import {
  BETA_LABELS,
  BETA_SELECTORS,
} from './fixtures/beta-selectors';
import {
  assertBetaStorageIsolated,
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
  inspectBetaZipBuffer,
  mountOfflineBetaZip,
} from './fixtures/zip-inspector';

test.describe('@beta-e2e @tier1 Tier 1 — Guided Creation Wizard & Split-Screen Studio', () => {
  test.beforeEach(async ({ page }) => {
    await mockDocxAndAiRoutes(page);
    await page.goto('/beta/create', { waitUntil: 'networkidle' });
    await clearBetaStorage(page);
  });

  test('T1-CRT-01: Step 1 displays template selection synced with gallery and lets user switch template before Step 2', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/create', { waitUntil: 'networkidle' });
    await expect(page.getByTestId(BETA_SELECTORS.landmarks.createWizard)).toBeVisible();
    await expect(page.getByTestId(BETA_SELECTORS.create.step(1))).toBeVisible();

    const targetOption = page.getByTestId(
      BETA_SELECTORS.create.templateOption('swiss-casestudy'),
    );
    await targetOption.click();
    await expect(targetOption).toHaveAttribute('aria-pressed', 'true');

    await page.getByTestId(BETA_SELECTORS.create.nextStep).click();
    await expect(page.getByTestId(BETA_SELECTORS.create.step(2))).toBeVisible();

    await page.getByTestId(BETA_SELECTORS.create.prevStep).click();
    await expect(page.getByTestId(BETA_SELECTORS.create.step(1))).toBeVisible();
    await expect(targetOption).toHaveAttribute('aria-pressed', 'true');

    await page.getByTestId(BETA_SELECTORS.create.nextStep).click();
    await expect(page.getByTestId(BETA_SELECTORS.create.step(2))).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-CRT-02: Step 2 supports single DOCX mode (bai-headings), lists detected assignments, and allows partial selection', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/create', { waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.create.nextStep).click();

    await page.getByTestId(BETA_SELECTORS.create.intakeSingle).click();
    await page.getByTestId(BETA_SELECTORS.create.docxInput).setInputFiles({
      name: 'INF2501_TongHop_3Bai.docx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from('PK\x03\x04mock-docx-content'),
    });

    await expect(
      page.getByTestId(BETA_SELECTORS.create.detectedAssignment(0)),
    ).toBeVisible();
    await expect(
      page.getByTestId(BETA_SELECTORS.create.detectedAssignment(1)),
    ).toBeVisible();
    await expect(
      page.getByTestId(BETA_SELECTORS.create.detectedAssignment(2)),
    ).toBeVisible();

    // Deselect middle assignment so only 2/3 get summarized
    await page
      .getByTestId(BETA_SELECTORS.create.detectedAssignment(1))
      .locator('input[type="checkbox"]')
      .uncheck();

    await page.getByTestId(BETA_SELECTORS.create.importSubmit).click();
    await expect(page.getByTestId(BETA_SELECTORS.create.step(3))).toBeVisible();
    await expect(
      page.getByTestId(BETA_SELECTORS.create.summaryStatus),
    ).toContainText('2');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-CRT-03: Step 2 supports multiple DOCX mode (whole-file) and captures full course/student metadata', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/create', { waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.create.nextStep).click();

    await page.getByTestId(BETA_SELECTORS.create.intakeMultiple).click();
    await page.getByTestId(BETA_SELECTORS.create.docxInput).setInputFiles([
      {
        name: 'Bai_01_Ho_So_Thuc_Hanh.docx',
        mimeType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        buffer: Buffer.from('PK\x03\x04file1'),
      },
      {
        name: 'Bai_02_Phan_Tich_Ca_Lam_Sang.docx',
        mimeType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        buffer: Buffer.from('PK\x03\x04file2'),
      },
    ]);

    await expect(
      page.getByTestId(BETA_SELECTORS.create.detectedAssignment(0)),
    ).toContainText('Bai_01_Ho_So_Thuc_Hanh.docx');
    await expect(
      page.getByTestId(BETA_SELECTORS.create.detectedAssignment(1)),
    ).toContainText('Bai_02_Phan_Tich_Ca_Lam_Sang.docx');

    await page
      .getByTestId(BETA_SELECTORS.create.studentName)
      .fill('Nguyễn Hoàng Nam');
    await page.getByTestId(BETA_SELECTORS.create.studentId).fill('25014455');
    await page
      .getByTestId(BETA_SELECTORS.create.studentClass)
      .fill('K19-DUOC01');
    await page.getByTestId(BETA_SELECTORS.create.courseCode).fill('PHARM301');
    await page
      .getByTestId(BETA_SELECTORS.create.courseName)
      .fill('Thực hành Dược lâm sàng');
    await page
      .getByTestId(BETA_SELECTORS.create.instructorName)
      .fill('PGS.TS. Lê Thị Lan');
    await page
      .getByTestId(BETA_SELECTORS.create.institution)
      .fill('Đại học Y Dược');

    await page.getByTestId(BETA_SELECTORS.create.importSubmit).click();
    await expect(page.getByTestId(BETA_SELECTORS.create.step(3))).toBeVisible();
    await expect(
      page.getByTestId(BETA_SELECTORS.create.summaryStatus),
    ).toContainText('Nguyễn Hoàng Nam');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-CRT-04: Non-destructive DOCX ingestion preserves chosen betaArchetype and theme palette when preserve-theme is checked', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/create', { waitUntil: 'networkidle' });
    await page
      .getByTestId(BETA_SELECTORS.create.templateOption('medical-ruby'))
      .click();
    await page.getByTestId(BETA_SELECTORS.create.nextStep).click();

    const preserveToggle = page.getByTestId(
      BETA_SELECTORS.create.preserveThemeToggle,
    );
    await expect(preserveToggle).toBeChecked();

    await page.getByTestId(BETA_SELECTORS.create.useSampleDocx).click();
    await page.getByTestId(BETA_SELECTORS.create.importSubmit).click();
    await page.getByTestId(BETA_SELECTORS.create.openStudio).click();

    await expect(page).toHaveURL(/\/beta\/studio/);
    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    await expect(root).toHaveAttribute('data-beta-archetype', 'medical-ruby');
    await expect(root).toHaveAttribute('data-base-template', 'medical-ruby');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-CRT-05: Step 3 transitions to /beta/studio with imported assignments rendered on Canvas and saved in portfolio_v2_beta_drafts_db', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/beta/create', { waitUntil: 'networkidle' });
    await page
      .getByTestId(BETA_SELECTORS.create.templateOption('academic-bento'))
      .click();
    await page.getByTestId(BETA_SELECTORS.create.nextStep).click();
    await page.getByTestId(BETA_SELECTORS.create.useSampleDocx).click();
    await page.getByTestId(BETA_SELECTORS.create.importSubmit).click();
    await page.getByTestId(BETA_SELECTORS.create.openStudio).click();

    await expect(page).toHaveURL(/\/beta\/studio/);
    await expect(
      page.getByTestId(BETA_SELECTORS.landmarks.studioCanvas),
    ).toContainText('Bài 1: Quản lý tệp tin số');

    const isolated = await assertBetaStorageIsolated(page);
    expect(isolated.betaDatabases).toContain('portfolio_v2_beta_drafts_db');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-STU-01: Split-screen Canvas-Inspector syncs section and project selection on click', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await seedBetaDraftInBrowser(page, createSampleBetaDoc());
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await expect(page.getByTestId(BETA_SELECTORS.landmarks.studio)).toBeVisible();

    const inspector = page.getByTestId(
      BETA_SELECTORS.landmarks.studioInspector,
    );

    for (const sectionType of ['hero', 'about', 'skills', 'projects', 'contact']) {
      await page
        .getByTestId(BETA_SELECTORS.studio.canvasSection(sectionType))
        .click();
      await expect(inspector).toHaveAttribute(
        'data-active-section',
        sectionType,
      );
    }

    await page.getByTestId(BETA_SELECTORS.studio.canvasProject('proj-1')).click();
    await expect(
      page.getByTestId(BETA_SELECTORS.landmarks.studioCanvas),
    ).toHaveAttribute('data-selected-project-id', 'proj-1');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-STU-02: Project R1 controls update docxUrl, docxLinkLabel, videoUrl, mediaType, mediaPosition, and extra links on Canvas', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await seedBetaDraftInBrowser(page, createSampleBetaDoc());
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await page.getByTestId(BETA_SELECTORS.studio.canvasProject('proj-1')).click();
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.projectMediaType)
      .selectOption('video');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.projectVideoUrl)
      .fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.projectDocxUrl)
      .fill('https://example.com/bai-tap-r1.docx');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.projectDocxLabel)
      .fill('Xem file DOCX');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.projectMediaPos)
      .selectOption('left');

    const inspector = page.getByTestId(
      BETA_SELECTORS.landmarks.studioInspector,
    );
    const urlInputsBefore = await inspector.locator('input[type="url"]').count();
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.projectAddLink)
      .click();
    await expect
      .poll(() => inspector.locator('input[type="url"]').count())
      .toBeGreaterThan(urlInputsBefore);
    const addedUrlInput = inspector.locator('input[type="url"]').last();
    await addedUrlInput.fill('https://example.com/extra-r1-link');

    const projCard = page.getByTestId(
      BETA_SELECTORS.rendered.projectCard('proj-1'),
    );
    await expect(projCard).toContainText('Xem file DOCX');
    await expect(
      projCard.locator('a[href="https://example.com/bai-tap-r1.docx"]'),
    ).toBeVisible();
    await expect(
      projCard.locator('a[href="https://example.com/extra-r1-link"]'),
    ).toBeVisible();
    const mediaEl = projCard.locator('iframe, video').first();
    await expect(mediaEl).toBeVisible();
    const mediaSrc = await mediaEl.getAttribute('src');
    expect(mediaSrc || '').toMatch(/dQw4w9WgXcQ/);
    await expect
      .poll(() =>
        projCard.evaluate((card) => {
          const attr =
            card.getAttribute('data-project-media-position') ||
            card
              .querySelector('[data-project-media-position]')
              ?.getAttribute('data-project-media-position');
          if (attr === 'left') return true;
          const media = card.querySelector('iframe, video');
          const text = card.querySelector('p');
          if (!media || !text) return false;
          return (
            media.getBoundingClientRect().left <=
            text.getBoundingClientRect().left
          );
        }),
      )
      .toBe(true);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-STU-03: About R1 controls support mediaPosition quick-swap and showAvatar toggle', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await seedBetaDraftInBrowser(page, createSampleBetaDoc());
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();
    const aboutSec = page.getByTestId(
      BETA_SELECTORS.studio.canvasSection('about'),
    );

    const avatarImg = aboutSec.locator('img').first();
    await expect(avatarImg).toBeVisible();
    const bioParagraph = aboutSec.locator('p').filter({ hasText: /.{20,}/ }).first();
    await expect(bioParagraph).toBeVisible();

    const imgBoxBefore = await avatarImg.boundingBox();
    const bioBoxBefore = await bioParagraph.boundingBox();
    expect(imgBoxBefore).not.toBeNull();
    expect(bioBoxBefore).not.toBeNull();
    const mediaWasLeftBefore = imgBoxBefore!.x < bioBoxBefore!.x;

    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.aboutSwapMedia)
      .click();

    await expect
      .poll(async () => {
        const imgAfter = await avatarImg.boundingBox();
        const bioAfter = await bioParagraph.boundingBox();
        if (!imgAfter || !bioAfter) return false;
        const mediaIsLeftAfter = imgAfter.x < bioAfter.x;
        return mediaIsLeftAfter !== mediaWasLeftBefore;
      })
      .toBe(true);

    const bioBoxBeforeHide = await bioParagraph.boundingBox();
    expect(bioBoxBeforeHide).not.toBeNull();

    const showAvatarToggle = page.getByTestId(
      BETA_SELECTORS.studio.inspector.aboutShowAvatar,
    );
    await showAvatarToggle.uncheck();
    await expect(showAvatarToggle).not.toBeChecked();
    await expect(aboutSec.locator('img')).toHaveCount(0);

    await expect
      .poll(async () => {
        const bioBoxAfterHide = await bioParagraph.boundingBox();
        return bioBoxAfterHide ? bioBoxAfterHide.width : 0;
      })
      .toBeGreaterThan(bioBoxBeforeHide!.width + 20);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-STU-04: Skills R1 controls update cardWidth, cardHeight, cardColumns, and cardAlign on Canvas', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await seedBetaDraftInBrowser(page, createSampleBetaDoc());
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('skills')).click();
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.skillsWidth)
      .fill('280px');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.skillsHeight)
      .fill('180px');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.skillsColumns)
      .selectOption('3');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.skillsAlign)
      .selectOption('center');

    const skillsSec = page.getByTestId(
      BETA_SELECTORS.studio.canvasSection('skills'),
    );
    await expect(skillsSec).toBeVisible();

    const assertSkillsRenderedStyles = async () => {
      await expect
        .poll(() =>
          skillsSec.evaluate((sec) => {
            const html = sec.outerHTML;
            const hasCols3 =
              sec.getAttribute('data-skills-columns') === '3' ||
              Boolean(sec.querySelector('[data-skills-columns="3"]')) ||
              html.includes('lg:grid-cols-3');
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
            const sizedCard = Array.from(
              sec.querySelectorAll<HTMLElement>('*'),
            ).find((el) => {
              const rect = el.getBoundingClientRect();
              const widthMatched =
                el.style.width === '280px' || Math.abs(rect.width - 280) <= 4;
              const heightMatched =
                el.style.minHeight === '180px' ||
                el.style.height === '180px' ||
                rect.height >= 176;
              return widthMatched && heightMatched;
            });
            return Boolean(hasCols3 && hasAlignCenter && sizedCard);
          }),
        )
        .toBe(true);
    };

    await assertSkillsRenderedStyles();

    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    await expect(
      page.getByTestId(BETA_SELECTORS.studio.autosaveStatus),
    ).toHaveAttribute('data-status', 'saved');

    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('skills')).click();
    await expect(
      page.getByTestId(BETA_SELECTORS.studio.inspector.skillsWidth),
    ).toHaveValue('280px');
    await expect(
      page.getByTestId(BETA_SELECTORS.studio.inspector.skillsHeight),
    ).toHaveValue('180px');
    await expect(
      page.getByTestId(BETA_SELECTORS.studio.inspector.skillsColumns),
    ).toHaveValue('3');
    await expect(
      page.getByTestId(BETA_SELECTORS.studio.inspector.skillsAlign),
    ).toHaveValue('center');
    await assertSkillsRenderedStyles();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-STU-05: Conclusion R1 controls switch layout, edit bullets textarea, and set bulletShape none vs star', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await seedBetaDraftInBrowser(page, createSampleBetaDoc());
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await page
      .getByTestId(BETA_SELECTORS.studio.canvasSection('contact'))
      .click();

    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.conclusionLayout)
      .selectOption('timeline');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.conclusionBulletShape(0))
      .selectOption('none');
    const bulletsArea = page.getByTestId(
      BETA_SELECTORS.studio.inspector.conclusionBullets(0),
    );
    await bulletsArea.fill('Đoạn văn phản tư 1\nĐoạn văn phản tư 2');
    await expect(bulletsArea).toHaveValue(
      'Đoạn văn phản tư 1\nĐoạn văn phản tư 2',
    );

    const canvas = page.getByTestId(BETA_SELECTORS.landmarks.studioCanvas);
    await expect(
      canvas.locator('[data-conclusion-layout="timeline"]'),
    ).toBeVisible();
    await expect(canvas).toContainText('Đoạn văn phản tư 1');
    await expect(canvas).toContainText('Đoạn văn phản tư 2');
    await expect(canvas.locator('[data-bullet-shape="none"]').first()).toBeVisible();

    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.conclusionBulletShape(0))
      .selectOption('star');
    await expect(canvas.locator('[data-bullet-shape="star"]').first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-STU-06: Motion & Transition controls update revealStyle, transitionPreset, staggerMs, and cardElevation on rendered Canvas', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await seedBetaDraftInBrowser(page, createSampleBetaDoc());
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await expect(
      page.getByTestId(BETA_SELECTORS.studio.inspector.motionPanel),
    ).toBeVisible();
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.revealStyle)
      .selectOption('slide-up');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.transitionPreset)
      .selectOption('slide-deck');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.staggerMs)
      .fill('150');
    await page
      .getByTestId(BETA_SELECTORS.studio.inspector.cardElevation)
      .uncheck();

    const root = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    await expect(root).toHaveAttribute('data-reveal-style', 'slide-up');
    await expect(root).toHaveAttribute('data-transition-preset', 'slide-deck');

    await expect
      .poll(() =>
        page
          .getByTestId(BETA_SELECTORS.landmarks.studioCanvas)
          .evaluate((canvas) => {
            const hasDisabledElevation =
              canvas.querySelector('[data-card-elevation="false"]') !== null ||
              canvas.closest('[data-card-elevation="false"]') !== null;
            const revealDelays = Array.from(
              canvas.querySelectorAll<HTMLElement>('[data-beta-reveal]'),
            ).map((el) => el.style.getPropertyValue('--beta-reveal-delay').trim());
            return {
              hasDisabledElevation,
              has150Delay: revealDelays.includes('150ms'),
            };
          }),
      )
      .toEqual({ hasDisabledElevation: true, has150Delay: true });

    await page.getByTestId(BETA_SELECTORS.studio.replay).click();
    await expect(page.getByTestId(BETA_SELECTORS.studio.replay)).toContainText(
      BETA_LABELS.replay,
    );

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('T1-STU-07: Client-side ZIP Export ("Xuất ZIP"), HTML Export, and Print PDF generate valid offline artifacts with motion parity', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const edgeDoc = createR1EdgeCaseBetaDoc('assignment-dossier');

    await seedBetaDraftInBrowser(page, edgeDoc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    // Exercise Print PDF button
    await page.evaluate(() => {
      (window as unknown as { __betaPrintCalled?: boolean }).__betaPrintCalled =
        false;
      window.print = () => {
        (window as unknown as { __betaPrintCalled?: boolean }).__betaPrintCalled =
          true;
      };
    });
    await page.getByTestId(BETA_SELECTORS.studio.printPdf).click();
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { __betaPrintCalled?: boolean })
            .__betaPrintCalled,
      ),
    ).toBe(true);

    // Exercise HTML Export button
    const htmlBtn = page.getByTestId(BETA_SELECTORS.studio.exportHtml);
    await expect(htmlBtn).toContainText(BETA_LABELS.exportHtml);
    const htmlDownloadPromise = page.waitForEvent('download');
    await htmlBtn.click();
    const htmlDownload = await htmlDownloadPromise;
    expect(htmlDownload.suggestedFilename()).toMatch(/\.html?$/i);
    const htmlStream = await htmlDownload.createReadStream();
    const htmlChunks: Buffer[] = [];
    for await (const chunk of htmlStream) {
      htmlChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const exportedHtml = Buffer.concat(htmlChunks).toString('utf8');
    expect(exportedHtml).toContain('data-beta-archetype="assignment-dossier"');
    expect(exportedHtml).toContain('BetaMotion');

    // Exercise ZIP Export button with strict M2/M4 motion-asset parity
    const exportBtn = page.getByTestId(BETA_SELECTORS.studio.exportZip);
    await expect(exportBtn).toContainText(BETA_LABELS.exportZip);

    const downloadPromise = page.waitForEvent('download');
    await exportBtn.click();
    const download = await downloadPromise;

    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    const inspected = await inspectBetaZipBuffer(Buffer.concat(chunks));
    assertZipContainsMotionAndR1(inspected, edgeDoc, {
      strictMotionAssets: true,
    });
    expect(inspected.assetFiles.length).toBeGreaterThan(0);

    const offline = await mountOfflineBetaZip(page, inspected);
    await page.goto('https://beta-offline.internal/index.html', {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('#hero')).toBeVisible();
    await expect(page.locator('#projects')).toBeVisible();

    expect(offline.consoleErrors).toEqual([]);
    expect(offline.pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
