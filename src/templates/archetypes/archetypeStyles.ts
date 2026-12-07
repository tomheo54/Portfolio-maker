import type React from 'react';
import type { TemplateId, ThemeConfig } from '@/schema/portfolio.schema';
import { isDarkColor, type MediaFrameVariant } from '@/components/visual-primitives';

export type ArchetypeNavVariant =
  | 'canva-pills'
  | 'minimal-bar'
  | 'terminal-bar'
  | 'badge-bar';

export type ArchetypeDividerVariant =
  | 'sparkles'
  | 'bento-dots'
  | 'hairline'
  | 'exhibit-bar'
  | 'kpi-rule'
  | 'code-comment';

export interface ArchetypeProfile {
  id: TemplateId;
  badgeLabel: string;
  frameVariant: MediaFrameVariant;
  navVariant: ArchetypeNavVariant;
  showSlideNumbers: boolean;
  slideLabelPrefix: string;
  dividerVariant: ArchetypeDividerVariant;
  wrapperClassName: string;
  alternateProjectMedia: boolean;
  heroLayoutMode:
    | 'editorial'
    | 'bento'
    | 'minimal'
    | 'exhibit'
    | 'growth'
    | 'terminal'
    | 'medical-arch'
    | 'clinical-dossier'
    | 'creator-cover'
    | 'academic-monograph'
    | 'pedagogical-journal';
}

