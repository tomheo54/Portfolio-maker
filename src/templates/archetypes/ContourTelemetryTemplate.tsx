'use client';

import React, { useId, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Menu,
  Phone,
  PlayCircle,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import type {
  AboutSection,
  ContactSection,
  EducationSection,
  ExperienceSection,
  HeroSection,
  PortfolioSection,
  ProjectItem,
  ProjectsSection,
  SkillsSection,
} from '@/schema/portfolio.schema';
import {
  BackgroundIllustrationLayer,
  SectionMotif,
} from '@/components/visual-primitives/BackgroundIllustrationLayer';
import { VisualEffectsLayer } from '@/components/visual-primitives/VisualEffectsLayer';
import { isDarkColor } from '@/components/visual-primitives/colorUtils';
import { AssignmentDetailModal } from '@/templates/blocks/AssignmentDetailModal';
import { getVisibleSkillCategories } from '@/templates/blocks/skills-visibility';
import { getFontStack, getThemeTokens } from './archetypeStyles';
import type { ArchetypeTemplateProps } from './TemplateShell';

const DEFAULT_SECTION_LABELS: Record<PortfolioSection['type'], string> = {
  hero: 'Tổng quan',
  about: 'Giới thiệu',
  projects: 'Dự án',
  skills: 'Kỹ năng',
  experience: 'Kinh nghiệm',
  education: 'Học vấn',
  contact: 'Liên hệ',
};

function sanitizeHref(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  if (
    (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
    trimmed.startsWith('#') ||
    /^(https?:|mailto:|tel:)/i.test(trimmed)
  ) {
    return trimmed;
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return undefined;
  }
  return `https://${trimmed}`;
}

function sanitizeImgSrc(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  if (
    (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
    /^https?:/i.test(trimmed) ||
    /^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml);/i.test(trimmed)
  ) {
    return trimmed;
  }
  return undefined;
}

function getSectionNavLabel(section: PortfolioSection): string {
  if ('title' in section && section.title.trim()) {
    return section.title.trim();
  }
  return DEFAULT_SECTION_LABELS[section.type];
}

function CornerBrackets({
  color,
  size = 10,
}: {
  color: string;
  size?: number;
}) {
  const styleBase: React.CSSProperties = {
    width: size,
    height: size,
    borderColor: color,
  };
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 border-l-2 border-t-2"
        style={styleBase}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 border-r-2 border-t-2"
        style={styleBase}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 border-b-2 border-l-2"
        style={styleBase}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 border-b-2 border-r-2"
        style={styleBase}
      />
    </>
  );
}

function TopographicOverlay({
  patternId,
  strokeColor,
  opacity,
}: {
  patternId: string;
  strokeColor: string;
  opacity: number;
}) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      style={{ opacity }}
    >
      <defs>
        <pattern
          id={patternId}
          width="260"
          height="260"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M-20 42 C 30 12, 92 18, 130 56 C 168 94, 224 92, 280 42"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.15"
          />
          <path
            d="M-20 82 C 36 46, 98 52, 136 92 C 174 132, 226 128, 280 82"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1"
          />
          <path
            d="M14 148 C 44 102, 112 96, 154 136 C 194 174, 232 212, 178 242 C 122 272, 40 244, 14 198 C 2 178, 4 162, 14 148 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.1"
          />
          <path
            d="M46 156 C 68 126, 112 124, 140 150 C 168 176, 188 202, 152 220 C 116 238, 62 218, 46 188 C 38 174, 38 166, 46 156 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.95"
          />
          <path
            d="M78 168 C 92 152, 116 152, 130 166 C 144 180, 144 196, 126 202 C 106 208, 72 194, 78 168 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.9"
          />
          <path
            d="M180 -10 C 204 28, 236 40, 272 20"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.95"
          />
          <path
            d="M-10 226 C 28 248, 64 256, 98 272"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.95"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}

function TelemetrySparkline({
  uid,
  color,
  accent,
}: {
  uid: string;
  color: string;
  accent: string;
}) {
  const gradId = `ct-spark-fill-${uid}`;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 32"
      className="h-8 w-28 shrink-0 overflow-visible"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M2 24 L18 20 L34 22 L50 13 L66 16 L84 7 L102 10 L116 4 L116 30 L2 30 Z"
        fill={`url(#${gradId})`}
      />
      <path
        d="M2 24 L18 20 L34 22 L50 13 L66 16 L84 7 L102 10 L116 4"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="116" cy="4" r="3" fill={accent} />
    </svg>
  );
}

