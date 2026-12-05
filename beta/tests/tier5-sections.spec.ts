import { expect, test, type Locator } from '@playwright/test';
import {
  resolveBaseTemplateId,
  type BetaArchetypeId,
  type ExperienceSection,
} from '@beta/core/types';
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
import { DEFAULT_CONCLUSION_CONFIG } from '@/templates/blocks/conclusion-defaults';

function createAboutLayoutDoc(
  betaArchetype: BetaArchetypeId = 'assignment-dossier',
) {
  const doc = createSampleBetaDoc({ betaArchetype });
  doc.base.templateId = resolveBaseTemplateId(betaArchetype);
  doc.base.sections = doc.base.sections.map((section) =>
    section.type === 'about'
      ? {
          ...section,
          showAvatar: false,
          cardOrder: ['contact', 'education', 'learningGoals', 'portfolioObjective'],
          educationSchool: 'Đại học Thiết kế',
          educationDegree: 'Thiết kế truyền thông',
          educationPeriod: '2022–2026',
          learningGoals: 'Thành thạo thiết kế hệ thống',
          portfolioObjective: 'Ghi lại quá trình học tập',
          contactInfo: {
            ...section.contactInfo,
            email: 'student@example.com',
            phone: '0900000000',
            location: 'Hà Nội',
          },
        }
      : section,
  );
  return doc;
}