export const ARCHETYPE_PROFILES: Record<TemplateId, ArchetypeProfile> = {
  'canva-editorial': {
    id: 'canva-editorial',
    badgeLabel: 'Editorial',
    frameVariant: 'rounded-card',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Slide',
    dividerVariant: 'sparkles',
    wrapperClassName: '',
    alternateProjectMedia: false,
    heroLayoutMode: 'editorial',
  },
  'bento-grid': {
    id: 'bento-grid',
    badgeLabel: 'Bento',
    frameVariant: 'rounded-card',
    navVariant: 'badge-bar',
    showSlideNumbers: false,
    slideLabelPrefix: 'Module',
    dividerVariant: 'bento-dots',
    wrapperClassName: '',
    alternateProjectMedia: false,
    heroLayoutMode: 'bento',
  },
  'framer-minimal': {
    id: 'framer-minimal',
    badgeLabel: 'Minimal',
    frameVariant: 'rounded-card',
    navVariant: 'minimal-bar',
    showSlideNumbers: false,
    slideLabelPrefix: 'Section',
    dividerVariant: 'hairline',
    wrapperClassName: '',
    alternateProjectMedia: false,
    heroLayoutMode: 'minimal',
  },
  'creative-showcase': {
    id: 'creative-showcase',
    badgeLabel: 'Showcase',
    frameVariant: 'polaroid',
    navVariant: 'canva-pills',
    showSlideNumbers: true,
    slideLabelPrefix: 'Exhibit',
    dividerVariant: 'exhibit-bar',
    wrapperClassName: '',
    alternateProjectMedia: true,
    heroLayoutMode: 'exhibit',
  },
  'growth-marketer': {
    id: 'growth-marketer',
    badgeLabel: 'Growth KPI',
    frameVariant: 'macbook-mockup',
    navVariant: 'badge-bar',
    showSlideNumbers: false,
    slideLabelPrefix: 'Case',
    dividerVariant: 'kpi-rule',
    wrapperClassName: '',
    alternateProjectMedia: false,
    heroLayoutMode: 'growth',
  },
  'tech-developer': {
    id: 'tech-developer',
    badgeLabel: '~/dev',
    frameVariant: 'macbook-mockup',
    navVariant: 'terminal-bar',
    showSlideNumbers: false,
    slideLabelPrefix: 'Module',
    dividerVariant: 'code-comment',
    wrapperClassName: '',
    alternateProjectMedia: false,
    heroLayoutMode: 'terminal',
  },
  'warm-editorial': {
    id: 'warm-editorial',
    badgeLabel: 'Warm Editorial',
    frameVariant: 'arch-window',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Slide',
    dividerVariant: 'sparkles',
    wrapperClassName: '',
    alternateProjectMedia: false,
    heroLayoutMode: 'editorial',
  },
  'creative-bold': {
    id: 'creative-bold',
    badgeLabel: 'Creative Bold',
    frameVariant: 'polaroid',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Project',
    dividerVariant: 'sparkles',
    wrapperClassName: '',
    alternateProjectMedia: true,
    heroLayoutMode: 'editorial',
  },
  'minimal-chic': {
    id: 'minimal-chic',
    badgeLabel: 'Minimal Chic',
    frameVariant: 'rounded-card',
    navVariant: 'minimal-bar',
    showSlideNumbers: false,
    slideLabelPrefix: 'Section',
    dividerVariant: 'hairline',
    wrapperClassName: '',
    alternateProjectMedia: false,
    heroLayoutMode: 'minimal',
  },
  'vibrant-student': {
    id: 'vibrant-student',
    badgeLabel: 'Vibrant Student',
    frameVariant: 'arch-window',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Project',
    dividerVariant: 'sparkles',
    wrapperClassName: '',
    alternateProjectMedia: false,
    heroLayoutMode: 'editorial',
  },
  'artistic-organic': {
    id: 'artistic-organic',
    badgeLabel: 'Artistic Organic',
    frameVariant: 'cutout-blob',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Project',
    dividerVariant: 'sparkles',
    wrapperClassName: '',
    alternateProjectMedia: true,
    heroLayoutMode: 'editorial',
  },
  'academic-presentation': {
    id: 'academic-presentation',
    badgeLabel: 'Academic Presentation',
    frameVariant: 'rounded-card',
    navVariant: 'badge-bar',
    showSlideNumbers: true,
    slideLabelPrefix: 'Slide',
    dividerVariant: 'hairline',
    wrapperClassName: '',
    alternateProjectMedia: false,
    heroLayoutMode: 'editorial',
  },
  'medical-ruby': {
    id: 'medical-ruby',
    badgeLabel: 'Medical Ruby',
    frameVariant: 'arch-window',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Chuyên môn',
    dividerVariant: 'sparkles',
    wrapperClassName: 'theme-medical-ruby',
    alternateProjectMedia: false,
    heroLayoutMode: 'medical-arch',
  },
  'clinical-navy': {
    id: 'clinical-navy',
    badgeLabel: 'Clinical Navy',
    frameVariant: 'rounded-card',
    navVariant: 'badge-bar',
    showSlideNumbers: false,
    slideLabelPrefix: 'Case',
    dividerVariant: 'hairline',
    wrapperClassName: 'theme-clinical-navy',
    alternateProjectMedia: false,
    heroLayoutMode: 'clinical-dossier',
  },
  'pedagogical-mauve': {
    id: 'pedagogical-mauve',
    badgeLabel: 'Pedagogical Mauve',
    frameVariant: 'rounded-card',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Giáo án',
    dividerVariant: 'sparkles',
    wrapperClassName: 'theme-pedagogical-mauve',
    alternateProjectMedia: true,
    heroLayoutMode: 'pedagogical-journal',
  },
  'content-creator': {
    id: 'content-creator',
    badgeLabel: 'Content Creator',
    frameVariant: 'polaroid',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Story',
    dividerVariant: 'sparkles',
    wrapperClassName: 'theme-content-creator',
    alternateProjectMedia: true,
    heroLayoutMode: 'creator-cover',
  },
  'oceanic-teal': {
    id: 'oceanic-teal',
    badgeLabel: 'Oceanic Teal',
    frameVariant: 'rounded-card',
    navVariant: 'badge-bar',
    showSlideNumbers: false,
    slideLabelPrefix: 'Project',
    dividerVariant: 'hairline',
    wrapperClassName: 'theme-oceanic-teal',
    alternateProjectMedia: false,
    heroLayoutMode: 'editorial',
  },
  'educational-terracotta': {
    id: 'educational-terracotta',
    badgeLabel: 'Educational Terracotta',
    frameVariant: 'arch-window',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Nghiên cứu',
    dividerVariant: 'sparkles',
    wrapperClassName: 'theme-educational-terracotta',
    alternateProjectMedia: false,
    heroLayoutMode: 'academic-monograph',
  },
  'pedagogical-rose': {
    id: 'pedagogical-rose',
    badgeLabel: 'Pedagogical Rose',
    frameVariant: 'rounded-card',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Giáo án',
    dividerVariant: 'sparkles',
    wrapperClassName: 'theme-pedagogical-rose',
    alternateProjectMedia: true,
    heroLayoutMode: 'pedagogical-journal',
  },
  'assignment-dossier': {
    id: 'assignment-dossier',
    badgeLabel: 'Assignment Dossier',
    frameVariant: 'rounded-card',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Hồ sơ',
    dividerVariant: 'sparkles',
    wrapperClassName: 'theme-assignment-dossier',
    alternateProjectMedia: false,
    heroLayoutMode: 'editorial',
  },
  'study-scrapbook': {
    id: 'study-scrapbook',
    badgeLabel: 'Study Scrapbook',
    frameVariant: 'polaroid',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Trang',
    dividerVariant: 'sparkles',
    wrapperClassName: 'theme-study-scrapbook',
    alternateProjectMedia: true,
    heroLayoutMode: 'editorial',
  },
  'swiss-casestudy': {
    id: 'swiss-casestudy',
    badgeLabel: 'Swiss Case Study',
    frameVariant: 'rounded-card',
    navVariant: 'minimal-bar',
    showSlideNumbers: true,
    slideLabelPrefix: 'Case',
    dividerVariant: 'hairline',
    wrapperClassName: 'theme-swiss-casestudy',
    alternateProjectMedia: false,
    heroLayoutMode: 'minimal',
  },
  'academic-bento': {
    id: 'academic-bento',
    badgeLabel: 'Academic Bento',
    frameVariant: 'rounded-card',
    navVariant: 'badge-bar',
    showSlideNumbers: false,
    slideLabelPrefix: 'Mục',
    dividerVariant: 'bento-dots',
    wrapperClassName: 'theme-academic-bento',
    alternateProjectMedia: false,
    heroLayoutMode: 'bento',
  },
  'editorial-magazine': {
    id: 'editorial-magazine',
    badgeLabel: 'Editorial Magazine',
    frameVariant: 'rounded-card',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Bài',
    dividerVariant: 'sparkles',
    wrapperClassName: 'theme-editorial-magazine',
    alternateProjectMedia: true,
    heroLayoutMode: 'editorial',
  },
  'academic-print-cv': {
    id: 'academic-print-cv',
    badgeLabel: 'Academic Print CV',
    frameVariant: 'rounded-card',
    navVariant: 'minimal-bar',
    showSlideNumbers: false,
    slideLabelPrefix: 'Mục',
    dividerVariant: 'hairline',
    wrapperClassName: 'theme-academic-print-cv',
    alternateProjectMedia: false,
    heroLayoutMode: 'academic-monograph',
  },
  'folio-flow': {
    id: 'folio-flow',
    badgeLabel: 'FolioFlow Modern',
    frameVariant: 'rounded-card',
    navVariant: 'canva-pills',
    showSlideNumbers: false,
    slideLabelPrefix: 'Flow',
    dividerVariant: 'sparkles',
    wrapperClassName: 'theme-folio-flow',
    alternateProjectMedia: false,
    heroLayoutMode: 'bento',
  },
  'studio-atelier': {
    id: 'studio-atelier',
    badgeLabel: 'Studio Atelier',
    frameVariant: 'rounded-card',
    navVariant: 'canva-pills',
    showSlideNumbers: true,
    slideLabelPrefix: '案件',
    dividerVariant: 'sparkles',
    wrapperClassName: 'theme-studio-atelier',
    alternateProjectMedia: true,
    heroLayoutMode: 'editorial',
  },
  'contour-telemetry': {
    id: 'contour-telemetry',
    badgeLabel: 'Contour Telemetry',
    frameVariant: 'rounded-card',
    navVariant: 'minimal-bar',
    showSlideNumbers: false,
    slideLabelPrefix: 'Telemetry',
    dividerVariant: 'hairline',
    wrapperClassName: 'theme-contour-telemetry',
    alternateProjectMedia: false,
    heroLayoutMode: 'bento',
  },
  'cyber-lanyard': {
    id: 'cyber-lanyard',
    badgeLabel: 'Cyber Lanyard',
    frameVariant: 'rounded-card',
    navVariant: 'terminal-bar',
    showSlideNumbers: false,
    slideLabelPrefix: 'Pass',
    dividerVariant: 'code-comment',
    wrapperClassName: 'theme-cyber-lanyard',
    alternateProjectMedia: false,
    heroLayoutMode: 'editorial',
  },
  'kinetic-gallery': {
    id: 'kinetic-gallery',
    badgeLabel: 'Kinetic Gallery',
    frameVariant: 'rounded-card',
    navVariant: 'minimal-bar',
    showSlideNumbers: true,
    slideLabelPrefix: 'FIG.',
    dividerVariant: 'hairline',
    wrapperClassName: 'theme-kinetic-gallery',
    alternateProjectMedia: true,
    heroLayoutMode: 'exhibit',
  },
};

