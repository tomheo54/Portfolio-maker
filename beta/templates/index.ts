export { BETA_TEMPLATE_CATALOG } from '@beta/core/catalog';

export {
  BetaTemplateRenderer,
  type BetaTemplateRendererProps,
} from './BetaTemplateRenderer';

export {
  BetaTemplateMiniature,
  type BetaTemplateMiniatureProps,
} from './BetaTemplateMiniature';

export {
  TempArchetypeBridge,
  type TempArchetypeBridgeProps,
} from './TempArchetypeBridge';

export {
  AssignmentDossierTemplate,
  type BetaArchetypeTemplateProps,
} from './archetypes/AssignmentDossierTemplate';
export { StudyScrapbookTemplate } from './archetypes/StudyScrapbookTemplate';
export { SwissCaseStudyTemplate } from './archetypes/SwissCaseStudyTemplate';
export { AcademicBentoTemplate } from './archetypes/AcademicBentoTemplate';
export { EditorialMagazineTemplate } from './archetypes/EditorialMagazineTemplate';
export { AcademicPrintCvTemplate } from './archetypes/AcademicPrintCvTemplate';

export {
  safeImgSrc,
  safeHref,
  safeDocxHref,
  safeVideoUrl,
  safeCssColor,
  safeFontFamily,
} from './shared/sanitize';