test.describe('@beta-e2e @tier5 section appearance', () => {
  test.beforeEach(async ({ page }) => {
    await mockDocxAndAiRoutes(page);
    await page.goto('/beta', { waitUntil: 'networkidle' });
    await clearBetaStorage(page);
  });

  test('section tags render in beta-owned blocks', async ({ page }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    doc.base.sections = doc.base.sections.map((section) =>
      section.type === 'about'
        ? { ...section, tags: ['Bài tập nhóm', 'Phản tư cá nhân'] }
        : section,
    );
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await expect(page.getByTestId('beta-section-tag')).toHaveText([
      '#Bài tập nhóm',
      '#Phản tư cá nhân',
    ]);
  });

  test('appearance controls also reach template-specific hero and project blocks', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    doc.base.sections = doc.base.sections.map((section) => {
      if (section.type === 'hero') {
        return {
          ...section,
          motif: 'geometric-dots',
          tags: ['Hồ sơ học tập'],
        };
      }
      if (section.type === 'projects') {
        return { ...section, tags: ['Bài tập mẫu'] };
      }
      return section;
    });
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await expect(
      page.getByTestId(BETA_SELECTORS.studio.canvasSection('hero')),
    ).toHaveAttribute('data-section-motif', 'geometric-dots');
    await expect(
      page
        .getByTestId(BETA_SELECTORS.studio.canvasSection('hero'))
        .locator(':scope > [aria-hidden="true"]'),
    ).toHaveCount(1);
    await expect(page.getByTestId('beta-section-tag')).toHaveText([
      '#Hồ sơ học tập',
      '#Bài tập mẫu',
    ]);
  });

  test('section appearance edits render and persist when old optional fields are absent', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    const aboutIndex = doc.base.sections.findIndex(
      (section) => section.type === 'about',
    );
    const about = doc.base.sections[aboutIndex];
    if (about?.type !== 'about') throw new Error('Sample document has no About section');
    delete about.motif;
    delete about.accentColor;
    delete about.backgroundColor;
    delete about.surfaceColor;
    delete about.textColor;
    delete about.headingColor;
    delete about.headingFont;
    delete about.bodyFont;
    delete about.tags;

    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();

    const panel = page.getByTestId('beta-inspector-section-appearance-panel');
    await expect(panel).toBeVisible();
    await page
      .getByTestId('beta-section-appearance-motif')
      .selectOption('geometric-dots');
    await page.getByTestId('beta-section-appearance-accent-color').fill('#2563eb');
    await page.getByTestId('beta-section-appearance-background-color').fill('#fef3c7');
    await page.getByTestId('beta-section-appearance-heading-font').selectOption('Lora');
    await page
      .getByTestId('beta-section-appearance-tags')
      .fill('Bài tập nhóm\nPhản tư cá nhân');

    const section = page.getByTestId(
      BETA_SELECTORS.studio.canvasSection('about'),
    );
    await expect(section).toHaveAttribute('data-section-motif', 'geometric-dots');
    await expect(
      section.locator(':scope > [aria-hidden="true"]'),
    ).toHaveCount(1);
    await expect(section).toHaveCSS('background-color', 'rgb(254, 243, 199)');
    await expect(section.locator('h2').first()).toHaveCSS(
      'font-family',
      /Lora/,
    );
    await expect(page.getByTestId('beta-section-tag')).toHaveText([
      '#Bài tập nhóm',
      '#Phản tư cá nhân',
    ]);
    await expect(page.getByTestId('beta-section-tag').first()).toHaveCSS(
      'color',
      'rgb(37, 99, 235)',
    );

    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();
    await expect(
      page.getByTestId('beta-section-appearance-background-color'),
    ).toHaveValue('#fef3c7');
    await expect(page.getByTestId('beta-section-appearance-tags')).toHaveValue(
      'Bài tập nhóm\nPhản tư cá nhân',
    );
  });

  test('bridged templates keep appearance edits in the beta Inspector only', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'medical-ruby' });
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();

    await expect(
      page.getByTestId('beta-inspector-section-appearance-panel'),
    ).toBeVisible();
    await page.getByTestId('beta-section-appearance-tags').fill('Hồ sơ học tập');
    await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();
    await expect(page.getByTestId('beta-section-appearance-tags')).toHaveValue(
      'Hồ sơ học tập',
    );
  });

  test('About layout, card frame, and typography update the Canvas and persist', async ({
    page,
  }) => {
    const doc = createAboutLayoutDoc();
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();

    await page.getByTestId('beta-inspector-about-layout').selectOption('bento-facts');
    await page.getByTestId('beta-inspector-about-card-frame').selectOption('glass');
    await page
      .getByTestId('beta-inspector-about-card-heading-font')
      .selectOption('Lora');
    await page
      .getByTestId('beta-inspector-about-card-body-font')
      .selectOption('Merriweather');

    const canvasLayout = page.getByTestId('beta-about-layout-content');
    const contactCard = canvasLayout.locator('[data-about-card="contact"]');
    await expect(canvasLayout).toHaveAttribute('data-about-layout', 'bento-facts');
    await expect(contactCard).toHaveAttribute('data-about-frame', 'glass');
    await expect(contactCard.locator('h3')).toHaveCSS('font-family', /Lora/);
    await expect(contactCard).toHaveCSS('font-family', /Merriweather/);

    await page.getByTestId('beta-about-order-down-contact').click();
    await expect
      .poll(() =>
        canvasLayout
          .locator('[data-about-card]')
          .evaluateAll((cards) =>
            cards.map((card) => card.getAttribute('data-about-card')),
          ),
      )
      .toEqual([
        'education',
        'contact',
        'learningGoals',
        'portfolioObjective',
      ]);

    await page.getByTestId(BETA_SELECTORS.studio.undo).click();
    await expect(
      page.getByTestId('beta-inspector-about-card-body-font'),
    ).toHaveValue('');
    await page.getByTestId(BETA_SELECTORS.studio.redo).click();
    await expect(
      page.getByTestId('beta-inspector-about-card-body-font'),
    ).toHaveValue('Merriweather');
    await expect
      .poll(() =>
        page
          .getByTestId('beta-about-layout-content')
          .locator('[data-about-card]')
          .evaluateAll((cards) =>
            cards.map((card) => card.getAttribute('data-about-card')),
          ),
      )
      .toEqual([
        'education',
        'contact',
        'learningGoals',
        'portfolioObjective',
      ]);

    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();
    await expect(page.getByTestId('beta-inspector-about-layout')).toHaveValue(
      'bento-facts',
    );
    await expect(page.getByTestId('beta-inspector-about-card-frame')).toHaveValue(
      'glass',
    );
    await expect(
      page.getByTestId('beta-inspector-about-card-body-font'),
    ).toHaveValue('Merriweather');
  });

  test('About free layout drags and resizes cards within the 12-column grid on desktop and mobile', async ({
    page,
  }) => {
    const doc = createAboutLayoutDoc();
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();
    await page.getByTestId('beta-inspector-about-free-layout-toggle').click();

    const grid = page.getByTestId('beta-inspector-about-layout-grid');
    await expect(grid).toBeVisible();
    const contactWidth = page.getByTestId('beta-about-card-width-contact');
    await contactWidth.focus();
    await contactWidth.press('ArrowUp');
    await expect(contactWidth).toHaveValue('8');
    const contactHeight = page.getByTestId('beta-about-card-height-contact');
    await contactHeight.focus();
    await contactHeight.press('ArrowUp');
    await expect(contactHeight).toHaveValue('6');

    const learningGoalsCard = page.getByTestId(
      'beta-about-layout-card-learningGoals',
    );
    const dragHandle = page.getByTestId(
      'beta-about-layout-drag-learningGoals',
    );
    const gridBounds = await grid.boundingBox();
    const handleBounds = await dragHandle.boundingBox();
    if (!gridBounds) throw new Error('About layout grid is not measurable');
    if (!handleBounds) throw new Error('About card drag handle is not measurable');
    await page.mouse.move(
      handleBounds.x + handleBounds.width / 2,
      handleBounds.y + handleBounds.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
      gridBounds.x + Math.max(12, Math.round(gridBounds.width * 0.18)),
      gridBounds.y + Math.min(gridBounds.height - 12, 340),
      { steps: 8 },
    );
    await page.mouse.up();
    await expect(learningGoalsCard).not.toHaveAttribute('data-about-column', '7');

    const canvasSection = page.getByTestId(
      BETA_SELECTORS.studio.canvasSection('about'),
    );
    const canvasGrid = page.getByTestId('beta-about-layout-content');
    await expect(canvasGrid).toHaveAttribute('data-layout-positioning', 'free');
    await expect(
      canvasGrid.locator('[data-about-card="contact"]'),
    ).toHaveAttribute('data-about-width', '8');
    await expect(
      canvasGrid.locator('[data-about-card="contact"]'),
    ).toHaveAttribute('data-about-height', '6');
    await assertNoHorizontalOverflow(page);
    await expectAboutCardsInsideGrid(canvasSection, canvasGrid);

    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await expectAboutCardsInsideGrid(canvasSection, canvasGrid);

    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();
    await expect(page.getByTestId('beta-about-card-width-contact')).toHaveValue(
      '8',
    );
    await expect(page.getByTestId('beta-about-card-height-contact')).toHaveValue(
      '6',
    );
    await expect(
      page.getByTestId('beta-about-layout-content'),
    ).toHaveAttribute('data-layout-positioning', 'free');
    await expectAboutCardsInsideGrid(
      page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')),
      page.getByTestId('beta-about-layout-content'),
    );
  });

  test('bridged About templates render the Inspector-selected frame and layout', async ({
    page,
  }) => {
    const doc = createAboutLayoutDoc('medical-ruby');
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();

    await page.getByTestId('beta-inspector-about-layout').selectOption('timeline');
    await page.getByTestId('beta-inspector-about-card-frame').selectOption('dashed');
    await expect(page.locator('[data-about-frame="dashed"]').first()).toBeVisible();
    await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  });

  test('Skills categories and skills support editing, ordering, levels, and persistence', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    const skillsIndex = doc.base.sections.findIndex(
      (section) => section.type === 'skills',
    );
    const skills = doc.base.sections[skillsIndex];
    if (skills?.type !== 'skills') throw new Error('Sample document has no Skills section');
    skills.categories = [
      {
        name: 'Thiết kế',
        skills: [
          { name: 'Photoshop', level: 50 },
          { name: 'Illustrator', level: 75 },
        ],
      },
      {
        name: 'Phát triển',
        skills: [{ name: 'HTML', level: 25 }],
      },
    ];

    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('skills')).click();

    await page
      .getByTestId('beta-inspector-skill-category-name-0')
      .fill('Thiết kế số');
    await page.getByTestId('beta-inspector-skill-name-0-0').fill('Photoshop nâng cao');
    await page.getByTestId('beta-inspector-skill-level-0-0').fill('100');
    await page.getByTestId('beta-inspector-skill-add-0').click();
    await page.getByTestId('beta-inspector-skill-name-0-2').fill('Canva');
    await page.getByTestId('beta-inspector-skill-level-0-2').fill('0');
    await page.getByTestId('beta-inspector-skill-up-0-2').click();
    const designCategoryBeforeReorder = page.locator(
      '[data-beta-skill-category="Thiết kế số"]',
    );
    await expect
      .poll(() =>
        designCategoryBeforeReorder
          .locator('[data-beta-skill]')
          .evaluateAll((skills) =>
            skills.map((skill) => skill.getAttribute('data-beta-skill')),
          ),
      )
      .toEqual(['Photoshop nâng cao', 'Canva', 'Illustrator']);
    await page.getByTestId('beta-inspector-skill-delete-0-2').click();

    await page.getByTestId('beta-inspector-skill-category-down-0').click();
    await page.getByTestId('beta-inspector-skill-category-add').click();
    await page.getByTestId('beta-inspector-skill-category-name-2').fill('Tạm thời');
    await page.getByTestId('beta-inspector-skill-category-delete-2').click();

    const categories = page.locator('[data-beta-skill-category]');
    await expect
      .poll(() =>
        categories.evaluateAll((elements) =>
          elements.map((element) =>
            element.getAttribute('data-beta-skill-category'),
          ),
        ),
      )
      .toEqual(['Phát triển', 'Thiết kế số']);
    const designCategory = page.locator(
      '[data-beta-skill-category="Thiết kế số"]',
    );
    await expect(
      designCategory.locator('[data-beta-skill="Photoshop nâng cao"]'),
    ).toContainText('100%');
    await expect(
      designCategory.locator('[data-beta-skill="Canva"]'),
    ).toContainText('0%');

    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('skills')).click();
    await expect
      .poll(() =>
        page
          .locator('[data-beta-skill-category]')
          .evaluateAll((elements) =>
            elements.map((element) =>
              element.getAttribute('data-beta-skill-category'),
            ),
          ),
      )
      .toEqual(['Phát triển', 'Thiết kế số']);
    await expect(
      page.locator('[data-beta-skill="Photoshop nâng cao"]'),
    ).toContainText('100%');
    await expect(page.locator('[data-beta-skill="Canva"]')).toContainText('0%');
  });

  test('Project title, summary, tags, order, and independent links persist', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    const projectsSection = doc.base.sections.find(
      (section) => section.type === 'projects',
    );
    if (projectsSection?.type !== 'projects' || projectsSection.projects.length < 2) {
      throw new Error('Sample document needs at least two projects');
    }
    const [firstProject, secondProject] = projectsSection.projects;
    if (!firstProject || !secondProject) {
      throw new Error('Sample document is missing project records');
    }
    const firstProjectId = firstProject.id;
    const secondProjectId = secondProject.id;
    projectsSection.projects[0] = {
      ...firstProject,
      docxUrl: 'https://example.com/assignments/portfolio-edit.docx',
      videoUrl: 'https://www.youtube.com/watch?v=abc123abcde',
      links: [{ label: 'Tài liệu tham khảo', url: 'https://example.com/reference' }],
    };

    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('projects')).click();
    await page.getByTestId(`beta-canvas-project-${firstProjectId}`).click();

    await page
      .getByTestId('beta-inspector-project-title')
      .fill('Bài tập thiết kế mới');
    await page
      .getByTestId('beta-inspector-project-summary')
      .fill('Tóm tắt kết quả đã cập nhật.');
    await page
      .getByTestId('beta-inspector-project-tags')
      .fill('Thiết kế\nPhản tư\nHọc kỳ 2');

    const renderedProject = page.getByTestId(
      `beta-rendered-project-${firstProjectId}`,
    );
    await expect(renderedProject.locator('h3')).toHaveText(
      'Bài tập thiết kế mới',
    );
    await expect(renderedProject).toContainText('Tóm tắt kết quả đã cập nhật.');
    await expect(renderedProject.getByTestId('beta-project-tag')).toHaveText([
      'Thiết kế',
      'Phản tư',
      'Học kỳ 2',
    ]);

    await page.getByTestId(`beta-inspector-project-down-${firstProjectId}`).click();
    await expect
      .poll(() =>
        page
          .locator('[data-project-id]')
          .evaluateAll((projects) =>
            projects.map((project) => project.getAttribute('data-project-id')),
          ),
      )
      .toEqual([secondProjectId, firstProjectId, ...projectsSection.projects.slice(2).map((project) => project.id)]);

    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('projects')).click();
    await page.getByTestId(`beta-canvas-project-${firstProjectId}`).click();
    await expect(page.getByTestId('beta-inspector-project-video-url')).toHaveValue(
      'https://www.youtube.com/watch?v=abc123abcde',
    );
    await expect(page.getByTestId('beta-inspector-project-docx-url')).toHaveValue(
      'https://example.com/assignments/portfolio-edit.docx',
    );
    await expect(
      page.getByTestId('beta-inspector-project-link-url-0'),
    ).toHaveValue('https://example.com/reference');
    await expect(
      page.getByTestId('beta-inspector-project-tags'),
    ).toHaveValue('Thiết kế\nPhản tư\nHọc kỳ 2');
  });

  test('Beta inline-edit context enables native templates only', async ({
    page,
  }) => {
    const nativeDoc = createSampleBetaDoc({
      betaArchetype: 'assignment-dossier',
    });
    await seedBetaDraftInBrowser(page, nativeDoc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('beta-rendered-portfolio')).toHaveAttribute(
      'data-beta-inline-edit-enabled',
      'true',
    );

    const bridgedDoc = createSampleBetaDoc({ betaArchetype: 'medical-ruby' });
    bridgedDoc.base.templateId = resolveBaseTemplateId('medical-ruby');
    await seedBetaDraftInBrowser(page, bridgedDoc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('beta-rendered-portfolio')).toHaveAttribute(
      'data-beta-inline-edit-enabled',
      'false',
    );
    await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  });

  test('Hero, education, and experience content can be edited directly on Canvas', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    const experience: ExperienceSection = {
      type: 'experience',
      variant: 'canva-cards',
      title: 'Kinh nghiệm',
      items: [
        {
          id: 'experience-inline-edit',
          role: 'Vai trò ban đầu',
          organization: 'Tổ chức ban đầu',
          period: '2025–2026',
          description: 'Mô tả ban đầu',
          achievements: [],
        },
      ],
    };
    doc.base.sections = [...doc.base.sections, experience];
    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    const heroName = page.getByTestId('beta-inline-edit-hero-name');
    await heroName.click();
    await page
      .getByTestId('beta-inline-edit-hero-name-input')
      .fill('Tên sửa trên Canvas');
    await page.getByTestId('beta-inline-edit-hero-name-save').click();
    await expect(heroName).toHaveText('Tên sửa trên Canvas');

    const educationSchool = page.getByTestId(
      'beta-inline-edit-education-school-0',
    );
    await educationSchool.click();
    await page
      .getByTestId('beta-inline-edit-education-school-0-input')
      .fill('Trường sửa trên Canvas');
    await page
      .getByTestId('beta-inline-edit-education-school-0-save')
      .click();
    await expect(educationSchool).toHaveText('Trường sửa trên Canvas');

    const experienceRole = page.getByTestId(
      'beta-inline-edit-experience-role-0',
    );
    await experienceRole.click();
    await page
      .getByTestId('beta-inline-edit-experience-role-0-input')
      .fill('Vai trò sửa trên Canvas');
    await page
      .getByTestId('beta-inline-edit-experience-role-0-save')
      .click();
    await expect(experienceRole).toHaveText('Vai trò sửa trên Canvas');

    await page.getByRole('button', { name: 'Kinh nghiệm', exact: true }).click();
    await expect(page.getByTestId('beta-studio-inspector')).toHaveAttribute(
      'data-active-section',
      'experience',
    );
  });

  test('Inspector stays beside the Canvas while the page scrolls', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await seedBetaDraftInBrowser(
      page,
      createSampleBetaDoc({ betaArchetype: 'assignment-dossier' }),
    );
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    const inspector = page.getByTestId('beta-studio-inspector');
    const initial = await inspector.boundingBox();
    expect(initial).not.toBeNull();
    expect(initial!.y).toBeGreaterThan(80);

    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(
      500,
    );
    await expect
      .poll(async () => (await inspector.boundingBox())?.y ?? -1)
      .toBeGreaterThanOrEqual(75);
    await expect
      .poll(async () => (await inspector.boundingBox())?.y ?? 1000)
      .toBeLessThanOrEqual(85);
  });

  test('auto-saves an active project and its undo history without manual save', async ({
    page,
  }) => {
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    const biography = page.getByTestId('beta-inline-edit-about-biography');
    const originalBiography = await biography.innerText();
    await biography.click();
    await page
      .getByTestId('beta-inline-edit-about-biography-input')
      .fill('Saved automatically');
    await page
      .getByTestId('beta-inline-edit-about-biography-save')
      .click();

    await expect(page.getByTestId('beta-studio-autosave-status')).toHaveAttribute(
      'data-status',
      'saved',
      { timeout: 5000 },
    );
    await page.reload({ waitUntil: 'networkidle' });

    await expect(
      page.getByTestId('beta-inline-edit-about-biography'),
    ).toHaveText('Saved automatically');
    const undo = page.getByTestId('beta-studio-undo');
    await expect(undo).toBeEnabled();
    await undo.click();
    await expect(
      page.getByTestId('beta-inline-edit-about-biography'),
    ).toHaveText(originalBiography);
    await expect(page.getByTestId('beta-studio-autosave-status')).toHaveAttribute(
      'data-status',
      'saved',
      { timeout: 5000 },
    );

    await page.getByTestId('beta-studio-draft-history').click();
    await expect(
      page.locator('[data-testid^="beta-studio-draft-item-"]'),
    ).toHaveCount(1);
  });

  test('inline text editing commits and cancels in Canvas and stays read-only in Preview', async ({
    page,
  }) => {
    const doc = createSampleBetaDoc({ betaArchetype: 'assignment-dossier' });
    const about = doc.base.sections.find((section) => section.type === 'about');
    const skills = doc.base.sections.find((section) => section.type === 'skills');
    const projects = doc.base.sections.find(
      (section) => section.type === 'projects',
    );
    const conclusion = doc.base.sections.find(
      (section) => section.type === 'contact',
    );
    if (
      about?.type !== 'about' ||
      skills?.type !== 'skills' ||
      projects?.type !== 'projects' ||
      conclusion?.type !== 'contact'
    ) {
      throw new Error('Sample document is missing shared content sections');
    }
    about.biography = 'Biography before inline edit';
    skills.categories[0] = {
      name: 'Category before inline edit',
      skills: [{ name: 'Skill before inline edit', level: 50 }],
    };
    const project = projects.projects[0];
    if (!project) throw new Error('Sample document has no project');
    project.title = 'Project before inline edit';
    conclusion.conclusion = {
      ...DEFAULT_CONCLUSION_CONFIG,
      aiTools: [],
    };

    await seedBetaDraftInBrowser(page, doc);
    await page.goto('/beta/studio', { waitUntil: 'networkidle' });

    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('about')).click();
    const biography = page.getByTestId('beta-inline-edit-about-biography');
    await expect(biography).toHaveAccessibleName('Sửa Tiểu sử / Giới thiệu');
    await biography.focus();
    await biography.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(biography).toBeFocused();
    const hasVisibleKeyboardFocus = await biography.evaluate((element) => {
      const style = getComputedStyle(element);
      return (
        element.matches(':focus-visible') &&
        ((style.outlineStyle !== 'none' && style.outlineWidth !== '0px') ||
          style.boxShadow !== 'none')
      );
    });
    expect(hasVisibleKeyboardFocus).toBe(true);
    await biography.click();
    const biographyInput = page.getByTestId(
      'beta-inline-edit-about-biography-input',
    );
    await biographyInput.fill('Discarded edit');
    await page.getByTestId('beta-inline-edit-about-biography-cancel').click();
    await expect(biography).toHaveText('Biography before inline edit');

    await biography.focus();
    await biography.press('Enter');
    await biographyInput.fill('Biography saved inline');
    await biographyInput.press('Control+Enter');
    await expect(
      page.getByTestId('beta-inspector-about-biography'),
    ).toHaveValue('Biography saved inline');

    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('skills')).click();
    await page
      .getByTestId('beta-inline-edit-skill-category-0')
      .click();
    await page
      .getByTestId('beta-inline-edit-skill-category-0-input')
      .fill('Category saved inline');
    await page.getByTestId('beta-inline-edit-skill-category-0-save').click();
    await expect(
      page.getByTestId(BETA_SELECTORS.studio.canvasSection('skills')),
    ).toContainText('Category saved inline');

    await page
      .getByTestId(BETA_SELECTORS.studio.canvasSection('projects'))
      .click();
    await page
      .getByTestId(`beta-canvas-project-${project.id}`)
      .click();
    await page.getByTestId(`beta-inline-edit-project-title-${project.id}`).click();
    await page
      .getByTestId(`beta-inline-edit-project-title-${project.id}-input`)
      .fill('Project saved inline');
    await page
      .getByTestId(`beta-inline-edit-project-title-${project.id}-save`)
      .click();

    await page.getByTestId(BETA_SELECTORS.studio.canvasSection('contact')).click();
    const conclusionCard = page.getByTestId(
      'beta-inline-edit-conclusion-card-title-reflection-experience',
    );
    await conclusionCard.focus();
    await conclusionCard.press('Enter');
    await page
      .getByTestId(
        'beta-inline-edit-conclusion-card-title-reflection-experience-input',
      )
      .fill('Conclusion saved inline');
    await page
      .getByTestId(
        'beta-inline-edit-conclusion-card-title-reflection-experience-input',
      )
      .press('Control+Enter');

    await page.getByTestId(BETA_SELECTORS.studio.saveDraft).click();
    await page.goto('/beta/preview?template=assignment-dossier', {
      waitUntil: 'networkidle',
    });
    const previewRoot = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
    await expect(previewRoot).toContainText('Biography saved inline');
    await expect(previewRoot).toContainText('Category saved inline');
    await expect(previewRoot).toContainText('Project saved inline');
    await expect(previewRoot).toContainText('Conclusion saved inline');
    await expect(
      previewRoot.locator('[data-beta-inline-edit-control]'),
    ).toHaveCount(0);
    await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  });

  test('Beta previews omit AI-tool declarations and introduction videos', async ({
    page,
  }) => {
    for (const betaArchetype of [
      'assignment-dossier',
      'medical-ruby',
    ] as const) {
      const doc = createSampleBetaDoc({ betaArchetype });
      const about = doc.base.sections.find((section) => section.type === 'about');
      const contact = doc.base.sections.find(
        (section) => section.type === 'contact',
      );
      if (about?.type !== 'about' || contact?.type !== 'contact') {
        throw new Error('Sample document is missing About or Contact');
      }

      const introVideoUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
      about.introVideoUrl = introVideoUrl;
      if (doc.base.profileOwner) {
        doc.base.profileOwner.introVideoUrl = introVideoUrl;
      }
      contact.conclusion = {
        ...DEFAULT_CONCLUSION_CONFIG,
        aiToolsTitle: 'AI tool declaration',
        aiTools: [
          {
            id: 'hidden-ai-tool',
            title: 'Private AI tool name',
            text: 'Private AI tool disclosure',
          },
        ],
        projectLinks: [],
        closingNote: '',
      };

      await seedBetaDraftInBrowser(page, doc);
      await page.goto(`/beta/preview?template=${betaArchetype}`, {
        waitUntil: 'networkidle',
      });

      const portfolio = page.getByTestId(BETA_SELECTORS.rendered.portfolioRoot);
      await expect(portfolio).not.toContainText('AI tool declaration');
      await expect(portfolio).not.toContainText('Private AI tool name');
      await expect(portfolio).not.toContainText('Private AI tool disclosure');
      await expect(
        page.locator('#beta-sec-about iframe[src*="dQw4w9WgXcQ"]'),
      ).toHaveCount(0);
    }
  });
});