export function getArchetypeProfile(archetypeId?: TemplateId): ArchetypeProfile {
  return ARCHETYPE_PROFILES[archetypeId ?? 'canva-editorial'] ?? ARCHETYPE_PROFILES['canva-editorial'];
}

export function getFontStack(fontName?: string): string {
  switch (fontName) {
    case 'Playfair Display':
      return 'var(--font-heading), "Playfair Display", Georgia, serif';
    case 'Lora':
      return 'var(--font-lora), "Lora", Georgia, serif';
    case 'Merriweather':
      return '"Merriweather", var(--font-lora), Georgia, serif';
    case 'Plus Jakarta Sans':
      return 'var(--font-jakarta), "Plus Jakarta Sans", sans-serif';
    case 'Space Grotesk':
      return '"Space Grotesk", var(--font-jakarta), sans-serif';
    case 'Cormorant Garamond':
      return 'var(--font-cormorant), "Cormorant Garamond", Georgia, serif';
    case 'Bricolage Grotesque':
      return 'var(--font-bricolage), "Bricolage Grotesque", sans-serif';
    case 'Onest':
      return 'var(--font-onest), "Onest", var(--font-body), "Be Vietnam Pro", system-ui, sans-serif';
    default:
      return 'var(--font-body), "Be Vietnam Pro", system-ui, sans-serif';
  }
}

