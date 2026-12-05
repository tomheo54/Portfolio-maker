import { z } from 'zod';
import {
  AboutSectionSchema,
  BackgroundIllustrationConfigSchema,
  ConclusionCardSchema,
  ConclusionPanelItemSchema,
  ConclusionSchema,
  ContactSectionSchema,
  EducationSectionSchema,
  ExperienceTimelineSectionSchema,
  HeroSectionSchema,
  ImageModeSchema,
  MediaSourceTypeSchema,
  PortfolioDocumentSchema,
  PortfolioSectionSchema,
  ProfileOwnerSchema,
  ProjectDetailModeSchema,
  ProjectItemSchema,
  ProjectMediaItemSchema,
  ProjectsSectionSchema,
  SectionMotifSchema,
  SkillsSectionSchema,
  TableOfContentsConfigSchema,
  TemplateIdSchema,
  ThemeConfigSchema,
  VisualEffectsConfigSchema,
  VisualStyleSchema,
  type AboutContactItem,
  type AboutSection,
  type BackgroundIllustrationConfig,
  type ConclusionCard,
  type ConclusionConfig,
  type ConclusionPanelItem,
  type ContactSection,
  type EducationSection,
  type ExperienceSection,
  type HeroSection,
  type ImageMode,
  type MediaSourceType,
  type PortfolioDocument,
  type PortfolioSection,
  type ProfileOwner,
  type ProjectDetailMode,
  type ProjectItem,
  type ProjectMediaItem,
  type ProjectsSection,
  type SectionMotif,
  type SkillsSection,
  type TableOfContentsConfig,
  type TemplateId,
  type ThemeConfig,
  type VisualDecoration,
  type VisualEffectsConfig,
  type VisualStyle,
} from '@/schema/portfolio.schema';

export {
  AboutSectionSchema,
  BackgroundIllustrationConfigSchema,
  ConclusionCardSchema,
  ConclusionPanelItemSchema,
  ConclusionSchema,
  ContactSectionSchema,
  EducationSectionSchema,
  ExperienceTimelineSectionSchema,
  HeroSectionSchema,
  ImageModeSchema,
  MediaSourceTypeSchema,
  PortfolioDocumentSchema,
  PortfolioSectionSchema,
  ProfileOwnerSchema,
  ProjectDetailModeSchema,
  ProjectItemSchema,
  ProjectMediaItemSchema,
  ProjectsSectionSchema,
  SectionMotifSchema,
  SkillsSectionSchema,
  TableOfContentsConfigSchema,
  TemplateIdSchema,
  ThemeConfigSchema,
  VisualEffectsConfigSchema,
  VisualStyleSchema,
};

export type {
  AboutContactItem,
  AboutSection,
  BackgroundIllustrationConfig,
  ConclusionCard,
  ConclusionConfig,
  ConclusionPanelItem,
  ContactSection,
  EducationSection,
  ExperienceSection,
  HeroSection,
  ImageMode,
  MediaSourceType,
  PortfolioDocument,
  PortfolioSection,
  ProfileOwner,
  ProjectDetailMode,
  ProjectItem,
  ProjectMediaItem,
  ProjectsSection,
  SectionMotif,
  SkillsSection,
  TableOfContentsConfig,
  TemplateId,
  ThemeConfig,
  VisualDecoration,
  VisualEffectsConfig,
  VisualStyle,
};

export const BETA_TEMPLATE_CATEGORIES = [
  'all',
  'academic',
  'medical',
  'education',
  'creative',
  'tech',
] as const;

export const BetaTemplateCategorySchema = z.enum(BETA_TEMPLATE_CATEGORIES);
export type BetaTemplateCategory = z.infer<typeof BetaTemplateCategorySchema>;

export const BETA_LAYOUT_STYLES = [
  'all',
  'editorial',
  'bento',
  'dossier',
  'swiss',
  'cv',
] as const;

export const BetaLayoutStyleSchema = z.enum(BETA_LAYOUT_STYLES);
export type BetaLayoutStyle = z.infer<typeof BetaLayoutStyleSchema>;

export const BETA_NEW_ARCHETYPE_IDS = [
  'assignment-dossier',
  'study-scrapbook',
  'swiss-casestudy',
  'academic-bento',
  'editorial-magazine',
  'academic-print-cv',
] as const;

export const BetaNewArchetypeIdSchema = z.enum(BETA_NEW_ARCHETYPE_IDS);
export type BetaNewArchetypeId = z.infer<typeof BetaNewArchetypeIdSchema>;

export const BetaArchetypeIdSchema = z.union([
  TemplateIdSchema,
  BetaNewArchetypeIdSchema,
]);
export type BetaArchetypeId = z.infer<typeof BetaArchetypeIdSchema>;

export const BETA_TRANSITION_PRESETS = [
  'smooth-scroll',
  'fade-morph',
  'slide-deck',
] as const;

export const BetaTransitionPresetSchema = z.enum(BETA_TRANSITION_PRESETS);
export type BetaTransitionPreset = z.infer<typeof BetaTransitionPresetSchema>;

export const BetaRevealStyleSchema = z.enum(['blur-fade', 'slide-up', 'none']);
export type BetaRevealStyle = z.infer<typeof BetaRevealStyleSchema>;

