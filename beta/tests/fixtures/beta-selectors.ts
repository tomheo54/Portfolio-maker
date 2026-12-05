import type { Locator, Page } from '@playwright/test';
import type {
  BetaArchetypeId,
  BetaLayoutStyle,
  BetaTemplateCategory,
} from '@beta/core/types';
import type { BetaResolutionPreset, BetaViewportMode } from '@beta/core/store';

/**
 * Centralized M3/M4 Coordinate Contract (`TEST_INFRA.md` §Coordinate Contract).
 * Keeps stable `data-testid`s and Vietnamese accessible labels in one place.
 */
export const BETA_SELECTORS = {
  landmarks: {
    galleryMain: 'beta-gallery-main',
    gallery: 'beta-gallery',
    previewMain: 'beta-preview-main',
    previewShell: 'beta-preview-shell',
    createMain: 'beta-create-main',
    createWizard: 'beta-create-wizard',
    studioMain: 'beta-studio-main',
    studio: 'beta-studio',
    studioCanvas: 'beta-studio-canvas',
    studioInspector: 'beta-studio-inspector',
  },
  gallery: {
    categoryFilters: 'beta-gallery-category-filters',
    categoryFilter: (id: BetaTemplateCategory) => `beta-filter-category-${id}`,
    layoutFilters: 'beta-gallery-layout-filters',
    layoutFilter: (id: BetaLayoutStyle) => `beta-filter-layout-${id}`,
    searchInput: 'beta-gallery-search',
    emptyState: 'beta-gallery-empty-state',
    resetFilters: 'beta-gallery-reset-filters',
    templateCard: (id: BetaArchetypeId | string) => `beta-template-card-${id}`,
    templateMiniature: (id: BetaArchetypeId | string) =>
      `beta-template-miniature-${id}`,
    templateUse: (id: BetaArchetypeId | string) => `beta-template-use-${id}`,
    templatePreview: (id: BetaArchetypeId | string) =>
      `beta-template-preview-${id}`,
    /** Attribute selector matching `HorizontalScrollStrip` (`[data-beta-hsw]`). */
    hswStrip: '[data-beta-hsw]',
  },
  preview: {
    frame: 'beta-preview-frame',
    deviceButton: (mode: BetaViewportMode) => `beta-preview-device-${mode}`,
    resolutionButton: (preset: BetaResolutionPreset) =>
      `beta-preview-res-${preset}`,
    replayButton: 'beta-preview-replay',
    fullscreenButton: 'beta-preview-fullscreen',
    prevTemplateButton: 'beta-preview-prev-template',
    nextTemplateButton: 'beta-preview-next-template',
    useInStudioButton: 'beta-preview-use-in-studio',
    sectionChipsContainer: 'beta-preview-section-chips',
    sectionChip: (sectionId: string) => `beta-section-chip-${sectionId}`,
  },
  create: {
    step: (n: 1 | 2 | 3) => `beta-create-step-${n}`,
    nextStep: 'beta-create-next-step',
    prevStep: 'beta-create-prev-step',
    templateOption: (id: BetaArchetypeId | string) =>
      `beta-create-template-${id}`,
    intakeSingle: 'beta-create-intake-single',
    intakeMultiple: 'beta-create-intake-multiple',
    docxInput: 'beta-create-docx-input',
    useSampleDocx: 'beta-create-use-sample-docx',
    preserveThemeToggle: 'beta-create-preserve-theme',
    detectedAssignment: (idx: number) =>
      `beta-create-detected-assignment-${idx}`,
    studentName: 'beta-create-student-name',
    studentId: 'beta-create-student-id',
    studentClass: 'beta-create-student-class',
    courseCode: 'beta-create-course-code',
    courseName: 'beta-create-course-name',
    instructorName: 'beta-create-instructor-name',
    institution: 'beta-create-institution',
    importSubmit: 'beta-create-import-submit',
    summaryStatus: 'beta-create-summary-status',
    openStudio: 'beta-create-open-studio',
  },
  studio: {
    undo: 'beta-studio-undo',
    redo: 'beta-studio-redo',
    saveDraft: 'beta-studio-save-draft',
    autosaveStatus: 'beta-studio-autosave-status',
    replay: 'beta-studio-replay',
    openTemplatePicker: 'beta-studio-open-template-picker',
    exportHtml: 'beta-studio-export-html',
    exportZip: 'beta-studio-export-zip',
    publish: 'beta-studio-publish',
    publishSlug: 'beta-studio-publish-slug',
    printPdf: 'beta-studio-print-pdf',
    draftHistory: 'beta-studio-draft-history',
    draftItem: (id: string) => `beta-studio-draft-item-${id}`,
    draftDelete: (id: string) => `beta-studio-draft-delete-${id}`,
    canvasSection: (type: string) => `beta-canvas-section-${type}`,
    canvasProject: (id: string) => `beta-canvas-project-${id}`,
    inspector: {
      projectMediaType: 'beta-inspector-project-media-type',
      projectVideoUrl: 'beta-inspector-project-video-url',
      projectDocxUrl: 'beta-inspector-project-docx-url',
      projectDocxLabel: 'beta-inspector-project-docx-label',
      projectBulletShape: 'beta-inspector-project-bullet-shape',
      projectTakeaways: 'beta-inspector-project-takeaways',
      projectMediaPos: 'beta-inspector-project-media-pos',
      projectAddLink: 'beta-inspector-project-add-link',
      aboutSwapMedia: 'beta-inspector-about-swap-media',
      aboutShowAvatar: 'beta-inspector-about-show-avatar',
      skillsWidth: 'beta-inspector-skills-width',
      skillsHeight: 'beta-inspector-skills-height',
      skillsColumns: 'beta-inspector-skills-columns',
      skillsAlign: 'beta-inspector-skills-align',
      conclusionLayout: 'beta-inspector-conclusion-layout',
      conclusionBulletShape: (idx: number) =>
        `beta-inspector-conclusion-bullet-shape-${idx}`,
      conclusionBullets: (idx: number) =>
        `beta-inspector-conclusion-bullets-${idx}`,
      motionPanel: 'beta-inspector-motion-panel',
      revealStyle: 'beta-inspector-reveal-style',
      transitionPreset: 'beta-inspector-transition-preset',
      staggerMs: 'beta-inspector-stagger-ms',
      cardElevation: 'beta-inspector-card-elevation',
    },
  },
  rendered: {
    portfolioRoot: 'beta-rendered-portfolio',
    projectCard: (id: string) => `beta-rendered-project-${id}`,
    /** CSS selector matching `medical-ruby` ribbon in live or exported DOM. */
    medicalRubyRibbon: '[data-testid="medical-ruby-ribbon"], .medical-ribbon',
    rubricCourseFooter: 'rubric-course-footer',
  },
} as const;