export interface ThemeTokens {
  isDarkBg: boolean;
  isDarkSurface: boolean;
  borderSubtle: string;
  borderMedium: string;
  positiveAccent: string;
  positiveBg: string;
  mutedTextClass: string;
  cssVariables: Record<string, string>;
  bgClass: string;
  textClass: string;
  cardClass: string;
  accentClass: string;
}

export function getThemeTokens(theme?: Partial<ThemeConfig> | null): ThemeTokens {
  // Respect user theme while preserving canonical Canva Editorial defaults if properties are missing
  const primary = theme?.primaryColor || '#735340';
  const secondary = theme?.secondaryColor || '#5D4037';
  const bg = theme?.backgroundColor || '#FFF3E6';
  const surface = theme?.surfaceColor || '#FFF8F0';
  const text = theme?.textColor || '#3E2723';
  const headingFont = theme?.headingFont || 'Playfair Display';
  const bodyFont = theme?.bodyFont || 'Be Vietnam Pro';

  const isDarkBg = isDarkColor(bg);
  const isDarkSurface = isDarkColor(surface);

  const cssVariables: Record<string, string> = {
    '--primary': primary,
    '--secondary': secondary,
    '--bg': bg,
    '--surface': surface,
    '--text': text,
    '--font-heading': getFontStack(headingFont),
    '--font-body': getFontStack(bodyFont),
  };

  return {
    isDarkBg,
    isDarkSurface,
    borderSubtle: `${text}1A`,
    borderMedium: `${text}2E`,
    positiveAccent: isDarkSurface ? '#34D399' : '#047857',
    positiveBg: isDarkSurface
      ? 'rgba(52, 211, 153, 0.12)'
      : 'rgba(16, 185, 129, 0.10)',
    mutedTextClass: isDarkSurface ? 'text-slate-300' : 'text-stone-600',
    cssVariables,
    bgClass: 'bg-[var(--bg)]',
    textClass: 'text-[var(--text)]',
    cardClass: 'bg-[var(--surface)] text-[var(--text)]',
    accentClass: 'text-[var(--primary)]',
  };
}