export const BetaMotionConfigSchema = z.object({
  revealStyle: BetaRevealStyleSchema.default('blur-fade'),
  staggerMs: z.number().int().min(0).max(300).default(70),
  transitionPreset: BetaTransitionPresetSchema.default('smooth-scroll'),
  cardElevation: z.boolean().default(true),
  enableReplay: z.boolean().default(true),
  enableHswControls: z.boolean().default(true),
});

export type BetaMotionConfig = z.infer<typeof BetaMotionConfigSchema>;

export const DEFAULT_BETA_MOTION_CONFIG: BetaMotionConfig = {
  revealStyle: 'blur-fade',
  staggerMs: 70,
  transitionPreset: 'smooth-scroll',
  cardElevation: true,
  enableReplay: true,
  enableHswControls: true,
};

export const BetaCourseMetadataSchema = z.object({
  courseCode: z.string().default('INF2501'),
  courseName: z
    .string()
    .default('Nhập môn Công nghệ số và ứng dụng trí tuệ nhân tạo'),
  institution: z.string().default('Trường Đại học'),
  studentClass: z.string().optional(),
  studentId: z.string().optional(),
  studentName: z.string().optional(),
  instructorName: z.string().optional(),
  studentNamePosition: z.enum(['left', 'center', 'right']).optional(),
});

export type BetaCourseMetadata = z.infer<typeof BetaCourseMetadataSchema>;

export const BetaPortfolioDocumentSchema = z.object({
  base: PortfolioDocumentSchema,
  betaArchetype: BetaArchetypeIdSchema,
  motion: BetaMotionConfigSchema,
  assignmentTags: z.record(z.string(), z.array(z.string())).optional(),
  updatedAt: z.string(),
});

export type BetaPortfolioDocument = z.infer<typeof BetaPortfolioDocumentSchema>;

export const BetaTemplateSectionDescriptorSchema = z.object({
  id: z.string(),
  label: z.string(),
});

export const BetaTemplateMetaSchema = z.object({
  id: BetaArchetypeIdSchema,
  name: z.string(),
  subtitle: z.string(),
  description: z.string(),
  isOriginalTemp: z.boolean(),
  categories: z.array(BetaTemplateCategorySchema.exclude(['all'])),
  layoutStyle: BetaLayoutStyleSchema.exclude(['all']),
  tags: z.array(z.string()),
  accentHex: z.string(),
  sections: z.array(BetaTemplateSectionDescriptorSchema),
});

export type BetaTemplateMeta = z.infer<typeof BetaTemplateMetaSchema>;

export const BetaDraftStatusSchema = z.enum(['draft', 'completed']);
export type BetaDraftStatus = z.infer<typeof BetaDraftStatusSchema>;

export const BetaDraftCompletionReasonSchema = z.enum([
  'published',
  'zip-exported',
]);
export type BetaDraftCompletionReason = z.infer<
  typeof BetaDraftCompletionReasonSchema
>;

export const BetaDraftSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  status: BetaDraftStatusSchema,
  completionReason: BetaDraftCompletionReasonSchema.optional(),
  completedAt: z.string().optional(),
  betaArchetype: BetaArchetypeIdSchema,
  updatedAt: z.string(),
});

export type BetaDraftSummary = z.infer<typeof BetaDraftSummarySchema>;

export const BETA_BASE_TEMPLATE_FALLBACK: Record<BetaArchetypeId, TemplateId> = {
  'canva-editorial': 'canva-editorial',
  'bento-grid': 'bento-grid',
  'framer-minimal': 'framer-minimal',
  'creative-showcase': 'creative-showcase',
  'growth-marketer': 'growth-marketer',
  'tech-developer': 'tech-developer',
  'warm-editorial': 'warm-editorial',
  'creative-bold': 'creative-bold',
  'minimal-chic': 'minimal-chic',
  'vibrant-student': 'vibrant-student',
  'artistic-organic': 'artistic-organic',
  'academic-presentation': 'academic-presentation',
  'medical-ruby': 'medical-ruby',
  'clinical-navy': 'clinical-navy',
  'pedagogical-mauve': 'pedagogical-mauve',
  'content-creator': 'content-creator',
  'oceanic-teal': 'oceanic-teal',
  'educational-terracotta': 'educational-terracotta',
  'pedagogical-rose': 'pedagogical-rose',
  'assignment-dossier': 'canva-editorial',
  'study-scrapbook': 'creative-bold',
  'swiss-casestudy': 'framer-minimal',
  'academic-bento': 'bento-grid',
  'editorial-magazine': 'warm-editorial',
  'academic-print-cv': 'academic-presentation',
  'folio-flow': 'folio-flow',
  'studio-atelier': 'studio-atelier',
  'contour-telemetry': 'contour-telemetry',
  'cyber-lanyard': 'cyber-lanyard',
  'kinetic-gallery': 'kinetic-gallery',
};

export function isOriginalTempArchetype(
  id: BetaArchetypeId,
): id is TemplateId {
  return !BetaNewArchetypeIdSchema.safeParse(id).success;
}

export function resolveBaseTemplateId(id: BetaArchetypeId): TemplateId {
  return BETA_BASE_TEMPLATE_FALLBACK[id] ?? 'canva-editorial';
}