export const BETA_LABELS = {
  replay: 'Chạy lại hiệu ứng',
  devices: {
    desktop: 'Máy tính',
    tablet: 'Tablet',
    mobile: 'Điện thoại',
  },
  resolutions: {
    '1440x900': '1440×900',
    '1920x1080': '1920×1080',
    '1280x800': '1280×800',
  },
  fullscreenEnter: 'Toàn màn hình',
  fullscreenExit: 'Thoát toàn màn hình',
  prevTemplate: 'Mẫu trước',
  nextTemplate: 'Mẫu sau',
  useTemplate: 'Dùng mẫu này',
  selectedTemplate: 'Đang chọn',
  previewTemplate: 'Xem trước',
  previewLinkHover: 'Xem thử',
  resetFilters: 'Xem tất cả mẫu',
  searchTemplatesAria: 'Tìm kiếm mẫu portfolio',
  exportHtml: 'Xuất HTML',
  exportZip: 'Lưu web vào máy',
  changeTemplate: 'Đổi mẫu giao diện',
  categories: {
    all: 'Tất cả',
    academic: 'Học thuật',
    medical: 'Y Dược',
    education: 'Sư phạm',
    creative: 'Sáng tạo',
    tech: 'Công nghệ',
  } as Record<BetaTemplateCategory, string>,
  layouts: {
    all: 'Tất cả bố cục',
    editorial: 'Editorial',
    bento: 'Bento',
    dossier: 'Dossier',
    swiss: 'Swiss',
    cv: 'CV',
  } as Record<BetaLayoutStyle, string>,
} as const;

export function getGalleryCardLocator(
  page: Page,
  id: BetaArchetypeId | string,
): Locator {
  return page.getByTestId(BETA_SELECTORS.gallery.templateCard(id));
}

export function getAllGalleryCardsLocator(page: Page): Locator {
  return page.locator('[data-testid^="beta-template-card-"]');
}