export function getRadiusClass(
  borderRadius: ThemeConfig['borderRadius'],
  archetypeId: TemplateId
): string {
  if (borderRadius === 'none') return 'rounded-none';
  if (borderRadius === 'sm' || archetypeId === 'framer-minimal') return 'rounded-xl';
  if (borderRadius === 'md') return 'rounded-2xl';
  if (borderRadius === 'full') return 'rounded-[32px]';
  switch (archetypeId) {
    case 'canva-editorial':
    case 'warm-editorial':
    case 'vibrant-student':
    case 'medical-ruby':
    case 'educational-terracotta':
      return 'rounded-[28px]';
    case 'content-creator':
      return 'rounded-[24px]';
    case 'artistic-organic':
      return 'rounded-[32px]';
    case 'minimal-chic':
    case 'pedagogical-mauve':
    case 'oceanic-teal':
    case 'pedagogical-rose':
      return 'rounded-2xl';
    case 'academic-presentation':
    case 'clinical-navy':
      return 'rounded-xl';
    case 'bento-grid':
      return 'rounded-3xl';
    case 'creative-showcase':
    case 'creative-bold':
      return 'rounded-2xl';
    case 'growth-marketer':
    case 'tech-developer':
      return 'rounded-2xl';
    default:
      return 'rounded-3xl';
  }
}