function ChamferedButton({
  href,
  onClick,
  bg,
  color,
  children,
  className = '',
}: {
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
  bg: string;
  color: string;
  children: React.ReactNode;
  className?: string;
}) {
  const inner = (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-transform duration-200 group-hover:scale-[1.015]"
        style={{
          backgroundColor: bg,
          clipPath:
            'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))',
        }}
      />
      <span
        className="relative z-10 inline-flex items-center gap-2"
        style={{ color }}
      >
        {children}
      </span>
    </>
  );

  const sharedClass = `group relative inline-flex min-h-[44px] cursor-pointer items-center justify-center px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] transition-opacity hover:opacity-95 ${className}`;

  if (href) {
    const isExternal = /^https?:/i.test(href);
    return (
      <a
        href={href}
        onClick={onClick}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
        className={sharedClass}
      >
        {inner}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={sharedClass}>
      {inner}
    </button>
  );
}

export const ContourTelemetryTemplate: React.FC<ArchetypeTemplateProps> = ({
  document: doc,
  editable = false,
  activeSectionIndex = null,
  onSelectSection,
}) => {
  const uid = useId().replace(/:/g, '');
  const [showAura, setShowAura] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null,
  );
  const [leadMediaIndex, setLeadMediaIndex] = useState(0);

  const { theme, sections, profileOwner } = doc;
  const tokens = getThemeTokens(theme);

  // Signature palette with full theme override support
  const lightBg = theme.backgroundColor || '#EEF3F4';
  const lightSurface = theme.surfaceColor || '#FFFFFF';
  const lightInk = isDarkColor(lightBg)
    ? '#F8FAFC'
    : theme.textColor || '#0B1026';
  const darkBandBg = '#0B1026';
  const darkBandSurface = '#121A3A';
  const darkBandInk = '#F1F5F9';
  const teal = theme.primaryColor || '#0E7490';
  const onTeal = isDarkColor(teal) ? '#FFFFFF' : '#0B1026';
  const amber = theme.secondaryColor || '#D97706';
  const amberOnDark = '#F59E0B';
  const amberOnLight = isDarkColor(lightBg) ? '#FBBF24' : '#B45309';

  const heroSec = sections.find((s): s is HeroSection => s.type === 'hero');
  const aboutSec = sections.find((s): s is AboutSection => s.type === 'about');
  const projSec = sections.find(
    (s): s is ProjectsSection => s.type === 'projects',
  );
  const skillsSec = sections.find(
    (s): s is SkillsSection => s.type === 'skills',
  );
  const expSec = sections.find(
    (s): s is ExperienceSection => s.type === 'experience',
  );
  const eduSec = sections.find(
    (s): s is EducationSection => s.type === 'education',
  );
  const contactSec = sections.find(
    (s): s is ContactSection => s.type === 'contact',
  );

  const brandName =
    profileOwner?.fullName || heroSec?.fullName || doc.seo.title || 'Telemetry';
  const email = aboutSec?.contactInfo?.email?.trim();
  const safeEmailHref = email ? sanitizeHref(`mailto:${email}`) : undefined;
  const avatarSrc = sanitizeImgSrc(
    heroSec?.avatar?.url || profileOwner?.avatarUrl,
  );

  const allProjects = useMemo(() => projSec?.projects ?? [], [projSec]);
  const selectedProjectIndex = useMemo(() => {
    if (!selectedProject) return 0;
    const idx = allProjects.findIndex((p) => p.id === selectedProject.id);
    return idx >= 0 ? idx : 0;
  }, [allProjects, selectedProject]);

  const visibleSkillCategories = useMemo(
    () => (skillsSec ? getVisibleSkillCategories(skillsSec) : []),
    [skillsSec],
  );
  const totalSkillsCount = useMemo(
    () =>
      visibleSkillCategories.reduce(
        (acc, { category }) => acc + (category.skills?.length ?? 0),
        0,
      ),
    [visibleSkillCategories],
  );

  const navItems = useMemo(() => {
    const seen = new Set<PortfolioSection['type']>();
    return sections
      .filter((s) => {
        if (seen.has(s.type)) return false;
        seen.add(s.type);
        return s.type !== 'hero';
      })
      .map((s) => ({
        id: s.type,
        label: getSectionNavLabel(s),
      }));
  }, [sections]);

  // Precompute first occurrence index per section.type for duplicate-safe DOM ids
  const firstTypeIndex = useMemo(() => {
    const map = new Map<PortfolioSection['type'], number>();
    sections.forEach((s, idx) => {
      if (!map.has(s.type)) {
        map.set(s.type, idx);
      }
    });
    return map;
  }, [sections]);

  const topPublicDockActive =
    !editable && theme.tableOfContents?.placement === 'top';

  const scrollToAnchor = (
    e: React.MouseEvent<HTMLAnchorElement>,
    anchorId: string,
  ) => {
    if (!anchorId.startsWith('#')) return;
    const target = window.document.getElementById(anchorId.slice(1));
    if (target) {
      e.preventDefault();
      setMobileMenuOpen(false);
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const rootStyle: React.CSSProperties = {
    backgroundColor: lightBg,
    color: lightInk,
    fontFamily: getFontStack(theme.bodyFont || 'Be Vietnam Pro'),
    ['--font-heading' as string]: getFontStack(
      theme.headingFont || 'Bricolage Grotesque',
    ),
    ...tokens.cssVariables,
  };

  const buildSectionWrapperProps = (
    section: PortfolioSection,
    idx: number,
    defaultBg: string,
    defaultText: string,
    defaultSurface: string,
  ) => {
    const isFirstOfType = firstTypeIndex.get(section.type) === idx;
    const isSelected = editable && activeSectionIndex === idx;
    const headingFont = getFontStack(
      section.headingFont ?? theme.headingFont ?? 'Bricolage Grotesque',
    );
    const bodyFont = getFontStack(
      section.bodyFont ?? theme.bodyFont ?? 'Be Vietnam Pro',
    );

    return {
      id: isFirstOfType ? section.type : undefined,
      'data-section-type': section.type,
      'data-section-motif': section.motif ?? 'none',
      'data-section-custom-background': section.backgroundColor
        ? 'true'
        : 'false',
      'data-section-custom-surface': section.surfaceColor ? 'true' : 'false',
      'data-section-custom-heading-color': section.headingColor
        ? 'true'
        : 'false',
      'data-section-custom-text-color': section.textColor ? 'true' : 'false',
      onClick: editable
        ? (e: React.MouseEvent) => {
            e.stopPropagation();
            onSelectSection?.(idx);
          }
        : undefined,
      className: `relative scroll-mt-20 transition-shadow ${
        editable
          ? 'cursor-pointer hover:ring-2 hover:ring-inset hover:ring-[#0E7490]/50'
          : ''
      } ${
        isSelected
          ? 'ring-2 ring-inset ring-[#D97706] shadow-inner'
          : ''
      }`,
      style: {
        backgroundColor: section.backgroundColor || defaultBg,
        color: section.textColor || defaultText,
        fontFamily: bodyFont,
        ['--font-heading' as string]: headingFont,
        ['--section-heading-color' as string]:
          section.headingColor || undefined,
        ['--section-text-color' as string]: section.textColor || undefined,
        ['--section-surface-color' as string]:
          section.surfaceColor || defaultSurface,
      } as React.CSSProperties,
    };
  };

  const renderSectionTags = (section: PortfolioSection, darkBand: boolean) => {
    if (!section.tags || section.tags.length === 0) return null;
    const accent = section.accentColor || teal;
    return (
      <div className="relative z-10 mx-auto mt-6 flex max-w-6xl flex-wrap gap-2 px-4 sm:px-6 lg:px-8">
        {section.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-sm border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider"
            style={{
              borderColor: darkBand
                ? 'rgba(248, 250, 252, 0.24)'
                : `${accent}45`,
              color: darkBand ? '#E2E8F0' : accent,
              backgroundColor: darkBand
                ? 'rgba(255, 255, 255, 0.06)'
                : `${accent}10`,
            }}
          >
            #{tag.replace(/^#+/, '')}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div
      style={rootStyle}
      data-effect-tilt={theme.effects?.enableTilt ? 'enabled' : 'disabled'}
      data-effect-glow={theme.effects?.enableGlow ? 'enabled' : 'disabled'}
      data-effect-parallax={
        theme.effects?.enableParallax ? 'enabled' : 'disabled'
      }
      data-effect-float={theme.effects?.enableFloat ? 'enabled' : 'disabled'}
      data-effect-sparkles={
        theme.effects?.enableSparkles ? 'enabled' : 'disabled'
      }
      className={`theme-contour-telemetry relative min-h-screen w-full overflow-x-clip antialiased ${
        !editable ? 'pb-20' : ''
      }`}
    >
      <style>{`
        @keyframes ctPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(0.85); }
        }
        @keyframes ctAuraBreathe {
          0%, 100% { transform: scale(0.96); }
          50% { transform: scale(1.05); }
        }
        @keyframes ctAuraOrbit {
          to { transform: rotate(360deg); }
        }
        .ct-pulse-dot { animation: ctPulse 2.4s ease-in-out infinite; }
        .ct-aura-pulse { animation: ctAuraBreathe 5s ease-in-out infinite; }
        .ct-aura-orbit { animation: ctAuraOrbit 36s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .ct-pulse-dot { animation: none !important; }
          .ct-aura-pulse { animation: none !important; }
          .ct-aura-orbit { animation: none !important; }
          .ct-aura-transition { transition: none !important; }
        }
      `}</style>

      {/* Global Topographic Contour Pattern (contained inside root, never fixed) */}
      <TopographicOverlay
        patternId={`ct-topo-light-${uid}`}
        strokeColor={lightInk}
        opacity={0.06}
      />

      {/* Shared Studio Background Illustration & Visual Effects Layers */}
      <BackgroundIllustrationLayer
        config={theme.backgroundIllustration}
        primaryColor={teal}
      />
      <VisualEffectsLayer
        effects={theme.effects}
        primaryColor={teal}
        secondaryColor={amber}
      />

      {/* Floating Glass Pill Navbar */}
      <header
        className={`${
          topPublicDockActive ? 'relative pt-14' : 'sticky top-0 pt-3 sm:pt-4'
        } z-30 mx-auto max-w-6xl px-3 sm:px-6 lg:px-8 no-print`}
      >
        <div
          className="relative flex items-center justify-between gap-3 rounded-full border px-3.5 py-2 shadow-md backdrop-blur-md sm:px-5"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.90)',
            borderColor: 'rgba(11, 16, 38, 0.14)',
            color: '#0B1026',
          }}
        >
          {/* Left: Brand */}
          <a
            href="#hero"
            onClick={(e) => scrollToAnchor(e, '#hero')}
            className="flex min-w-0 items-center gap-2.5 rounded-full py-1 pr-2"
          >
            <span
              className="ct-pulse-dot h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: teal }}
              aria-hidden="true"
            />
            <span
              className="max-w-[165px] truncate text-sm font-extrabold uppercase tracking-tight sm:max-w-[220px]"
              style={{
                fontFamily: getFontStack(
                  theme.headingFont || 'Bricolage Grotesque',
                ),
              }}
            >
              {brandName}
            </span>
          </a>

          {/* Center: Section Links (Desktop) */}
          <nav
            aria-label="Điều hướng phần"
            className="hidden items-center gap-1 md:flex"
          >
            {navItems.slice(0, 6).map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => scrollToAnchor(e, `#${item.id}`)}
                className="inline-flex min-h-[36px] items-center rounded-full px-3 py-1 text-xs font-semibold tracking-wide text-[#0B1026]/80 transition-colors hover:bg-[#0B1026]/5 hover:text-[#0B1026]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right: Midnight Navy Pill CTA + Mobile Toggle */}
          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={
                contactSec
                  ? '#contact'
                  : safeEmailHref || '#projects'
              }
              onClick={(e) => {
                if (contactSec) {
                  scrollToAnchor(e, '#contact');
                } else if (!safeEmailHref) {
                  scrollToAnchor(e, '#projects');
                }
              }}
              className="hidden min-h-[36px] items-center gap-1.5 rounded-full bg-[#0B1026] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90 sm:inline-flex"
            >
              <span>Liên hệ</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#0B1026]/15 bg-white text-[#0B1026] transition-colors hover:bg-[#EEF3F4] md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Clean 375px Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className="mt-2 rounded-2xl border bg-white/95 p-3 shadow-xl backdrop-blur-md md:hidden"
            style={{
              borderColor: 'rgba(11, 16, 38, 0.14)',
              color: '#0B1026',
            }}
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => scrollToAnchor(e, `#${item.id}`)}
                  className="flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2 text-sm font-semibold text-[#0B1026] hover:bg-[#EEF3F4]"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="h-4 w-4 opacity-50" />
                </a>
              ))}
              <a
                href={contactSec ? '#contact' : safeEmailHref || '#projects'}
                onClick={(e) => {
                  if (contactSec) scrollToAnchor(e, '#contact');
                  else setMobileMenuOpen(false);
                }}
                className="mt-1 flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0B1026] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-white"
              >
                <span>Liên hệ ngay</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {sections.map((section, idx) => {
          const sectionAccent = section.accentColor || teal;

          if (section.type === 'hero') {
            const hero = section;
            const latestProject = allProjects[0];
            const primaryCta = hero.ctaButtons?.[0];
            const ctaHref =
              sanitizeHref(primaryCta?.href) ||
              (allProjects.length > 0 ? '#projects' : '#about');
            const locationText =
              aboutSec?.contactInfo?.location?.trim() || 'Việt Nam';
            const roleOrEduText = eduSec?.items?.[0]
              ? `${eduSec.items[0].degree} · ${eduSec.items[0].school}`
              : hero.roleTitle || profileOwner?.roleTitle || 'Portfolio Cá nhân';
            const tagsSummary =
              hero.quickTags && hero.quickTags.length > 0
                ? hero.quickTags.slice(0, 3).join(' · ')
                : 'Nghiên cứu · Thiết kế · Thực hành';

            return (
              <section
                key={`hero-${idx}`}
                {...buildSectionWrapperProps(
                  section,
                  idx,
                  'transparent',
                  lightInk,
                  lightSurface,
                )}
              >
                {section.motif && section.motif !== 'none' && (
                  <SectionMotif
                    presetId={section.motif}
                    primaryColor={sectionAccent}
                    opacity={0.18}
                    className="absolute inset-0"
                  />
                )}

                <div className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pb-20 sm:pt-12 lg:px-8">
                  <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-7">
                    {/* LEFT COLUMN: Condensed Display + 3 Metadata Rows + Aura Toggle */}
                    <div className="min-w-0 space-y-5 lg:col-span-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em]"
                          style={{
                            borderColor: `${sectionAccent}45`,
                            color: sectionAccent,
                            backgroundColor: lightSurface,
                          }}
                        >
                          <Compass className="h-3.5 w-3.5" />
                          {hero.portfolioLabel || 'TELEMETRY // 01'}
                        </span>
                      </div>

                      <div>
                        <h1
                          className="font-extrabold uppercase leading-[0.95] tracking-[-0.03em]"
                          style={{
                            fontSize: 'clamp(2.4rem, 4.8vw, 4.5rem)',
                          }}
                        >
                          {hero.headline || hero.fullName}
                        </h1>
                        {hero.headline &&
                          hero.fullName &&
                          hero.headline.trim().toLowerCase() !==
                            hero.fullName.trim().toLowerCase() && (
                            <p
                              className="mt-2.5 text-sm font-bold uppercase tracking-[0.16em]"
                              style={{ color: sectionAccent }}
                            >
                              {hero.fullName}
                            </p>
                          )}
                      </div>

                      {hero.shortBio && (
                        <p className="max-w-md text-sm leading-relaxed opacity-85 sm:text-[15px]">
                          {hero.shortBio}
                        </p>
                      )}

                      {/* 3 Icon-Prefixed Metadata Rows */}
                      <ul className="space-y-2.5 border-y py-4 text-xs sm:text-sm" style={{ borderColor: 'rgba(11,16,38,0.12)' }}>
                        <li className="flex items-start gap-2.5">
                          <MapPin
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: sectionAccent }}
                          />
                          <span className="min-w-0 break-words font-medium">
                            {locationText}
                          </span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <GraduationCap
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: sectionAccent }}
                          />
                          <span className="min-w-0 break-words font-medium">
                            {roleOrEduText}
                          </span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Sparkles
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: amberOnLight }}
                          />
                          <span className="min-w-0 break-words font-medium">
                            {tagsSummary}
                          </span>
                        </li>
                      </ul>

                      {/* Interactive Aura Toggle Pill */}
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          aria-pressed={showAura}
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowAura((prev) => !prev);
                          }}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] transition-colors"
                          style={{
                            borderColor: showAura
                              ? sectionAccent
                              : 'rgba(11, 16, 38, 0.24)',
                            backgroundColor: showAura
                              ? `${sectionAccent}16`
                              : lightSurface,
                            color: showAura ? sectionAccent : lightInk,
                          }}
                        >
                          {showAura ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                          <span>{showAura ? 'HIDE AURA' : 'SHOW AURA'}</span>
                        </button>
                      </div>
                    </div>

                    {/* CENTER COLUMN: Portrait Frame with Optional Radial Teal Aura */}
                    <div className="flex justify-center lg:col-span-4">
                      <div className="relative flex w-full max-w-[310px] items-center justify-center py-4 sm:max-w-[340px]">
                        {/* Radial Teal Aura */}
                        <div
                          aria-hidden="true"
                          data-testid="contour-hero-aura"
                          className={`ct-aura-transition pointer-events-none absolute -inset-5 rounded-full blur-2xl transition-opacity duration-500 ${
                            showAura
                              ? 'ct-aura-pulse opacity-100'
                              : 'opacity-0'
                          }`}
                          style={{
                            background: `radial-gradient(circle, ${sectionAccent}52 0%, ${amber}22 48%, transparent 72%)`,
                          }}
                        />
                        <div
                          aria-hidden="true"
                          data-testid="contour-hero-orbit"
                          className={`pointer-events-none absolute -inset-6 rounded-[50%] border-2 border-dashed ${
                            showAura
                              ? 'ct-aura-orbit opacity-60'
                              : 'opacity-0'
                          }`}
                          style={{ borderColor: `${sectionAccent}80` }}
                        />

                        <div
                          className="relative w-full overflow-hidden rounded-sm border p-2.5 shadow-xl"
                          style={{
                            backgroundColor: lightSurface,
                            borderColor: 'rgba(11, 16, 38, 0.16)',
                          }}
                        >
                          <CornerBrackets color={sectionAccent} size={12} />
                          <div className="aspect-[3/4] w-full overflow-hidden bg-[#0B1026]/5">
                            {hero.showAvatar !== false && avatarSrc ? (
                              <img
                                src={avatarSrc}
                                alt={hero.fullName || brandName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div
                                className="flex h-full w-full flex-col items-center justify-center p-6 text-center"
                                style={{
                                  background: `linear-gradient(145deg, ${darkBandBg}, ${sectionAccent})`,
                                  color: '#FFFFFF',
                                }}
                              >
                                <span className="text-5xl font-extrabold uppercase tracking-tight">
                                  {brandName
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((w) => w[0])
                                    .join('')}
                                </span>
                                <span className="mt-2 text-[11px] font-semibold uppercase tracking-[0.22em] opacity-80">
                                  {hero.roleTitle || 'PORTFOLIO'}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="mt-2.5 flex items-center justify-between px-1 text-[10px] font-bold uppercase tracking-[0.2em] opacity-75">
                            <span className="truncate">{hero.fullName}</span>
                            <span className="tabular-nums">REC // 01</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT COLUMN: Viewfinder Corner-Bracket Telemetry Stack + Chamfered CTA */}
                    <div className="min-w-0 space-y-3.5 lg:col-span-4">
                      {/* Card 1: CURRENTLY */}
                      <div
                        className="relative border p-4 shadow-xs"
                        style={{
                          backgroundColor: lightSurface,
                          borderColor: 'rgba(11, 16, 38, 0.14)',
                        }}
                      >
                        <CornerBrackets color={sectionAccent} size={9} />
                        <div className="flex items-center justify-between">
                          <span
                            className="text-[10px] font-bold uppercase tracking-[0.22em]"
                            style={{ color: amberOnLight }}
                          >
                            CURRENTLY
                          </span>
                          <span
                            className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider"
                            style={{ color: sectionAccent }}
                          >
                            <span
                              className="ct-pulse-dot h-2 w-2 rounded-full"
                              style={{ backgroundColor: sectionAccent }}
                            />
                            ACTIVE
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-bold leading-snug">
                          {hero.roleTitle ||
                            profileOwner?.roleTitle ||
                            'Nghiên cứu & Thực hành số'}
                        </p>
                      </div>

                      {/* Card 2: LATEST PROJECT + SVG Sparkline */}
                      <div
                        className="relative border p-4 shadow-xs"
                        style={{
                          backgroundColor: lightSurface,
                          borderColor: 'rgba(11, 16, 38, 0.14)',
                        }}
                      >
                        <CornerBrackets color={sectionAccent} size={9} />
                        <span
                          className="text-[10px] font-bold uppercase tracking-[0.22em]"
                          style={{ color: amberOnLight }}
                        >
                          LATEST PROJECT
                        </span>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold">
                              {latestProject?.title || 'Chưa có dự án'}
                            </p>
                            <p className="mt-0.5 truncate text-xs opacity-70">
                              {latestProject?.category || 'Showcase'}
                            </p>
                          </div>
                          <TelemetrySparkline
                            uid={uid}
                            color={sectionAccent}
                            accent={amber}
                          />
                        </div>
                      </div>

                      {/* Card 3: AT A GLANCE (tabular-nums) */}
                      <div
                        className="relative border p-4 shadow-xs"
                        style={{
                          backgroundColor: lightSurface,
                          borderColor: 'rgba(11, 16, 38, 0.14)',
                        }}
                      >
                        <CornerBrackets color={sectionAccent} size={9} />
                        <span
                          className="text-[10px] font-bold uppercase tracking-[0.22em]"
                          style={{ color: amberOnLight }}
                        >
                          AT A GLANCE
                        </span>
                        <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                          <div className="border-r pr-2" style={{ borderColor: 'rgba(11,16,38,0.1)' }}>
                            <p
                              className="text-xl font-extrabold tabular-nums"
                              style={{ color: sectionAccent }}
                            >
                              {String(allProjects.length).padStart(2, '0')}
                            </p>
                            <p className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
                              Dự án
                            </p>
                          </div>
                          <div className="border-r pr-2" style={{ borderColor: 'rgba(11,16,38,0.1)' }}>
                            <p
                              className="text-xl font-extrabold tabular-nums"
                              style={{ color: sectionAccent }}
                            >
                              {String(
                                totalSkillsCount ||
                                  visibleSkillCategories.length ||
                                  0,
                              ).padStart(2, '0')}
                            </p>
                            <p className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
                              Kỹ năng
                            </p>
                          </div>
                          <div>
                            <p
                              className="text-xl font-extrabold tabular-nums"
                              style={{ color: sectionAccent }}
                            >
                              {String(
                                aboutSec?.highlights?.length ||
                                  expSec?.items?.length ||
                                  0,
                              ).padStart(2, '0')}
                            </p>
                            <p className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
                              Điểm nhấn
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Chamfered Teal CTA */}
                      <div className="pt-1">
                        <ChamferedButton
                          href={ctaHref}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (ctaHref.startsWith('#')) {
                              scrollToAnchor(
                                e as React.MouseEvent<HTMLAnchorElement>,
                                ctaHref,
                              );
                            }
                          }}
                          bg={sectionAccent}
                          color={onTeal}
                          className="w-full"
                        >
                          <span>{primaryCta?.label || 'XEM DỰ ÁN'}</span>
                          <ArrowUpRight className="h-4 w-4" />
                        </ChamferedButton>
                      </div>
                    </div>
                  </div>
                </div>

                {renderSectionTags(section, false)}
              </section>
            );
          }

          if (section.type === 'about') {
            const about = section;
            const learningGoals =
              about.learningGoals || profileOwner?.learningGoals;
            const portfolioObjective =
              about.portfolioObjective || profileOwner?.portfolioObjective;

            // Build 4 corner-bracketed fact tiles from highlights + contact/education fallbacks
            const factTiles: Array<{
              label: string;
              value: string;
              href?: string;
            }> = (about.highlights ?? []).slice(0, 4).map((hl, i) => ({
              label: hl.label || `HIGHLIGHT 0${i + 1}`,
              value: hl.value,
            }));

            if (factTiles.length < 4 && email) {
              factTiles.push({
                label: 'EMAIL',
                value: email,
                href: safeEmailHref,
              });
            }
            if (factTiles.length < 4 && about.contactInfo?.location) {
              factTiles.push({
                label: 'LOCATION',
                value: about.contactInfo.location,
              });
            }
            if (
              factTiles.length < 4 &&
              (about.educationSchool || eduSec?.items?.[0]?.school)
            ) {
              factTiles.push({
                label: 'EDUCATION',
                value:
                  about.educationSchool || eduSec?.items?.[0]?.school || '',
              });
            }
            if (factTiles.length < 4 && about.contactInfo?.website) {
              factTiles.push({
                label: 'WEBSITE',
                value: about.contactInfo.website,
                href: sanitizeHref(about.contactInfo.website),
              });
            }

            return (
              <section
                key={`about-${idx}`}
                {...buildSectionWrapperProps(
                  section,
                  idx,
                  darkBandBg,
                  darkBandInk,
                  darkBandSurface,
                )}
              >
                {/* Inverted white contour lines on dark Midnight Navy band */}
                <TopographicOverlay
                  patternId={`ct-topo-dark-about-${uid}-${idx}`}
                  strokeColor="#FFFFFF"
                  opacity={0.07}
                />
                {section.motif && section.motif !== 'none' && (
                  <SectionMotif
                    presetId={section.motif}
                    primaryColor={sectionAccent}
                    opacity={0.18}
                    className="absolute inset-0"
                  />
                )}

                <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
                  <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
                    {/* Left: Heading + Bio + Learning Goals / Portfolio Objective */}
                    <div className="min-w-0 space-y-6 lg:col-span-6">
                      <p
                        className="text-[11px] font-bold uppercase tracking-[0.24em]"
                        style={{ color: amberOnDark }}
                      >
                        01 // ABOUT &amp; TELEMETRY
                      </p>
                      <h2 className="text-3xl font-extrabold uppercase leading-[1.02] tracking-tight sm:text-5xl">
                        {about.title}
                      </h2>
                      <p className="whitespace-pre-line text-sm leading-7 opacity-90 sm:text-base">
                        {about.biography}
                      </p>

                      {(learningGoals || portfolioObjective) && (
                        <div className="grid gap-4 pt-2 sm:grid-cols-2">
                          {learningGoals && (
                            <div
                              className="relative border p-4"
                              style={{
                                backgroundColor: darkBandSurface,
                                borderColor: 'rgba(255,255,255,0.14)',
                              }}
                            >
                              <CornerBrackets color={amberOnDark} size={8} />
                              <div
                                className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em]"
                                style={{ color: amberOnDark }}
                              >
                                <Target className="h-3.5 w-3.5" />
                                <span>
                                  {about.cardTitles?.learningGoals ||
                                    'Mục tiêu học tập'}
                                </span>
                              </div>
                              <p className="mt-2 text-xs leading-relaxed opacity-90">
                                {learningGoals}
                              </p>
                            </div>
                          )}
                          {portfolioObjective && (
                            <div
                              className="relative border p-4"
                              style={{
                                backgroundColor: darkBandSurface,
                                borderColor: 'rgba(255,255,255,0.14)',
                              }}
                            >
                              <CornerBrackets color={sectionAccent} size={8} />
                              <div
                                className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em]"
                                style={{ color: '#67E8F9' }}
                              >
                                <Compass className="h-3.5 w-3.5" />
                                <span>
                                  {about.cardTitles?.portfolioObjective ||
                                    'Định hướng Portfolio'}
                                </span>
                              </div>
                              <p className="mt-2 text-xs leading-relaxed opacity-90">
                                {portfolioObjective}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right: 2x2 Corner-Bracketed Fact Tiles (with data-about-frame) */}
                    <div className="min-w-0 lg:col-span-6">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {factTiles.length > 0 ? (
                          factTiles.map((tile, tIdx) => (
                            <div
                              key={tIdx}
                              data-about-frame
                              className="relative flex min-h-[132px] flex-col justify-between border p-5"
                              style={{
                                backgroundColor: darkBandSurface,
                                borderColor: 'rgba(255, 255, 255, 0.14)',
                              }}
                            >
                              <CornerBrackets color={amberOnDark} size={10} />
                              <span
                                className="text-[11px] font-bold uppercase tracking-[0.2em]"
                                style={{ color: amberOnDark }}
                              >
                                {tile.label}
                              </span>
                              {tile.href ? (
                                <a
                                  href={tile.href}
                                  className="mt-3 break-all text-base font-bold underline decoration-white/30 underline-offset-4 hover:decoration-white"
                                >
                                  {tile.value}
                                </a>
                              ) : (
                                <p className="mt-3 break-words text-lg font-extrabold leading-snug">
                                  {tile.value}
                                </p>
                              )}
                            </div>
                          ))
                        ) : (
                          <div
                            data-about-frame
                            className="relative border p-6 sm:col-span-2"
                            style={{
                              backgroundColor: darkBandSurface,
                              borderColor: 'rgba(255, 255, 255, 0.14)',
                            }}
                          >
                            <CornerBrackets color={amberOnDark} size={10} />
                            <span
                              className="text-[11px] font-bold uppercase tracking-[0.2em]"
                              style={{ color: amberOnDark }}
                            >
                              PROFILE TELEMETRY
                            </span>
                            <p className="mt-2 text-base font-bold">
                              {brandName}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Compact Social / Contact Strip under 2x2 Grid */}
                      {(about.contactInfo?.phone ||
                        (about.contactInfo?.socials?.length ?? 0) > 0) && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {about.contactInfo?.phone && (
                            <a
                              href={sanitizeHref(
                                `tel:${about.contactInfo.phone}`,
                              )}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              {about.contactInfo.phone}
                            </a>
                          )}
                          {(about.contactInfo?.socials ?? []).map(
                            (social, sIdx) => {
                              const href = sanitizeHref(social.url);
                              if (!href) return null;
                              return (
                                <a
                                  key={sIdx}
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                                >
                                  <Globe className="h-3.5 w-3.5" />
                                  <span>{social.platform}</span>
                                  <ExternalLink className="h-3 w-3 opacity-70" />
                                </a>
                              );
                            },
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {renderSectionTags(section, true)}
              </section>
            );
          }

          if (section.type === 'projects') {
            const projSection = section;
            const projects = projSection.projects ?? [];
            const leadProject = projects[0];
            const remainingProjects = projects.slice(1);
            const leadMedia = leadProject?.media ?? [];
            const safeLeadMediaIdx =
              leadMedia.length > 0 ? leadMediaIndex % leadMedia.length : 0;
            const activeLeadMediaUrl = sanitizeImgSrc(
              leadMedia[safeLeadMediaIdx]?.url,
            );

            return (
              <section
                key={`projects-${idx}`}
                {...buildSectionWrapperProps(
                  section,
                  idx,
                  'transparent',
                  lightInk,
                  lightSurface,
                )}
              >
                {section.motif && section.motif !== 'none' && (
                  <SectionMotif
                    presetId={section.motif}
                    primaryColor={sectionAccent}
                    opacity={0.18}
                    className="absolute inset-0"
                  />
                )}

                <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
                  <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b pb-5" style={{ borderColor: 'rgba(11,16,38,0.14)' }}>
                    <div>
                      <p
                        className="text-[11px] font-bold uppercase tracking-[0.24em]"
                        style={{ color: sectionAccent }}
                      >
                        02 // PROJECTS SPOTLIGHT
                      </p>
                      <h2 className="mt-2 text-3xl font-extrabold uppercase tracking-tight sm:text-5xl">
                        {projSection.title}
                      </h2>
                      {projSection.subtitle && (
                        <p className="mt-2 max-w-2xl text-sm opacity-75">
                          {projSection.subtitle}
                        </p>
                      )}
                    </div>
                    <span
                      className="rounded-sm border px-3 py-1.5 text-xs font-bold uppercase tracking-[0.2em] tabular-nums"
                      style={{
                        borderColor: `${sectionAccent}40`,
                        color: sectionAccent,
                        backgroundColor: lightSurface,
                      }}
                    >
                      {String(projects.length).padStart(2, '0')} WORKS
                    </span>
                  </div>

                  {/* Lead Project 2-Column Spotlight */}
                  {leadProject && (
                    <article
                      data-project-card="true"
                      data-project-id={leadProject.id}
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProject(leadProject);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedProject(leadProject);
                        }
                      }}
                      className="group relative mb-10 grid cursor-pointer grid-cols-1 gap-6 border p-4 shadow-sm transition-shadow hover:shadow-lg sm:p-6 lg:grid-cols-12"
                      style={{
                        backgroundColor: lightSurface,
                        borderColor: 'rgba(11, 16, 38, 0.16)',
                      }}
                    >
                      <CornerBrackets color={sectionAccent} size={12} />

                      {/* Left: Media + Multi-image Dot Switcher */}
                      <div className="min-w-0 lg:col-span-7">
                        <div className="relative aspect-[16/10] w-full overflow-hidden border bg-[#0B1026]/5" style={{ borderColor: 'rgba(11,16,38,0.12)' }}>
                          {activeLeadMediaUrl ? (
                            <img
                              src={activeLeadMediaUrl}
                              alt={
                                leadMedia[safeLeadMediaIdx]?.caption ||
                                leadProject.title
                              }
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center opacity-70">
                              <Layers
                                className="h-10 w-10"
                                style={{ color: sectionAccent }}
                              />
                              <span className="mt-2 text-xs font-bold uppercase tracking-widest">
                                {leadProject.category}
                              </span>
                            </div>
                          )}

                          {leadMedia.length > 1 && (
                            <div
                              className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/25 bg-[#0B1026]/80 px-2.5 py-1 backdrop-blur-md"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                aria-label="Ảnh trước"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLeadMediaIndex(
                                    (prev) =>
                                      (prev - 1 + leadMedia.length) %
                                      leadMedia.length,
                                  );
                                }}
                                className="flex h-7 w-7 items-center justify-center rounded-full text-white/85 hover:bg-white/15"
                              >
                                <ChevronLeft className="h-4 w-4" />
                              </button>
                              {leadMedia.map((_, mIdx) => (
                                <button
                                  key={mIdx}
                                  type="button"
                                  aria-label={`Xem ảnh ${mIdx + 1}`}
                                  aria-current={
                                    safeLeadMediaIdx === mIdx ? 'true' : undefined
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setLeadMediaIndex(mIdx);
                                  }}
                                  className="h-2.5 rounded-full transition-all"
                                  style={{
                                    width: safeLeadMediaIdx === mIdx ? 20 : 10,
                                    backgroundColor:
                                      safeLeadMediaIdx === mIdx
                                        ? '#FFFFFF'
                                        : 'rgba(255,255,255,0.45)',
                                  }}
                                />
                              ))}
                              <button
                                type="button"
                                aria-label="Ảnh tiếp theo"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLeadMediaIndex(
                                    (prev) => (prev + 1) % leadMedia.length,
                                  );
                                }}
                                className="flex h-7 w-7 items-center justify-center rounded-full text-white/85 hover:bg-white/15"
                              >
                                <ChevronRight className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Narrative + 3-Col Metadata Strip + Square Tags + Chamfered CTA */}
                      <div className="flex min-w-0 flex-col justify-between gap-5 lg:col-span-5">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.2em]">
                            <span style={{ color: amberOnLight }}>
                              SPOTLIGHT // 01
                            </span>
                            {leadProject.exerciseNumber && (
                              <span className="opacity-70">
                                {leadProject.exerciseNumber}
                              </span>
                            )}
                          </div>

                          <h3 className="text-2xl font-extrabold leading-tight sm:text-3xl">
                            {leadProject.title}
                          </h3>

                          <p className="text-sm leading-relaxed opacity-85">
                            {leadProject.summary}
                          </p>

                          {/* 3-Column Metadata Strip */}
                          <div
                            className="grid grid-cols-3 gap-2 border-y py-3 text-xs"
                            style={{ borderColor: 'rgba(11,16,38,0.12)' }}
                          >
                            <div className="min-w-0">
                              <span className="block text-[10px] font-bold uppercase tracking-wider opacity-60">
                                Lĩnh vực
                              </span>
                              <span className="mt-0.5 block truncate font-bold">
                                {leadProject.category || 'Portfolio'}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <span className="block text-[10px] font-bold uppercase tracking-wider opacity-60">
                                {leadProject.metrics?.[0]?.label || 'Tài liệu'}
                              </span>
                              <span className="mt-0.5 block truncate font-bold tabular-nums">
                                {leadProject.metrics?.[0]?.value ||
                                  (leadProject.docxUrl ? 'DOCX' : 'Case Study')}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <span className="block text-[10px] font-bold uppercase tracking-wider opacity-60">
                                Media
                              </span>
                              <span className="mt-0.5 block truncate font-bold tabular-nums">
                                {leadProject.videoUrl
                                  ? 'Video + Ảnh'
                                  : `${leadMedia.length || 1} Tệp`}
                              </span>
                            </div>
                          </div>

                          {/* Crisp Square-Edged Tags */}
                          {leadProject.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {leadProject.tags.slice(0, 4).map((tag, tIdx) => (
                                <span
                                  key={tIdx}
                                  className="rounded-sm border px-2 py-0.5 text-[11px] font-semibold"
                                  style={{
                                    borderColor: 'rgba(11, 16, 38, 0.16)',
                                    backgroundColor: lightBg,
                                  }}
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="pt-1">
                          <ChamferedButton
                            bg={sectionAccent}
                            color={onTeal}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedProject(leadProject);
                            }}
                          >
                            <span>Mở hồ sơ dự án</span>
                            <ArrowUpRight className="h-4 w-4" />
                          </ChamferedButton>
                        </div>
                      </div>
                    </article>
                  )}

                  {/* Remaining Projects 2-Column Corner-Bracketed Grid */}
                  {remainingProjects.length > 0 && (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                      {remainingProjects.map((proj, rIdx) => {
                        const cover = sanitizeImgSrc(proj.media?.[0]?.url);
                        const numLabel = String(rIdx + 2).padStart(2, '0');
                        return (
                          <article
                            key={proj.id}
                            data-project-card="true"
                            data-project-id={proj.id}
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedProject(proj);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                e.stopPropagation();
                                setSelectedProject(proj);
                              }
                            }}
                            className="group relative flex cursor-pointer flex-col justify-between border p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                            style={{
                              backgroundColor: lightSurface,
                              borderColor: 'rgba(11, 16, 38, 0.15)',
                            }}
                          >
                            <CornerBrackets color={sectionAccent} size={9} />

                            <div>
                              {cover && (
                                <div
                                  className="mb-4 aspect-[16/10] w-full overflow-hidden border bg-[#0B1026]/5"
                                  style={{
                                    borderColor: 'rgba(11, 16, 38, 0.12)',
                                  }}
                                >
                                  <img
                                    src={cover}
                                    alt={proj.title}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                </div>
                              )}

                              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.2em]">
                                <span
                                  className="tabular-nums"
                                  style={{ color: amberOnLight }}
                                >
                                  WORK // {numLabel}
                                </span>
                                <ArrowUpRight
                                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                  style={{ color: sectionAccent }}
                                />
                              </div>

                              <h3 className="mt-2 text-xl font-extrabold leading-snug">
                                {proj.title}
                              </h3>
                              <p className="mt-2 line-clamp-3 text-sm leading-relaxed opacity-80">
                                {proj.summary}
                              </p>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t pt-3" style={{ borderColor: 'rgba(11,16,38,0.1)' }}>
                              {proj.docxUrl && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                  style={{
                                    backgroundColor: `${sectionAccent}15`,
                                    color: sectionAccent,
                                  }}
                                >
                                  <FileText className="h-3 w-3" />
                                  DOCX
                                </span>
                              )}
                              {proj.videoUrl && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                  style={{
                                    borderColor: 'rgba(11, 16, 38, 0.2)',
                                  }}
                                >
                                  <PlayCircle className="h-3 w-3" />
                                  Video
                                </span>
                              )}
                              {proj.metrics.slice(0, 1).map((m, mIdx) => (
                                <span
                                  key={mIdx}
                                  className="rounded-sm border px-2 py-0.5 text-[10px] font-bold tabular-nums"
                                  style={{
                                    borderColor: 'rgba(11, 16, 38, 0.16)',
                                  }}
                                >
                                  {m.label}: {m.value}
                                </span>
                              ))}
                              {proj.tags.slice(0, 2).map((tag, tIdx) => (
                                <span
                                  key={tIdx}
                                  className="rounded-sm px-2 py-0.5 text-[10px] font-semibold opacity-75"
                                  style={{ backgroundColor: lightBg }}
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>

                {renderSectionTags(section, false)}
              </section>
            );
          }

          if (section.type === 'skills') {
            const skills = section;
            return (
              <section
                key={`skills-${idx}`}
                {...buildSectionWrapperProps(
                  section,
                  idx,
                  'transparent',
                  lightInk,
                  lightSurface,
                )}
              >
                {section.motif && section.motif !== 'none' && (
                  <SectionMotif
                    presetId={section.motif}
                    primaryColor={sectionAccent}
                    opacity={0.18}
                    className="absolute inset-0"
                  />
                )}

                <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
                  <div className="mb-10 border-b pb-5" style={{ borderColor: 'rgba(11,16,38,0.14)' }}>
                    <p
                      className="text-[11px] font-bold uppercase tracking-[0.24em]"
                      style={{ color: sectionAccent }}
                    >
                      03 // CAPABILITIES MATRIX
                    </p>
                    <h2 className="mt-2 text-3xl font-extrabold uppercase tracking-tight sm:text-5xl">
                      {skills.title}
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {getVisibleSkillCategories(skills).map(
                      ({ category: cat, index: cIdx }) => (
                      <div
                        key={cIdx}
                        className="surface-block relative border p-6 shadow-xs"
                        style={{
                          backgroundColor: lightSurface,
                          borderColor: 'rgba(11, 16, 38, 0.15)',
                        }}
                      >
                        <CornerBrackets color={sectionAccent} size={9} />
                        <div className="mb-4 flex items-center justify-between border-b pb-2.5" style={{ borderColor: 'rgba(11,16,38,0.1)' }}>
                          <h3 className="text-xs font-extrabold uppercase tracking-[0.18em]">
                            {cat.name}
                          </h3>
                          <span
                            className="text-[11px] font-bold tabular-nums"
                            style={{ color: amberOnLight }}
                          >
                            0{cIdx + 1}
                          </span>
                        </div>

                        <div className="space-y-3">
                          {cat.skills.map((skill, sIdx) => (
                            <div key={sIdx}>
                              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                <span>{skill.name}</span>
                                {typeof skill.level === 'number' && (
                                  <span
                                    className="tabular-nums font-bold"
                                    style={{ color: sectionAccent }}
                                  >
                                    {skill.level}%
                                  </span>
                                )}
                              </div>
                              {typeof skill.level === 'number' && (
                                <div
                                  className="mt-1.5 h-1.5 w-full overflow-hidden rounded-none"
                                  style={{
                                    backgroundColor: 'rgba(11, 16, 38, 0.08)',
                                  }}
                                >
                                  <div
                                    className="h-full"
                                    style={{
                                      width: `${Math.max(0, Math.min(100, skill.level))}%`,
                                      backgroundColor: sectionAccent,
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {renderSectionTags(section, false)}
              </section>
            );
          }

          if (section.type === 'experience') {
            const exp = section;
            return (
              <section
                key={`experience-${idx}`}
                {...buildSectionWrapperProps(
                  section,
                  idx,
                  'transparent',
                  lightInk,
                  lightSurface,
                )}
              >
                {section.motif && section.motif !== 'none' && (
                  <SectionMotif
                    presetId={section.motif}
                    primaryColor={sectionAccent}
                    opacity={0.18}
                    className="absolute inset-0"
                  />
                )}

                <div className="relative z-10 mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
                  <div className="mb-8 flex items-end justify-between border-b pb-4" style={{ borderColor: 'rgba(11,16,38,0.14)' }}>
                    <div>
                      <p
                        className="text-[11px] font-bold uppercase tracking-[0.24em]"
                        style={{ color: sectionAccent }}
                      >
                        04 // EXPERIENCE TIMELINE
                      </p>
                      <h2 className="mt-2 text-3xl font-extrabold uppercase tracking-tight sm:text-4xl">
                        {exp.title}
                      </h2>
                    </div>
                    <Briefcase
                      className="h-6 w-6 opacity-55"
                      style={{ color: sectionAccent }}
                    />
                  </div>

                  <div className="relative space-y-5 border-l-2 pl-5 sm:pl-7" style={{ borderColor: `${sectionAccent}45` }}>
                    {exp.items.map((item, iIdx) => (
                      <div
                        key={item.id || iIdx}
                        className="surface-block relative border p-5 shadow-xs"
                        style={{
                          backgroundColor: lightSurface,
                          borderColor: 'rgba(11, 16, 38, 0.15)',
                        }}
                      >
                        <CornerBrackets color={sectionAccent} size={8} />
                        <span
                          aria-hidden="true"
                          className="absolute -left-[29px] top-6 h-3 w-3 rounded-full border-2 sm:-left-[37px]"
                          style={{
                            borderColor: sectionAccent,
                            backgroundColor: lightBg,
                          }}
                        />
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-base font-extrabold sm:text-lg">
                            {item.role}
                          </h3>
                          <span
                            className="rounded-sm border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider tabular-nums"
                            style={{
                              borderColor: `${amber}45`,
                              color: amberOnLight,
                            }}
                          >
                            {item.period}
                          </span>
                        </div>
                        <p
                          className="mt-1 text-xs font-bold uppercase tracking-wider"
                          style={{ color: sectionAccent }}
                        >
                          {item.organization}
                        </p>
                        {item.description && (
                          <p className="mt-2.5 text-sm leading-relaxed opacity-85">
                            {item.description}
                          </p>
                        )}
                        {item.achievements.length > 0 && (
                          <ul className="mt-3 space-y-1.5 text-xs opacity-85">
                            {item.achievements.map((ach, aIdx) => (
                              <li key={aIdx} className="flex items-start gap-2">
                                <span
                                  className="mt-1.5 h-1.5 w-1.5 shrink-0"
                                  style={{ backgroundColor: sectionAccent }}
                                />
                                <span>{ach}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {renderSectionTags(section, false)}
              </section>
            );
          }

          if (section.type === 'education') {
            const edu = section;
            return (
              <section
                key={`education-${idx}`}
                {...buildSectionWrapperProps(
                  section,
                  idx,
                  'transparent',
                  lightInk,
                  lightSurface,
                )}
              >
                {section.motif && section.motif !== 'none' && (
                  <SectionMotif
                    presetId={section.motif}
                    primaryColor={sectionAccent}
                    opacity={0.18}
                    className="absolute inset-0"
                  />
                )}

                <div className="relative z-10 mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
                  <div className="mb-8 flex items-end justify-between border-b pb-4" style={{ borderColor: 'rgba(11,16,38,0.14)' }}>
                    <div>
                      <p
                        className="text-[11px] font-bold uppercase tracking-[0.24em]"
                        style={{ color: sectionAccent }}
                      >
                        05 // ACADEMIC LOG
                      </p>
                      <h2 className="mt-2 text-3xl font-extrabold uppercase tracking-tight sm:text-4xl">
                        {edu.title}
                      </h2>
                    </div>
                    <GraduationCap
                      className="h-6 w-6 opacity-55"
                      style={{ color: sectionAccent }}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {edu.items.map((item, eIdx) => (
                      <div
                        key={eIdx}
                        className="surface-block relative border p-6 shadow-xs"
                        style={{
                          backgroundColor: lightSurface,
                          borderColor: 'rgba(11, 16, 38, 0.15)',
                        }}
                      >
                        <CornerBrackets color={sectionAccent} size={9} />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className="text-[11px] font-bold uppercase tracking-[0.18em] tabular-nums"
                            style={{ color: amberOnLight }}
                          >
                            {item.period}
                          </span>
                          {item.gpaOrHonors && (
                            <span
                              className="rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                              style={{
                                backgroundColor: `${sectionAccent}15`,
                                color: sectionAccent,
                              }}
                            >
                              {item.gpaOrHonors}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 text-lg font-extrabold">
                          {item.degree}
                        </h3>
                        <p
                          className="mt-1 text-xs font-bold uppercase tracking-wider"
                          style={{ color: sectionAccent }}
                        >
                          {item.school}
                        </p>
                        {item.details && (
                          <p className="mt-2.5 text-sm leading-relaxed opacity-80">
                            {item.details}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {renderSectionTags(section, false)}
              </section>
            );
          }

          // CONTACT + CONCLUSION (Midnight Navy Footer Band)
          const contact = section;
          const conclusion = contact.conclusion;
          const reflection = contact.personalReflection;
          const hasReflection =
            Boolean(reflection?.experienceAndFeeling) ||
            Boolean(reflection?.knowledgeAndSkills) ||
            Boolean(reflection?.keyTakeawaysAndChallenges);
          const hasConclusionBlock = Boolean(conclusion) || hasReflection;
          const projectLinks =
            conclusion && conclusion.projectLinks.length > 0
              ? conclusion.projectLinks
              : allProjects.map((p, pIdx) => ({
                  id: p.id || `proj-${pIdx + 1}`,
                  title: p.title,
                  text: p.category,
                  href: p.docxUrl,
                }));
          const socials = aboutSec?.contactInfo?.socials ?? [];
          const isFirstContact = firstTypeIndex.get('contact') === idx;

          return (
            <section
              key={`contact-${idx}`}
              {...buildSectionWrapperProps(
                section,
                idx,
                darkBandBg,
                darkBandInk,
                darkBandSurface,
              )}
            >
              <TopographicOverlay
                patternId={`ct-topo-dark-contact-${uid}-${idx}`}
                strokeColor="#FFFFFF"
                opacity={0.07}
              />
              {section.motif && section.motif !== 'none' && (
                <SectionMotif
                  presetId={section.motif}
                  primaryColor={sectionAccent}
                  opacity={0.18}
                  className="absolute inset-0"
                />
              )}

              <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
                {/* Conclusion / Reflection Sub-section anchored with id="conclusion" */}
                <div
                  id={isFirstContact ? 'conclusion' : undefined}
                  className={
                    hasConclusionBlock
                      ? 'mb-14 scroll-mt-20 border-b border-white/15 pb-12'
                      : 'scroll-mt-20'
                  }
                >
                  {conclusion ? (
                    <>
                      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                        <div>
                          <p
                            className="text-[11px] font-bold uppercase tracking-[0.24em]"
                            style={{ color: amberOnDark }}
                          >
                            {conclusion.eyebrow || '05 // REFLECT & GROW'}
                          </p>
                          <h2 className="mt-2 text-3xl font-extrabold uppercase tracking-tight sm:text-4xl">
                            {conclusion.title || 'Lời kết & Phản tư'}
                          </h2>
                        </div>
                        <Activity
                          className="h-6 w-6 opacity-70"
                          style={{ color: '#67E8F9' }}
                        />
                      </div>

                      {conclusion.cards.length > 0 && (
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                          {conclusion.cards.map((cardItem) => (
                            <div
                              key={cardItem.id}
                              className="relative border p-5"
                              style={{
                                backgroundColor:
                                  cardItem.backgroundColor || darkBandSurface,
                                borderColor:
                                  conclusion.cardBorderColor ||
                                  'rgba(255, 255, 255, 0.14)',
                              }}
                            >
                              <CornerBrackets color={amberOnDark} size={8} />
                              <span
                                className="text-xl font-extrabold tabular-nums"
                                style={{ color: amberOnDark }}
                              >
                                {cardItem.number}
                              </span>
                              <h3 className="mt-2 text-base font-bold">
                                {cardItem.title}
                              </h3>
                              {cardItem.body && (
                                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed opacity-85">
                                  {cardItem.body}
                                </p>
                              )}
                              {cardItem.bullets.length > 0 && (
                                <ul className="mt-2.5 space-y-1.5 text-xs opacity-85">
                                  {cardItem.bullets.map((b, bIdx) => (
                                    <li
                                      key={bIdx}
                                      className="flex items-start gap-2"
                                    >
                                      <span
                                        className="mt-1.5 h-1.5 w-1.5 shrink-0"
                                        style={{ backgroundColor: '#67E8F9' }}
                                      />
                                      <span>{b}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {(projectLinks.length > 0 || conclusion.closingNote) && (
                        <div className="mt-6 grid grid-cols-1 gap-5">
                          {projectLinks.length > 0 && (
                            <div
                              className="relative border p-5"
                              style={{
                                backgroundColor: darkBandSurface,
                                borderColor: 'rgba(255, 255, 255, 0.14)',
                              }}
                            >
                              <CornerBrackets color="#67E8F9" size={8} />
                              <h3 className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#67E8F9]">
                                {conclusion.projectLinksTitle}
                              </h3>
                              <ol className="mt-3 space-y-2 text-xs">
                                {projectLinks.map((pl, plIdx) => {
                                  const href = sanitizeHref(pl.href);
                                  return (
                                    <li
                                      key={pl.id}
                                      className="flex items-start gap-2"
                                    >
                                      <span
                                        className="font-bold tabular-nums"
                                        style={{ color: amberOnDark }}
                                      >
                                        {String(plIdx + 1).padStart(2, '0')}.
                                      </span>
                                      {href ? (
                                        <a
                                          href={href}
                                          target={
                                            href.startsWith('#')
                                              ? undefined
                                              : '_blank'
                                          }
                                          rel={
                                            href.startsWith('#')
                                              ? undefined
                                              : 'noopener noreferrer'
                                          }
                                          className="underline decoration-white/30 underline-offset-4 hover:decoration-white"
                                        >
                                          {pl.title}
                                        </a>
                                      ) : (
                                        <span>{pl.title}</span>
                                      )}
                                    </li>
                                  );
                                })}
                              </ol>
                            </div>
                          )}

                          {conclusion.closingNote && (
                            <p className="border-t border-white/15 pt-3 text-[11px] opacity-75">
                              {conclusion.closingNote}
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  ) : hasReflection ? (
                    <>
                      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                        <div>
                          <p
                            className="text-[11px] font-bold uppercase tracking-[0.24em]"
                            style={{ color: amberOnDark }}
                          >
                            05 // REFLECT &amp; GROW
                          </p>
                          <h2 className="mt-2 text-3xl font-extrabold uppercase tracking-tight sm:text-4xl">
                            Lời kết &amp; Phản tư
                          </h2>
                        </div>
                        <Activity
                          className="h-6 w-6 opacity-70"
                          style={{ color: '#67E8F9' }}
                        />
                      </div>

                      {hasReflection && (
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                          {reflection?.experienceAndFeeling && (
                            <div
                              className="relative border p-5"
                              style={{
                                backgroundColor: darkBandSurface,
                                borderColor: 'rgba(255, 255, 255, 0.14)',
                              }}
                            >
                              <CornerBrackets color={amberOnDark} size={8} />
                              <span
                                className="text-xl font-extrabold tabular-nums"
                                style={{ color: amberOnDark }}
                              >
                                01
                              </span>
                              <h3 className="mt-2 text-base font-bold">
                                Trải nghiệm &amp; Cảm nhận
                              </h3>
                              <p className="mt-2 whitespace-pre-line text-xs leading-relaxed opacity-85">
                                {reflection.experienceAndFeeling}
                              </p>
                            </div>
                          )}
                          {reflection?.knowledgeAndSkills && (
                            <div
                              className="relative border p-5"
                              style={{
                                backgroundColor: darkBandSurface,
                                borderColor: 'rgba(255, 255, 255, 0.14)',
                              }}
                            >
                              <CornerBrackets color={amberOnDark} size={8} />
                              <span
                                className="text-xl font-extrabold tabular-nums"
                                style={{ color: amberOnDark }}
                              >
                                02
                              </span>
                              <h3 className="mt-2 text-base font-bold">
                                Kiến thức &amp; Kỹ năng cốt lõi
                              </h3>
                              <p className="mt-2 whitespace-pre-line text-xs leading-relaxed opacity-85">
                                {reflection.knowledgeAndSkills}
                              </p>
                            </div>
                          )}
                          {reflection?.keyTakeawaysAndChallenges && (
                            <div
                              className="relative border p-5"
                              style={{
                                backgroundColor: darkBandSurface,
                                borderColor: 'rgba(255, 255, 255, 0.14)',
                              }}
                            >
                              <CornerBrackets color={amberOnDark} size={8} />
                              <span
                                className="text-xl font-extrabold tabular-nums"
                                style={{ color: amberOnDark }}
                              >
                                03
                              </span>
                              <h3 className="mt-2 text-base font-bold">
                                Thử thách &amp; Định hướng
                              </h3>
                              <p className="mt-2 whitespace-pre-line text-xs leading-relaxed opacity-85">
                                {reflection.keyTakeawaysAndChallenges}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                    </>
                  ) : null}
                </div>

                {/* Main Contact Footer */}
                <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
                  <div className="min-w-0 space-y-4 lg:col-span-7">
                    <p
                      className="text-[11px] font-bold uppercase tracking-[0.24em]"
                      style={{ color: amberOnDark }}
                    >
                      06 // TELEMETRY UPLINK
                    </p>
                    <h2 className="text-3xl font-extrabold uppercase leading-[1.02] tracking-tight sm:text-5xl">
                      {contact.title || 'Kết nối & Hợp tác'}
                    </h2>
                    {(contact.subtitle || contact.thankYouMessage) && (
                      <p className="max-w-xl text-sm leading-relaxed opacity-85 sm:text-base">
                        {contact.subtitle || contact.thankYouMessage}
                      </p>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-col items-start gap-4 lg:col-span-5 lg:items-end">
                    {safeEmailHref && (
                      <ChamferedButton
                        href={safeEmailHref}
                        bg={sectionAccent}
                        color={onTeal}
                        className="max-w-full"
                      >
                        <Mail className="h-4 w-4 shrink-0" />
                        <span className="truncate">{email}</span>
                      </ChamferedButton>
                    )}

                    <div className="flex flex-wrap gap-2 lg:justify-end">
                      {socials.map((link, sIdx) => {
                        const href = sanitizeHref(link.url);
                        if (!href) return null;
                        return (
                          <a
                            key={sIdx}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-white/15"
                          >
                            <span>{link.platform}</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Academic Course Footer if populated */}
                {contact.courseInfo && (
                  <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-5 text-xs text-slate-300">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-bold text-white">
                        {contact.courseInfo.studentName || brandName}
                      </span>
                      {contact.courseInfo.studentId && (
                        <span className="rounded-sm bg-white/10 px-2 py-0.5 font-mono">
                          MSSV: {contact.courseInfo.studentId}
                        </span>
                      )}
                      {contact.courseInfo.instructorName && (
                        <span className="rounded-sm bg-white/10 px-2 py-0.5">
                          GVHD: {contact.courseInfo.instructorName}
                        </span>
                      )}
                    </div>
                    <div className="text-right text-[11px] opacity-80">
                      <span>
                        {[
                          contact.courseInfo.courseCode,
                          contact.courseInfo.courseName,
                        ]
                          .filter(Boolean)
                          .join(' — ')}
                      </span>
                      {contact.courseInfo.institution && (
                        <span className="ml-2">
                          · {contact.courseInfo.institution}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {renderSectionTags(section, true)}
            </section>
          );
        })}
      </main>

      {selectedProject && (
        <AssignmentDetailModal
          project={selectedProject}
          allProjects={allProjects}
          currentIndex={selectedProjectIndex}
          onNavigateProject={(proj) => setSelectedProject(proj)}
          navigationLoop={projSec?.navigationLoop ?? true}
          theme={theme}
          onClose={() => setSelectedProject(null)}
        />
      )}
    </div>
  );
};