async function expectAboutCardsInsideGrid(
  section: Locator,
  grid: Locator,
) {
  const bounds = await grid.evaluate((element) => {
    const gridRect = element.getBoundingClientRect();
    const cards = Array.from(
      element.querySelectorAll<HTMLElement>('[data-about-card]'),
    ).map((card) => {
      const rect = card.getBoundingClientRect();
      return {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
      };
    });
    return {
      left: gridRect.left,
      top: gridRect.top,
      right: gridRect.right,
      bottom: gridRect.bottom,
      cards,
    };
  });

  expect(bounds.cards).toHaveLength(4);
  const subpixelTolerance = 0.5;
  for (const card of bounds.cards) {
    expect(card.left).toBeGreaterThanOrEqual(bounds.left - subpixelTolerance);
    expect(card.right).toBeLessThanOrEqual(bounds.right + subpixelTolerance);
    expect(card.top).toBeGreaterThanOrEqual(bounds.top - subpixelTolerance);
    expect(card.bottom).toBeLessThanOrEqual(bounds.bottom + subpixelTolerance);
  }
  for (let first = 0; first < bounds.cards.length; first += 1) {
    for (let second = first + 1; second < bounds.cards.length; second += 1) {
      const a = bounds.cards[first];
      const b = bounds.cards[second];
      expect(
        a.left < b.right &&
          a.right > b.left &&
          a.top < b.bottom &&
          a.bottom > b.top,
      ).toBe(false);
    }
  }
  await expect(section).toBeVisible();
}