export function getCardDecoration(
  archetypeId: TemplateId,
  theme: ThemeConfig
): { className: string; style: React.CSSProperties } {
  const radius = getRadiusClass(theme.borderRadius, archetypeId);
  const tokens = getThemeTokens(theme);

  switch (archetypeId) {
    case 'bento-grid':
      return {
        className: `${radius} border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: tokens.borderSubtle,
          boxShadow: '0 2px 10px -2px rgba(0, 0, 0, 0.05)',
        },
      };
    case 'framer-minimal':
      return {
        className: `${radius} border transition-colors duration-200`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: tokens.borderSubtle,
        },
      };
    case 'creative-showcase':
      return {
        className: `${radius} border-2 transition-transform duration-300 hover:-translate-y-0.5`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.textColor}26`,
          boxShadow: `6px 6px 0px ${theme.primaryColor}26`,
        },
      };
    case 'creative-bold':
      return {
        className: `${radius} border-2 transition-transform duration-300 hover:-translate-y-1 hover:rotate-[-0.5deg]`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}40`,
          boxShadow: `4px 4px 0px ${theme.primaryColor}26`,
        },
      };
    case 'minimal-chic':
      return {
        className: `${radius} border transition-colors duration-200 hover:border-slate-400`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: tokens.borderSubtle,
        },
      };
    case 'vibrant-student':
      return {
        className: `${radius} border shadow-sm transition-all duration-200 hover:shadow-md`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}2E`,
          borderLeftWidth: '4px',
          borderLeftColor: theme.primaryColor,
        },
      };
    case 'artistic-organic':
      return {
        className: `${radius} border transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}2B`,
          boxShadow: '0 8px 24px -6px rgba(62, 0, 12, 0.08)',
        },
      };
    case 'academic-presentation':
      return {
        className: `${radius} border shadow-sm transition-all duration-200 hover:shadow-md`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}33`,
          borderTopWidth: '3px',
          borderTopColor: theme.primaryColor,
        },
      };
    case 'warm-editorial':
      return {
        className: `${radius} border transition-all duration-200 hover:shadow-sm`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: tokens.borderSubtle,
        },
      };
    case 'growth-marketer':
      return {
        className: `${radius} border shadow-sm transition-shadow duration-200 hover:shadow-md`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: tokens.borderSubtle,
          borderTopWidth: '4px',
          borderTopColor: theme.primaryColor,
        },
      };
    case 'tech-developer':
      return {
        className: `${radius} border transition-all duration-200 hover:shadow-lg`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}3D`,
          boxShadow: `0 0 0 1px ${theme.primaryColor}12, 0 10px 30px -15px rgba(0,0,0,0.45)`,
        },
      };
    case 'medical-ruby':
      return {
        className: `${radius} border transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}2B`,
          boxShadow: `0 8px 24px -6px ${theme.primaryColor}18`,
        },
      };
    case 'clinical-navy':
      return {
        className: `${radius} border shadow-sm transition-all duration-200 hover:shadow-md`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}24`,
          borderTopWidth: '3px',
          borderTopColor: theme.primaryColor,
        },
      };
    case 'pedagogical-mauve':
      return {
        className: `${radius} border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}2E`,
          boxShadow: `0 6px 20px -4px ${theme.primaryColor}14`,
        },
      };
    case 'content-creator':
      return {
        className: `${radius} border-2 transition-transform duration-300 hover:-translate-y-1`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}38`,
          boxShadow: `4px 4px 0px ${theme.primaryColor}20`,
        },
      };
    case 'oceanic-teal':
      return {
        className: `${radius} border shadow-sm transition-all duration-200 hover:shadow-md`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}28`,
          borderLeftWidth: '4px',
          borderLeftColor: theme.primaryColor,
        },
      };
    case 'educational-terracotta':
      return {
        className: `${radius} border transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}30`,
          boxShadow: `0 8px 24px -6px ${theme.primaryColor}20`,
        },
      };
    case 'pedagogical-rose':
      return {
        className: `${radius} border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.primaryColor}28`,
          boxShadow: `0 6px 18px -4px ${theme.primaryColor}16`,
        },
      };
    case 'assignment-dossier':
    case 'study-scrapbook':
    case 'swiss-casestudy':
    case 'academic-bento':
    case 'editorial-magazine':
    case 'academic-print-cv':
      return {
        className: `${radius} border transition-all duration-200 hover:shadow-md`,
        style: {
          backgroundColor: theme.surfaceColor,
          borderColor: tokens.borderSubtle,
          boxShadow: `0 4px 16px -8px ${theme.textColor}24`,
        },
      };
    case 'canva-editorial':
    default:
      return {
        className: 'bg-transparent',
        style: {
          backgroundColor: 'transparent',
        },
      };
  }
}

export function getBackdropStyle(
  archetypeId: TemplateId,
  theme: ThemeConfig
): React.CSSProperties {
  switch (archetypeId) {
    case 'bento-grid':
      return {
        backgroundImage: `radial-gradient(${theme.textColor}14 1.2px, transparent 1.2px)`,
        backgroundSize: '22px 22px',
      };
    case 'creative-showcase':
      return {
        backgroundImage: `radial-gradient(${theme.primaryColor}1A 1.5px, transparent 1.5px)`,
        backgroundSize: '28px 28px',
      };
    case 'growth-marketer':
      return {
        backgroundImage: `linear-gradient(to right, ${theme.primaryColor}0D 1px, transparent 1px), linear-gradient(to bottom, ${theme.primaryColor}0D 1px, transparent 1px)`,
        backgroundSize: '40px 40px',
      };
    case 'tech-developer':
      return {
        backgroundImage: `linear-gradient(to right, ${theme.primaryColor}14 1px, transparent 1px), linear-gradient(to bottom, ${theme.primaryColor}14 1px, transparent 1px)`,
        backgroundSize: '32px 32px',
      };
    case 'warm-editorial':
      return {
        backgroundImage: `radial-gradient(${theme.primaryColor}14 1.2px, transparent 1.2px)`,
        backgroundSize: '24px 24px',
      };
    case 'creative-bold':
      return {
        backgroundImage: `radial-gradient(${theme.primaryColor}1F 1.5px, transparent 1.5px)`,
        backgroundSize: '26px 26px',
      };
    case 'vibrant-student':
      return {
        backgroundImage: `radial-gradient(${theme.primaryColor}1A 1.2px, transparent 1.2px)`,
        backgroundSize: '20px 20px',
      };
    case 'artistic-organic':
      return {
        backgroundImage: `radial-gradient(${theme.primaryColor}10 2px, transparent 2px)`,
        backgroundSize: '30px 30px',
      };
    case 'academic-presentation':
      return {
        backgroundImage: `linear-gradient(to right, ${theme.primaryColor}0D 1px, transparent 1px), linear-gradient(to bottom, ${theme.primaryColor}0D 1px, transparent 1px)`,
        backgroundSize: '32px 32px',
      };
    case 'medical-ruby':
      return {
        backgroundImage: `radial-gradient(${theme.primaryColor}14 1.2px, transparent 1.2px), radial-gradient(#C29B3818 1px, transparent 1px)`,
        backgroundSize: '24px 24px, 48px 48px',
      };
    case 'clinical-navy':
      return {
        backgroundImage: `linear-gradient(to right, ${theme.primaryColor}12 1px, transparent 1px), linear-gradient(to bottom, ${theme.primaryColor}12 1px, transparent 1px)`,
        backgroundSize: '20px 20px',
      };
    case 'content-creator':
      return {
        backgroundImage: `radial-gradient(${theme.primaryColor}22 1.5px, transparent 1.5px)`,
        backgroundSize: '20px 20px',
      };
    case 'educational-terracotta':
      return {
        backgroundImage: `linear-gradient(to right, #9B302D12 1px, transparent 1px), linear-gradient(to bottom, #9B302D12 1px, transparent 1px)`,
        backgroundSize: '24px 24px',
      };
    case 'assignment-dossier':
      return {
        backgroundImage: `linear-gradient(to right, ${theme.primaryColor}0A 1px, transparent 1px), linear-gradient(to bottom, ${theme.primaryColor}0A 1px, transparent 1px)`,
        backgroundSize: '36px 36px',
      };
    case 'study-scrapbook':
      return {
        backgroundImage: `radial-gradient(${theme.primaryColor}15 1.5px, transparent 1.5px)`,
        backgroundSize: '22px 22px',
      };
    case 'swiss-casestudy':
      return {
        backgroundImage: `linear-gradient(to right, ${theme.textColor}0B 1px, transparent 1px)`,
        backgroundSize: '8.333vw 100%',
      };
    case 'academic-bento':
      return {
        backgroundImage: `radial-gradient(${theme.primaryColor}12 1px, transparent 1px)`,
        backgroundSize: '24px 24px',
      };
    case 'editorial-magazine':
      return {
        backgroundImage: `linear-gradient(to right, ${theme.primaryColor}08 1px, transparent 1px)`,
        backgroundSize: '64px 100%',
      };
    case 'academic-print-cv':
      return {
        backgroundImage: `linear-gradient(to bottom, ${theme.textColor}08 1px, transparent 1px)`,
        backgroundSize: '100% 32px',
      };
    case 'pedagogical-mauve':
    case 'pedagogical-rose':
      return {
        backgroundImage: `radial-gradient(#9B546418 1.2px, transparent 1.2px)`,
        backgroundSize: '18px 18px',
      };
    case 'oceanic-teal':
      return {
        backgroundImage: `radial-gradient(${theme.primaryColor}15 1.2px, transparent 1.2px)`,
        backgroundSize: '22px 22px',
      };
    case 'minimal-chic':
    case 'framer-minimal':
    case 'canva-editorial':
    default:
      return {};
  }
}

export function getArchetypeDefaultVariants(templateId: TemplateId) {
  switch (templateId) {
    case 'medical-ruby':
      return {
        hero: 'medical-arch',
        about: 'medical-license',
        projects: 'medical-spread',
      } as const;
    case 'clinical-navy':
      return {
        hero: 'clinical-dossier',
        about: 'clinical-dossier',
        projects: 'clinical-dossier',
      } as const;
    case 'content-creator':
      return {
        hero: 'creator-cover',
        about: 'creator-profile',
        projects: 'creator-filmstrip',
      } as const;
    case 'educational-terracotta':
      return {
        hero: 'academic-monograph',
        about: 'academic-cv',
        projects: 'academic-monograph',
      } as const;
    case 'pedagogical-mauve':
    case 'pedagogical-rose':
      return {
        hero: 'pedagogical-journal',
        about: 'pedagogical-journal',
        projects: 'lesson-plan',
      } as const;
    case 'bento-grid':
    case 'vibrant-student':
      return {
        hero: 'bento-intro',
        about: 'bento-facts',
        projects: 'bento-projects',
      } as const;
    case 'framer-minimal':
    case 'minimal-chic':
      return {
        hero: 'minimal-center',
        about: 'two-column-bio',
        projects: 'grid',
      } as const;
    case 'growth-marketer':
      return {
        hero: 'editorial-magazine',
        about: 'profile-dashboard',
        projects: 'case-study-cards',
      } as const;
    case 'tech-developer':
      return {
        hero: 'split-left',
        about: 'profile-dashboard',
        projects: 'grid',
      } as const;
    case 'creative-showcase':
    case 'creative-bold':
      return {
        hero: 'editorial-asymmetric',
        about: 'cards',
        projects: 'staggered-cards',
      } as const;
    case 'warm-editorial':
      return {
        hero: 'editorial-asymmetric',
        about: 'editorial-poster',
        projects: 'masonry-gallery',
      } as const;
    case 'artistic-organic':
      return {
        hero: 'editorial-asymmetric',
        about: 'organic',
        projects: 'masonry-gallery',
      } as const;
    case 'academic-presentation':
      return {
        hero: 'editorial-magazine',
        about: 'timeline',
        projects: 'case-study-cards',
      } as const;
    case 'oceanic-teal':
      return {
        hero: 'split-modern',
        about: 'two-column-bio',
        projects: 'grid',
      } as const;
    case 'assignment-dossier':
      return {
        hero: 'editorial-asymmetric',
        about: 'cards',
        projects: 'case-study-cards',
      } as const;
    case 'study-scrapbook':
      return {
        hero: 'centered',
        about: 'cards',
        projects: 'masonry-gallery',
      } as const;
    case 'swiss-casestudy':
      return {
        hero: 'minimal-center',
        about: 'two-column-bio',
        projects: 'case-study-cards',
      } as const;
    case 'academic-bento':
      return {
        hero: 'bento-intro',
        about: 'bento-facts',
        projects: 'bento-projects',
      } as const;
    case 'editorial-magazine':
      return {
        hero: 'editorial-magazine',
        about: 'editorial-poster',
        projects: 'masonry-gallery',
      } as const;
    case 'academic-print-cv':
      return {
        hero: 'academic-monograph',
        about: 'academic-cv',
        projects: 'academic-monograph',
      } as const;
    case 'folio-flow':
      return {
        hero: 'editorial-asymmetric',
        about: 'two-column-bio',
        projects: 'staggered-cards',
      } as const;
    case 'studio-atelier':
      return {
        hero: 'editorial-magazine',
        about: 'spotlight',
        projects: 'case-study-cards',
      } as const;
    case 'contour-telemetry':
      return {
        hero: 'bento-intro',
        about: 'bento-facts',
        projects: 'case-study-cards',
      } as const;
    case 'cyber-lanyard':
      return {
        hero: 'split-modern',
        about: 'profile-dashboard',
        projects: 'grid',
      } as const;
    case 'kinetic-gallery':
      return {
        hero: 'editorial-asymmetric',
        about: 'editorial-poster',
        projects: 'staggered-cards',
      } as const;
    case 'canva-editorial':
    default:
      return {
        hero: 'canva-cover',
        about: 'story-card',
        projects: 'canva-slide-showcase',
      } as const;
  }
}

export function formatSectionEyebrow(
  archetypeId: TemplateId,
  indexLabel: string,
  text: string
): string {
  switch (archetypeId) {
    case 'bento-grid':
      return `${indexLabel} // ${text}`;
    case 'framer-minimal':
      return `${indexLabel} — ${text}`;
    case 'creative-showcase':
      return `EXHIBIT • ${text}`;
    case 'growth-marketer':
      return `CASE METRICS • ${text}`;
    case 'tech-developer':
      return `// ${indexLabel}. ${text.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    case 'warm-editorial':
      return `${indexLabel}. ${text}`;
    case 'creative-bold':
      return `★ ${text}`;
    case 'minimal-chic':
      return `${indexLabel} — ${text}`;
    case 'vibrant-student':
      return `PROJECT ${indexLabel} // ${text}`;
    case 'artistic-organic':
      return `~ ${text} ~`;
    case 'academic-presentation':
      return `RESEARCH ${indexLabel} • ${text}`;
    case 'medical-ruby':
      return `${indexLabel}. ${text}`;
    case 'clinical-navy':
      return `CASE ${indexLabel} • ${text}`;
    case 'pedagogical-mauve':
      return `${indexLabel} ✦ ${text}`;
    case 'educational-terracotta':
      return `EDU ${indexLabel} // ${text}`;
    case 'pedagogical-rose':
      return `${indexLabel} • ${text}`;
    case 'content-creator':
      return `STORY ${indexLabel} ★ ${text}`;
    case 'oceanic-teal':
      return `${indexLabel} — ${text}`;
    case 'assignment-dossier':
      return `DOSSIER ${indexLabel} • ${text}`;
    case 'study-scrapbook':
      return `${indexLabel} ✦ ${text}`;
    case 'swiss-casestudy':
      return `CASE ${indexLabel} / ${text}`;
    case 'academic-bento':
      return `${indexLabel} // ${text}`;
    case 'editorial-magazine':
      return `${indexLabel}. ${text}`;
    case 'academic-print-cv':
      return `${indexLabel} — ${text}`;
    case 'folio-flow':
      return `${indexLabel}. / ${text}`;
    case 'studio-atelier':
      return `ATELIER ${indexLabel} · ${text}`;
    case 'contour-telemetry':
      return `${indexLabel} // ${text.toUpperCase()}`;
    case 'cyber-lanyard':
      return `> ${indexLabel} // ${text}`;
    case 'kinetic-gallery':
      return `FIG. ${indexLabel} — ${text}`;
    case 'canva-editorial':
    default:
      return text;
  }
}
