'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Menu,
  Phone,
  PlayCircle,
  Sparkles,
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

type ProjectViewMode = 'grid' | 'index';
type DossierTab = 'all' | 'skills' | 'experience' | 'education';

const SECTION_NAV_TITLES: Record<PortfolioSection['type'], string> = {
  hero: 'Trưng bày',
  about: 'Hồ sơ',
  projects: 'Tác phẩm',
  skills: 'Kỹ năng',
  experience: 'Kinh nghiệm',
  education: 'Học vấn',
  contact: 'Liên hệ',
};

const DOSSIER_TAB_LABELS: Record<DossierTab, string> = {
  all: 'Tất cả',
  skills: 'Kỹ năng',
  experience: 'Kinh nghiệm',
  education: 'Học vấn',
};

function sanitizeHref(raw?: string | null): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  if (
    /^(https?:\/\/|mailto:|tel:|#)/i.test(trimmed) ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  ) {
    return trimmed;
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return undefined;
  }
  if (/^[^\s@]+\.[^\s@]+/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return undefined;
}

function sanitizeImageSrc(raw?: string | null): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  if (
    /^https?:\/\//i.test(trimmed) ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
    /^data:image\//i.test(trimmed)
  ) {
    return trimmed;
  }
  return undefined;
}

function toMailtoHref(email?: string | null): string | undefined {
  const trimmed = email?.trim();
  if (!trimmed) return undefined;
  if (/^mailto:/i.test(trimmed)) return trimmed;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return `mailto:${trimmed}`;
  }
  return undefined;
}

function getSectionNavLabel(section: PortfolioSection): string {
  if ('title' in section && section.title?.trim()) {
    const t = section.title.trim();
    return t.length > 22 ? SECTION_NAV_TITLES[section.type] : t;
  }
  return SECTION_NAV_TITLES[section.type];
}

function splitMonumentalHeadline(headline: string): {
  upright: string;
  italic: string;
} {
  const words = headline.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) {
    return { upright: headline.trim(), italic: '' };
  }
  if (words.length === 2) {
    return { upright: words[0], italic: words[1] };
  }
  const splitAt = Math.max(1, words.length - 2);
  return {
    upright: words.slice(0, splitAt).join(' '),
    italic: words.slice(splitAt).join(' '),
  };
}

function getInitials(name?: string): string {
  const parts = (name || 'KG').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export const KineticGalleryTemplate: React.FC<ArchetypeTemplateProps> = ({
  document: doc,
  editable = false,
  activeSectionIndex = null,
  onSelectSection,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [projectViewMode, setProjectViewMode] = useState<ProjectViewMode>('grid');
  const [dossierTab, setDossierTab] = useState<DossierTab>('all');
  const [selectedProjectIndex, setSelectedProjectIndex] = useState<number | null>(null);

  const { theme, sections, profileOwner } = doc;
  const tokens = useMemo(() => getThemeTokens(theme), [theme]);

  // Museum Exhibition Palette (respecting user theme overrides)
  const paper = theme.backgroundColor || '#F4F1EA';
  const archivalCard = theme.surfaceColor || '#FAF8F3';
  const ink = theme.textColor || '#141413';
  const vermilion = theme.primaryColor || '#E84E27';
  const ochre = theme.secondaryColor || '#C8A24B';

  const isDarkPaper = isDarkColor(paper);
  const onVermilion = isDarkColor(vermilion) ? '#FAF8F3' : '#141413';
  const colophonBg = isDarkPaper ? '#FAF8F3' : '#141413';
  const colophonText = isDarkPaper ? '#141413' : '#F4F1EA';
  const colophonHairline = isDarkPaper
    ? 'rgba(20, 20, 19, 0.18)'
    : 'rgba(244, 241, 234, 0.18)';

  const hairline = `color-mix(in srgb, ${ink} 16%, transparent)`;
  const hairlineStrong = `color-mix(in srgb, ${ink} 32%, transparent)`;
  const mutedInk = `color-mix(in srgb, ${ink} 72%, transparent)`;

  const heroSec = sections.find((s): s is HeroSection => s.type === 'hero');
  const aboutSec = sections.find((s): s is AboutSection => s.type === 'about');
  const projSec = sections.find((s): s is ProjectsSection => s.type === 'projects');
  const eduSec = sections.find((s): s is EducationSection => s.type === 'education');

  const brandName =
    heroSec?.fullName || profileOwner?.fullName || doc.seo.title || 'Kinetic Gallery';
  const ownerRole =
    heroSec?.roleTitle || profileOwner?.roleTitle || 'Exhibition Monograph';
  const ownerEmail = aboutSec?.contactInfo?.email;
  const ownerEmailHref = toMailtoHref(ownerEmail);
  const socials = aboutSec?.contactInfo?.socials ?? [];

  // Map each section type to its first index so duplicate section types never emit duplicate #id
  const firstOccurrenceByType = useMemo(() => {
    const map = new Map<PortfolioSection['type'], number>();
    sections.forEach((sec, idx) => {
      if (!map.has(sec.type)) {
        map.set(sec.type, idx);
      }
    });
    return map;
  }, [sections]);

  // Unique top-rail nav entries (with tabular index 01, 02, 03...)
  const navEntries = useMemo(() => {
    const seen = new Set<PortfolioSection['type']>();
    const list: Array<{
      type: PortfolioSection['type'];
      label: string;
      idx: number;
      num: string;
    }> = [];
    sections.forEach((sec, idx) => {
      if (seen.has(sec.type)) return;
      seen.add(sec.type);
      list.push({
        type: sec.type,
        label: getSectionNavLabel(sec),
        idx,
        num: String(list.length + 1).padStart(2, '0'),
      });
    });
    return list;
  }, [sections]);

  // Available capability tabs
  const capabilityTabs = useMemo(() => {
    const available = new Set<DossierTab>();
    sections.forEach((sec) => {
      if (sec.type === 'skills' || sec.type === 'experience' || sec.type === 'education') {
        available.add(sec.type);
      }
    });
    const tabs: DossierTab[] = ['all'];
    if (available.has('skills')) tabs.push('skills');
    if (available.has('experience')) tabs.push('experience');
    if (available.has('education')) tabs.push('education');
    return tabs;
  }, [sections]);

  const firstCapabilityIdx = useMemo(
    () =>
      sections.findIndex(
        (s) => s.type === 'skills' || s.type === 'experience' || s.type === 'education',
      ),
    [sections],
  );

  // Selected project for AssignmentDetailModal
  const allProjects = useMemo(() => projSec?.projects ?? [], [projSec]);
  const resolvedProjectIndex =
    selectedProjectIndex !== null &&
    selectedProjectIndex >= 0 &&
    selectedProjectIndex < allProjects.length
      ? selectedProjectIndex
      : -1;
  const selectedProject =
    resolvedProjectIndex >= 0 ? allProjects[resolvedProjectIndex] : null;

  // Live Scroll-Progress Bar calculation
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mainContainer = root.closest('main');
    const isScrollableMain =
      mainContainer instanceof HTMLElement &&
      mainContainer.scrollHeight > mainContainer.clientHeight + 4;

    const computeProgress = () => {
      if (isScrollableMain && mainContainer) {
        const maxScroll = mainContainer.scrollHeight - mainContainer.clientHeight;
        const pct = maxScroll > 0 ? (mainContainer.scrollTop / maxScroll) * 100 : 0;
        setScrollProgress(Math.min(100, Math.max(0, pct)));
      } else {
        const docEl = window.document.documentElement;
        const maxScroll = docEl.scrollHeight - window.innerHeight;
        const pct = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
        setScrollProgress(Math.min(100, Math.max(0, pct)));
      }
    };

    computeProgress();
    const target: EventTarget = isScrollableMain && mainContainer ? mainContainer : window;
    target.addEventListener('scroll', computeProgress, { passive: true });
    window.addEventListener('resize', computeProgress, { passive: true });
    return () => {
      target.removeEventListener('scroll', computeProgress);
      window.removeEventListener('resize', computeProgress);
    };
  }, [sections.length, projectViewMode, dossierTab]);

  // Coexist gracefully with PublicPortfolioClient's fixed top TOC when placement === 'top'
  const hasPublicTopDock = !editable && theme.tableOfContents?.placement === 'top';

  const handleNavJump = (
    e: React.MouseEvent<HTMLAnchorElement>,
    idx: number,
    secType: PortfolioSection['type'],
  ) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (editable && onSelectSection) {
      onSelectSection(idx);
    }
    if (secType === 'skills' || secType === 'experience' || secType === 'education') {
      setDossierTab('all');
    }
    requestAnimationFrame(() => {
      const targetEl = window.document.getElementById(secType);
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        const offset = 76;
        window.scrollTo({
          top: Math.max(0, window.scrollY + rect.top - offset),
          behavior: 'smooth',
        });
      }
    });
  };

  const rootStyle: React.CSSProperties = {
    backgroundColor: paper,
    color: ink,
    fontFamily: getFontStack(theme.bodyFont || 'Be Vietnam Pro'),
    ['--font-heading' as string]: getFontStack(theme.headingFont || 'Playfair Display'),
    ...tokens.cssVariables,
  };

  return (
    <div
      ref={rootRef}
      style={rootStyle}
      data-effect-tilt={theme.effects?.enableTilt ? 'enabled' : 'disabled'}
      data-effect-glow={theme.effects?.enableGlow ? 'enabled' : 'disabled'}
      data-effect-parallax={theme.effects?.enableParallax ? 'enabled' : 'disabled'}
      data-effect-float={theme.effects?.enableFloat ? 'enabled' : 'disabled'}
      data-effect-sparkles={theme.effects?.enableSparkles ? 'enabled' : 'disabled'}
      data-reveal-variant={theme.effects?.revealVariant ?? 'fade-up'}
      className={`theme-kinetic-gallery relative min-h-screen w-full max-w-full overflow-x-clip antialiased ${
        !editable ? 'pb-20 lg:pb-24' : ''
      }`}
    >
      <style>{`
        .theme-kinetic-gallery .kg-serif {
          font-family: var(--font-heading, var(--font-playfair), "Playfair Display", Georgia, serif);
        }
        .theme-kinetic-gallery .kg-dropcap::first-letter {
          float: left;
          font-family: var(--font-heading, var(--font-playfair), "Playfair Display", Georgia, serif);
          font-size: 3.4rem;
          line-height: 0.84;
          font-weight: 700;
          padding-right: 0.65rem;
          padding-top: 0.15rem;
          color: var(--kg-dropcap-color, ${vermilion});
        }
        .theme-kinetic-gallery a:focus-visible,
        .theme-kinetic-gallery button:focus-visible,
        .theme-kinetic-gallery article:focus-visible {
          outline: 2px solid ${vermilion};
          outline-offset: 2px;
        }
        @media (prefers-reduced-motion: reduce) {
          .theme-kinetic-gallery *,
          .theme-kinetic-gallery *::before,
          .theme-kinetic-gallery *::after {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* Contained Background Layers (never fixed inset-0) */}
      <BackgroundIllustrationLayer
        config={theme.backgroundIllustration}
        primaryColor={vermilion}
      />
      <VisualEffectsLayer
        effects={theme.effects}
        primaryColor={vermilion}
        secondaryColor={ochre}
      />

      {/* Architectural Vertical Guideline Overlay (subtle museum blueprint) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div
          className="h-full w-full border-x"
          style={{ borderColor: `color-mix(in srgb, ${ink} 7%, transparent)` }}
        />
      </div>

      {/* Sticky Architectural Top Rail + Live Scroll-Progress Bar */}
      <header
        className={`${
          hasPublicTopDock ? 'relative' : 'sticky top-0'
        } z-30 w-full border-b backdrop-blur-md no-print`}
        style={{
          backgroundColor: `color-mix(in srgb, ${paper} 93%, transparent)`,
          borderColor: hairline,
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          {/* Brand & Exhibition Plate Mark */}
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center border text-xs font-bold tracking-wider tabular-nums"
              style={{
                borderColor: ink,
                backgroundColor: vermilion,
                color: onVermilion,
              }}
              aria-hidden="true"
            >
              KG
            </span>
            <div className="min-w-0">
              <p className="kg-serif truncate text-sm font-semibold italic sm:text-base">
                {brandName}
              </p>
              <p
                className="truncate text-[10px] font-semibold uppercase tracking-[0.2em]"
                style={{ color: mutedInk }}
              >
                {ownerRole}
              </p>
            </div>
          </div>

          {/* Desktop Tabular Index Nav */}
          <nav
            aria-label="Điều hướng triển lãm"
            data-testid="kinetic-gallery-nav"
            className="hidden items-center gap-1 md:flex lg:gap-2"
          >
            {navEntries.slice(0, 6).map((entry) => {
              const isNavActive = editable && activeSectionIndex === entry.idx;
              return (
                <a
                  key={`${entry.type}-${entry.idx}`}
                  href={`#${entry.type}`}
                  onClick={(e) => handleNavJump(e, entry.idx, entry.type)}
                  aria-current={isNavActive ? 'location' : undefined}
                  className="inline-flex min-h-[36px] items-center gap-1.5 border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors"
                  style={{
                    borderColor: isNavActive ? vermilion : 'transparent',
                    backgroundColor: isNavActive ? archivalCard : 'transparent',
                    color: isNavActive ? vermilion : ink,
                  }}
                >
                  <span
                    className="tabular-nums text-[10px]"
                    style={{ color: vermilion }}
                  >
                    {entry.num}
                  </span>
                  <span>{entry.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Right Archive Stamp + Mobile Menu Toggle */}
          <div className="flex shrink-0 items-center gap-2">
            <span
              className="hidden border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] tabular-nums lg:inline-flex"
              style={{
                borderColor: hairlineStrong,
                backgroundColor: archivalCard,
                color: ink,
              }}
            >
              ARCHIVE · VOL. 2026
            </span>

            {ownerEmailHref && (
              <a
                href={ownerEmailHref}
                className="hidden min-h-[36px] items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] transition-opacity hover:opacity-90 sm:inline-flex"
                style={{
                  backgroundColor: ink,
                  color: paper,
                }}
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Liên hệ</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Đóng mục lục' : 'Mở mục lục'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border md:hidden"
              style={{
                borderColor: hairlineStrong,
                backgroundColor: archivalCard,
                color: ink,
              }}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Architectural Drawer */}
        {mobileMenuOpen && (
          <div
            className="border-t px-4 py-3 md:hidden"
            style={{ borderColor: hairline, backgroundColor: archivalCard }}
          >
            <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] opacity-70">
              <span>ARCHIVE · VOL. 2026</span>
              <span className="tabular-nums">{navEntries.length} SECTIONS</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {navEntries.map((entry) => (
                <a
                  key={`mobile-${entry.type}-${entry.idx}`}
                  href={`#${entry.type}`}
                  onClick={(e) => handleNavJump(e, entry.idx, entry.type)}
                  className="flex min-h-[44px] items-center justify-between border px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em]"
                  style={{ borderColor: hairline, backgroundColor: paper }}
                >
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums" style={{ color: vermilion }}>
                      {entry.num}
                    </span>
                    <span>{entry.label}</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 opacity-60" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* 2px Vermilion Live Scroll-Progress Bar */}
        <div
          aria-hidden="true"
          className="relative h-[2px] w-full overflow-hidden"
          style={{ backgroundColor: `color-mix(in srgb, ${ink} 8%, transparent)` }}
        >
          <div
            data-testid="kinetic-scroll-progress"
            className="h-full"
            style={{
              width: `${scrollProgress}%`,
              backgroundColor: vermilion,
            }}
          />
        </div>
      </header>

      {/* Main Dynamic Sections */}
      <main className="relative z-10 w-full">
        {sections.map((section, idx) => {
          const isFirstOccurrence = firstOccurrenceByType.get(section.type) === idx;
          const isActive = editable && activeSectionIndex === idx;
          const isCapabilitySection =
            section.type === 'skills' ||
            section.type === 'experience' ||
            section.type === 'education';

          const isHiddenByDossierTab =
            isCapabilitySection &&
            dossierTab !== 'all' &&
            dossierTab !== section.type;

          const sectionAccent = section.accentColor ?? vermilion;
          const sectionHeadingFont = getFontStack(
            section.headingFont ?? (theme.headingFont || 'Playfair Display'),
          );
          const sectionBodyFont = getFontStack(
            section.bodyFont ?? (theme.bodyFont || 'Be Vietnam Pro'),
          );

          const sectionStyle: React.CSSProperties = {
            fontFamily: sectionBodyFont,
            color: section.textColor,
            backgroundColor: section.backgroundColor,
            ['--font-heading' as string]: sectionHeadingFont,
            ['--section-heading-color' as string]: section.headingColor,
            ['--section-text-color' as string]: section.textColor,
            ['--section-surface-color' as string]: section.surfaceColor,
            ['--primary' as string]: sectionAccent,
            ['--kg-dropcap-color' as string]: section.headingColor || sectionAccent,
          };

          const sectionInteractiveClass = editable
            ? `cursor-pointer transition-shadow ${
                isActive
                  ? 'ring-2 ring-inset shadow-inner'
                  : 'hover:ring-1 hover:ring-inset hover:ring-amber-600/40'
              }`
            : '';

          const handleSectionClick = () => {
            if (editable && onSelectSection) {
              onSelectSection(idx);
            }
          };

          // Render Capabilities & Dossier Filter Bar right before the first capability section
          const dossierBar =
            idx === firstCapabilityIdx && capabilityTabs.length > 2 ? (
              <div
                key={`dossier-tabs-${idx}`}
                className="mx-auto max-w-7xl border-b px-4 pt-12 pb-6 sm:px-6 lg:px-8"
                style={{ borderColor: hairline }}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p
                      className="text-[11px] font-bold uppercase tracking-[0.22em]"
                      style={{ color: vermilion }}
                    >
                      03 · HỒ SƠ NĂNG LỰC &amp; QUÁ TRÌNH
                    </p>
                    <h2 className="kg-serif mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
                      Capabilities &amp; Dossier
                    </h2>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Lọc hồ sơ năng lực"
                    className="flex flex-wrap gap-1.5"
                  >
                    {capabilityTabs.map((tab) => {
                      const active = dossierTab === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setDossierTab(tab)}
                          className="inline-flex min-h-[36px] items-center border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] transition-colors"
                          style={{
                            borderColor: active ? ink : hairlineStrong,
                            backgroundColor: active ? ink : archivalCard,
                            color: active ? paper : ink,
                          }}
                        >
                          {DOSSIER_TAB_LABELS[tab]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null;

          // If filtered out by dossier tab, still render dossierBar if this was the first capability section
          if (isHiddenByDossierTab) {
            return <React.Fragment key={`${section.type}-${idx}`}>{dossierBar}</React.Fragment>;
          }

          const renderTagsStrip = () =>
            section.tags && section.tags.length > 0 ? (
              <div className="relative z-10 mx-auto mt-6 flex max-w-7xl flex-wrap gap-2">
                {section.tags.map((tag) => (
                  <span
                    key={tag}
                    className="border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider"
                    style={{
                      borderColor: hairlineStrong,
                      backgroundColor: archivalCard,
                      color: sectionAccent,
                    }}
                  >
                    #{tag.replace(/^#+/, '')}
                  </span>
                ))}
              </div>
            ) : null;

          const renderEditableBadge = () =>
            editable ? (
              <div
                className="pointer-events-none absolute right-4 top-3 z-20 border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em]"
                style={{
                  borderColor: isActive ? vermilion : hairlineStrong,
                  backgroundColor: isActive ? vermilion : archivalCard,
                  color: isActive ? onVermilion : ink,
                }}
              >
                {SECTION_NAV_TITLES[section.type]} · {String(idx + 1).padStart(2, '0')}
              </div>
            ) : null;

          // ======================== 1. HERO SECTION ========================
          if (section.type === 'hero') {
            const rawHeadline = section.headline?.trim() || brandName;
            const { upright, italic } = splitMonumentalHeadline(rawHeadline);
            const avatarSrc = sanitizeImageSrc(
              section.avatar?.url || profileOwner?.avatarUrl,
            );
            const quickTags = section.quickTags?.length
              ? section.quickTags
              : ['Nghiên cứu', 'Thiết kế hệ thống', 'Triển khai số'];
            const ctas = section.ctaButtons ?? [];

            return (
              <section
                key={`${section.type}-${idx}`}
                id={isFirstOccurrence ? 'hero' : undefined}
                data-section-type="hero"
                data-section-motif={section.motif ?? 'none'}
                data-section-custom-background={section.backgroundColor ? 'true' : 'false'}
                data-section-custom-surface={section.surfaceColor ? 'true' : 'false'}
                data-section-custom-heading-color={section.headingColor ? 'true' : 'false'}
                data-section-custom-text-color={section.textColor ? 'true' : 'false'}
                onClick={handleSectionClick}
                style={{
                  ...sectionStyle,
                  borderColor: hairline,
                  ['--tw-ring-color' as string]: isActive ? vermilion : undefined,
                }}
                className={`relative border-b ${sectionInteractiveClass}`}
              >
                {section.motif && section.motif !== 'none' && (
                  <SectionMotif
                    presetId={section.motif}
                    primaryColor={sectionAccent}
                    opacity={0.18}
                    className="absolute inset-0"
                  />
                )}
                {renderEditableBadge()}

                {/* 1px Architectural Crosshairs (+) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 mx-auto hidden max-w-7xl px-4 sm:px-6 lg:block lg:px-8"
                >
                  <span
                    className="absolute left-6 top-6 select-none font-mono text-sm leading-none opacity-45"
                    style={{ color: ink }}
                  >
                    +
                  </span>
                  <span
                    className="absolute right-6 top-6 select-none font-mono text-sm leading-none opacity-45"
                    style={{ color: ink }}
                  >
                    +
                  </span>
                  <span
                    className="absolute bottom-6 left-6 select-none font-mono text-sm leading-none opacity-45"
                    style={{ color: ink }}
                  >
                    +
                  </span>
                  <span
                    className="absolute bottom-6 right-6 select-none font-mono text-sm leading-none opacity-45"
                    style={{ color: ink }}
                  >
                    +
                  </span>
                </div>

                <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                  {/* Top Plate Eyebrow */}
                  <div
                    className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b pb-3 text-[11px] font-bold uppercase tracking-[0.22em]"
                    style={{ borderColor: hairline }}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block h-2 w-2"
                        style={{ backgroundColor: vermilion }}
                        aria-hidden="true"
                      />
                      {section.portfolioLabel || 'EXHIBITION PLATE · 00'}
                    </span>
                    <span className="tabular-nums" style={{ color: mutedInk }}>
                      INDEX {String(sections.length).padStart(2, '0')} · {ownerRole}
                    </span>
                  </div>

                  {/* Asymmetric 7 / 5 Hero Grid */}
                  <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
                    <div className="min-w-0 space-y-6 lg:col-span-7">
                      <h1 className="kg-serif text-[clamp(2.35rem,6.4vw,4.9rem)] font-bold leading-[0.98] tracking-[-0.025em]">
                        {upright}
                        {italic ? (
                          <>
                            {' '}
                            <em
                              className="font-normal italic"
                              style={{ color: sectionAccent }}
                            >
                              {italic}
                            </em>
                          </>
                        ) : null}
                      </h1>

                      {section.fullName &&
                        section.fullName.trim() !== rawHeadline && (
                          <p
                            className="kg-serif text-xl italic sm:text-2xl"
                            style={{ color: mutedInk }}
                          >
                            — {section.fullName}
                          </p>
                        )}

                      {section.shortBio && (
                        <p
                          className="max-w-xl text-sm leading-relaxed sm:text-base"
                          style={{ color: mutedInk }}
                        >
                          {section.shortBio}
                        </p>
                      )}

                      {quickTags.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {quickTags.map((tag, tIdx) => (
                            <span
                              key={`${tag}-${tIdx}`}
                              className="border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]"
                              style={{
                                borderColor: hairlineStrong,
                                backgroundColor: archivalCard,
                              }}
                            >
                              <span
                                className="mr-1.5 tabular-nums"
                                style={{ color: ochre }}
                              >
                                0{tIdx + 1}
                              </span>
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Right: Archival Specimen Portrait with Corner Crop Marks */}
                    {section.showAvatar !== false && (
                      <div className="flex justify-center lg:col-span-5 lg:justify-end">
                        <figure
                          className="relative w-full max-w-[360px] border p-4 sm:p-5"
                          style={{
                            borderColor: hairlineStrong,
                            backgroundColor: archivalCard,
                          }}
                        >
                          {/* Corner Crop Marks ┌ ┐ └ ┘ */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -left-1.5 -top-1.5 h-4 w-4 border-l-2 border-t-2"
                            style={{ borderColor: ink }}
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-1.5 -top-1.5 h-4 w-4 border-r-2 border-t-2"
                            style={{ borderColor: ink }}
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-4 w-4 border-b-2 border-l-2"
                            style={{ borderColor: ink }}
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-4 w-4 border-b-2 border-r-2"
                            style={{ borderColor: ink }}
                          />

                          <div
                            className="relative aspect-[4/5] w-full overflow-hidden border"
                            style={{
                              borderColor: hairline,
                              backgroundColor: paper,
                            }}
                          >
                            {avatarSrc ? (
                              <img
                                src={avatarSrc}
                                alt={section.fullName || brandName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                                <span
                                  className="kg-serif text-6xl font-bold italic"
                                  style={{ color: sectionAccent }}
                                >
                                  {getInitials(section.fullName || brandName)}
                                </span>
                                <span className="mt-3 text-[10px] font-bold uppercase tracking-[0.22em] opacity-65">
                                  ARCHIVAL SPECIMEN
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Museum Plaque Caption */}
                          <figcaption
                            className="mt-3 flex items-center justify-between gap-2 border-t pt-3 text-[11px]"
                            style={{ borderColor: hairline }}
                          >
                            <span
                              className="font-bold uppercase tracking-[0.16em] tabular-nums"
                              style={{ color: sectionAccent }}
                            >
                              FIG. 00 — PROFILE
                            </span>
                            <span className="truncate font-medium opacity-80">
                              {section.fullName || brandName}
                            </span>
                          </figcaption>
                        </figure>
                      </div>
                    )}
                  </div>

                  {/* 3-Column Metadata Baseline Strip (ROLE, FOCUS, ACTIONS) */}
                  <div
                    className="mt-10 grid grid-cols-1 divide-y border md:grid-cols-3 md:divide-x md:divide-y-0"
                    style={{
                      borderColor: hairlineStrong,
                      backgroundColor: archivalCard,
                    }}
                  >
                    <div className="p-4 sm:p-5" style={{ borderColor: hairline }}>
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.22em]"
                        style={{ color: ochre }}
                      >
                        ROLE
                      </p>
                      <p className="mt-1.5 text-sm font-semibold">
                        {section.roleTitle || profileOwner?.roleTitle || 'Creator'}
                      </p>
                    </div>

                    <div className="p-4 sm:p-5" style={{ borderColor: hairline }}>
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.22em]"
                        style={{ color: ochre }}
                      >
                        FOCUS
                      </p>
                      <p className="mt-1.5 text-sm font-medium opacity-85">
                        {quickTags.slice(0, 3).join(' · ')}
                      </p>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-2.5 p-4 sm:p-5"
                      style={{ borderColor: hairline }}
                    >
                      <p
                        className="w-full text-[10px] font-bold uppercase tracking-[0.22em]"
                        style={{ color: ochre }}
                      >
                        ACTIONS
                      </p>
                      {ctas.length > 0 ? (
                        ctas.slice(0, 2).map((btn, bIdx) => {
                          const safeUrl = sanitizeHref(btn.href) || '#projects';
                          const isPrimary = bIdx === 0 || btn.style === 'primary';
                          return (
                            <a
                              key={`${btn.label}-${bIdx}`}
                              href={safeUrl}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex min-h-[38px] items-center gap-1.5 border px-4 py-1.5 text-xs font-bold uppercase tracking-[0.14em] transition-opacity hover:opacity-90"
                              style={
                                isPrimary
                                  ? {
                                      backgroundColor: sectionAccent,
                                      borderColor: sectionAccent,
                                      color: onVermilion,
                                    }
                                  : {
                                      borderColor: hairlineStrong,
                                      backgroundColor: paper,
                                      color: ink,
                                    }
                              }
                            >
                              <span>{btn.label}</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          );
                        })
                      ) : (
                        <a
                          href={projSec ? '#projects' : '#contact'}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex min-h-[38px] items-center gap-1.5 border px-4 py-1.5 text-xs font-bold uppercase tracking-[0.14em]"
                          style={{
                            backgroundColor: sectionAccent,
                            borderColor: sectionAccent,
                            color: onVermilion,
                          }}
                        >
                          <span>Xem triển lãm</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {renderTagsStrip()}
                </div>
              </section>
            );
          }

          // ======================== 2. ABOUT SECTION ========================
          if (section.type === 'about') {
            const hidden = new Set(section.contactInfo?.hiddenFields ?? []);
            const emailVal = !hidden.has('email') ? section.contactInfo?.email : undefined;
            const phoneVal = !hidden.has('phone') ? section.contactInfo?.phone : undefined;
            const locationVal = !hidden.has('location')
              ? section.contactInfo?.location
              : undefined;
            const websiteVal = !hidden.has('website')
              ? section.contactInfo?.website
              : undefined;
            const websiteHref = sanitizeHref(websiteVal);
            const learningGoals =
              section.learningGoals || profileOwner?.learningGoals;
            const portfolioObjective =
              section.portfolioObjective || profileOwner?.portfolioObjective;

            const eduSchool = section.educationSchool || eduSec?.items[0]?.school;
            const eduDegree = section.educationDegree || eduSec?.items[0]?.degree;
            const eduPeriod = section.educationPeriod || eduSec?.items[0]?.period;

            return (
              <section
                key={`${section.type}-${idx}`}
                id={isFirstOccurrence ? 'about' : undefined}
                data-section-type="about"
                data-section-motif={section.motif ?? 'none'}
                data-section-custom-background={section.backgroundColor ? 'true' : 'false'}
                data-section-custom-surface={section.surfaceColor ? 'true' : 'false'}
                data-section-custom-heading-color={section.headingColor ? 'true' : 'false'}
                data-section-custom-text-color={section.textColor ? 'true' : 'false'}
                onClick={handleSectionClick}
                style={{
                  ...sectionStyle,
                  borderColor: hairline,
                  ['--tw-ring-color' as string]: isActive ? vermilion : undefined,
                }}
                className={`relative border-b ${sectionInteractiveClass}`}
              >
                {section.motif && section.motif !== 'none' && (
                  <SectionMotif
                    presetId={section.motif}
                    primaryColor={sectionAccent}
                    opacity={0.18}
                    className="absolute inset-0"
                  />
                )}
                {renderEditableBadge()}

                <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
                  <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: hairline }}>
                    <div>
                      <p
                        className="text-[11px] font-bold uppercase tracking-[0.22em]"
                        style={{ color: sectionAccent }}
                      >
                        01 · MONOGRAPH &amp; DOSSIER
                      </p>
                      <h2 className="kg-serif mt-1.5 text-3xl font-bold tracking-tight sm:text-5xl">
                        {section.title}
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.2em] tabular-nums opacity-65">
                      ARCHIVE PLATE 01
                    </span>
                  </div>

                  {/* Asymmetric 5 / 7 Split */}
                  <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
                    {/* Left 5 cols: Drop-Cap Editorial Biography + Goals */}
                    <div className="min-w-0 space-y-6 lg:col-span-5">
                      <p className="kg-dropcap whitespace-pre-line text-sm leading-7 sm:text-base sm:leading-8">
                        {section.biography}
                      </p>

                      {learningGoals && (
                        <div
                          data-about-frame="true"
                          className="border p-5"
                          style={{
                            borderColor: hairlineStrong,
                            backgroundColor: archivalCard,
                          }}
                        >
                          <p
                            className="text-[10px] font-bold uppercase tracking-[0.2em]"
                            style={{ color: sectionAccent }}
                          >
                            {section.cardTitles?.learningGoals || 'MỤC TIÊU HỌC TẬP'}
                          </p>
                          <p className="mt-2 text-sm leading-relaxed opacity-90">
                            {learningGoals}
                          </p>
                        </div>
                      )}

                      {portfolioObjective && (
                        <div
                          data-about-frame="true"
                          className="border p-5"
                          style={{
                            borderColor: hairlineStrong,
                            backgroundColor: archivalCard,
                          }}
                        >
                          <p
                            className="text-[10px] font-bold uppercase tracking-[0.2em]"
                            style={{ color: ochre }}
                          >
                            {section.cardTitles?.portfolioObjective ||
                              'ĐỊNH HƯỚNG PORTFOLIO'}
                          </p>
                          <p className="mt-2 text-sm leading-relaxed opacity-90">
                            {portfolioObjective}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Right 7 cols: Hairline-Ruled Highlight Plaques + Education/Contact Grid */}
                    <div className="min-w-0 space-y-6 lg:col-span-7">
                      {(section.highlights?.length ?? 0) > 0 && (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          {section.highlights.map((hl, hIdx) => (
                            <div
                              key={`${hl.label}-${hIdx}`}
                              data-about-frame="true"
                              className="flex flex-col justify-between border p-5"
                              style={{
                                borderColor: hairlineStrong,
                                backgroundColor: archivalCard,
                              }}
                            >
                              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em]">
                                <span
                                  className="tabular-nums"
                                  style={{ color: sectionAccent }}
                                >
                                  {String(hIdx + 1).padStart(2, '0')}
                                </span>
                                <span className="opacity-55">PLAQUE</span>
                              </div>
                              <div className="mt-4">
                                <p className="kg-serif text-xl font-bold leading-snug sm:text-2xl">
                                  {hl.value}
                                </p>
                                {hl.label && (
                                  <p
                                    className="mt-1 text-xs font-medium"
                                    style={{ color: mutedInk }}
                                  >
                                    {hl.label}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Education & Contact Registry */}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {(eduSchool || eduDegree) && (
                          <div
                            data-about-frame="true"
                            className="border p-5"
                            style={{
                              borderColor: hairlineStrong,
                              backgroundColor: archivalCard,
                            }}
                          >
                            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: ochre }}>
                              <GraduationCap className="h-3.5 w-3.5" />
                              <span>{section.cardTitles?.education || 'HỌC VẤN'}</span>
                            </div>
                            {eduDegree && (
                              <p className="mt-3 text-sm font-bold">{eduDegree}</p>
                            )}
                            {eduSchool && (
                              <p className="mt-1 text-xs opacity-80">{eduSchool}</p>
                            )}
                            {eduPeriod && (
                              <p
                                className="mt-2 text-[11px] font-semibold tabular-nums"
                                style={{ color: sectionAccent }}
                              >
                                {eduPeriod}
                              </p>
                            )}
                          </div>
                        )}

                        <div
                          data-about-frame="true"
                          className="border p-5"
                          style={{
                            borderColor: hairlineStrong,
                            backgroundColor: archivalCard,
                          }}
                        >
                          <p
                            className="text-[10px] font-bold uppercase tracking-[0.2em]"
                            style={{ color: ochre }}
                          >
                            {section.cardTitles?.contact || 'THÔNG TIN LIÊN HỆ'}
                          </p>
                          <ul className="mt-3 space-y-2 text-xs">
                            {emailVal && (
                              <li className="flex items-center gap-2 break-all">
                                <Mail className="h-3.5 w-3.5 shrink-0 opacity-70" />
                                <a
                                  href={toMailtoHref(emailVal) || '#contact'}
                                  onClick={(e) => e.stopPropagation()}
                                  className="underline decoration-current/30 underline-offset-4 hover:opacity-80"
                                >
                                  {emailVal}
                                </a>
                              </li>
                            )}
                            {phoneVal && (
                              <li className="flex items-center gap-2">
                                <Phone className="h-3.5 w-3.5 shrink-0 opacity-70" />
                                <span>{phoneVal}</span>
                              </li>
                            )}
                            {locationVal && (
                              <li className="flex items-center gap-2">
                                <MapPin className="h-3.5 w-3.5 shrink-0 opacity-70" />
                                <span>{locationVal}</span>
                              </li>
                            )}
                            {websiteVal && (
                              <li className="flex items-center gap-2 break-all">
                                <Globe className="h-3.5 w-3.5 shrink-0 opacity-70" />
                                {websiteHref ? (
                                  <a
                                    href={websiteHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="underline decoration-current/30 underline-offset-4 hover:opacity-80"
                                  >
                                    {websiteVal}
                                  </a>
                                ) : (
                                  <span>{websiteVal}</span>
                                )}
                              </li>
                            )}
                            {(section.contactInfo?.customItems ?? []).map((item) => {
                              const itemHref = sanitizeHref(item.href);
                              return (
                                <li
                                  key={item.id}
                                  className="flex items-center gap-2 break-all"
                                >
                                  <span className="font-semibold opacity-75">
                                    {item.label}:
                                  </span>
                                  {itemHref ? (
                                    <a
                                      href={itemHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="underline underline-offset-4"
                                    >
                                      {item.value}
                                    </a>
                                  ) : (
                                    <span>{item.value}</span>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                          {socials.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5 border-t pt-3" style={{ borderColor: hairline }}>
                              {socials.map((soc, sIdx) => {
                                const safeSoc = sanitizeHref(soc.url);
                                if (!safeSoc) return null;
                                return (
                                  <a
                                    key={`${soc.platform}-${sIdx}`}
                                    href={safeSoc}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider transition-opacity hover:opacity-75"
                                    style={{ borderColor: hairlineStrong }}
                                  >
                                    <span>{soc.platform}</span>
                                    <ExternalLink className="h-2.5 w-2.5" />
                                  </a>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {renderTagsStrip()}
                </div>
              </section>
            );
          }

          // ======================== 3. PROJECTS SECTION ========================
          if (section.type === 'projects') {
            const projects = section.projects ?? [];
            const leadProject = projects[0] ?? null;
            const remainingProjects = projects.slice(1);

            const openProject = (e: React.MouseEvent, projIdx: number) => {
              e.stopPropagation();
              setSelectedProjectIndex(projIdx);
            };

            return (
              <section
                key={`${section.type}-${idx}`}
                id={isFirstOccurrence ? 'projects' : undefined}
                data-section-type="projects"
                data-section-motif={section.motif ?? 'none'}
                data-section-custom-background={section.backgroundColor ? 'true' : 'false'}
                data-section-custom-surface={section.surfaceColor ? 'true' : 'false'}
                data-section-custom-heading-color={section.headingColor ? 'true' : 'false'}
                data-section-custom-text-color={section.textColor ? 'true' : 'false'}
                onClick={handleSectionClick}
                style={{
                  ...sectionStyle,
                  borderColor: hairline,
                  ['--tw-ring-color' as string]: isActive ? vermilion : undefined,
                }}
                className={`relative border-b ${sectionInteractiveClass}`}
              >
                {section.motif && section.motif !== 'none' && (
                  <SectionMotif
                    presetId={section.motif}
                    primaryColor={sectionAccent}
                    opacity={0.18}
                    className="absolute inset-0"
                  />
                )}
                {renderEditableBadge()}

                <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
                  {/* Projects Header + Segmented Toggle */}
                  <div
                    className="mb-10 flex flex-col gap-5 border-b pb-5 sm:flex-row sm:items-end sm:justify-between"
                    style={{ borderColor: hairline }}
                  >
                    <div className="min-w-0">
                      <p
                        className="text-[11px] font-bold uppercase tracking-[0.22em]"
                        style={{ color: sectionAccent }}
                      >
                        02 · EXHIBITION CATALOG ·{' '}
                        <span className="tabular-nums">
                          {String(projects.length).padStart(2, '0')} WORKS
                        </span>
                      </p>
                      <h2 className="kg-serif mt-1.5 text-3xl font-bold tracking-tight sm:text-5xl">
                        {section.title}
                      </h2>
                      {section.subtitle && (
                        <p className="mt-2 max-w-2xl text-sm" style={{ color: mutedInk }}>
                          {section.subtitle}
                        </p>
                      )}
                    </div>

                    {/* Interactive Dual-Mode Toggle: Exhibition Grid | Catalog Index */}
                    <div
                      className="inline-flex shrink-0 border p-1"
                      style={{
                        borderColor: hairlineStrong,
                        backgroundColor: archivalCard,
                      }}
                      role="group"
                      aria-label="Chế độ hiển thị dự án"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-pressed={projectViewMode === 'grid'}
                        onClick={() => setProjectViewMode('grid')}
                        className="inline-flex min-h-[36px] items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors"
                        style={
                          projectViewMode === 'grid'
                            ? { backgroundColor: ink, color: paper }
                            : { color: ink }
                        }
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        <span>Exhibition Grid</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={projectViewMode === 'index'}
                        onClick={() => setProjectViewMode('index')}
                        className="inline-flex min-h-[36px] items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors"
                        style={
                          projectViewMode === 'index'
                            ? { backgroundColor: ink, color: paper }
                            : { color: ink }
                        }
                      >
                        <List className="h-3.5 w-3.5" />
                        <span>Catalog Index</span>
                      </button>
                    </div>
                  </div>

                  {projects.length === 0 ? (
                    <div
                      className="border p-10 text-center text-sm opacity-75"
                      style={{ borderColor: hairline, backgroundColor: archivalCard }}
                    >
                      Chưa có bài tập hoặc dự án nào được trưng bày trong danh mục.
                    </div>
                  ) : projectViewMode === 'grid' ? (
                    /* -------- MODE A: EXHIBITION GRID -------- */
                    <div className="space-y-8">
                      {leadProject && (() => {
                        const coverSrc = sanitizeImageSrc(leadProject.media?.[0]?.url);
                        const hasSafeDocx = Boolean(sanitizeHref(leadProject.docxUrl));
                        const hasSafeVideo = Boolean(sanitizeHref(leadProject.videoUrl));
                        return (
                          <article
                            data-project-card="true"
                            data-project-id={leadProject.id}
                            tabIndex={0}
                            onClick={(e) => openProject(e, 0)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedProjectIndex(0);
                              }
                            }}
                            className="group grid cursor-pointer overflow-hidden border transition-colors lg:grid-cols-12"
                            style={{
                              borderColor: hairlineStrong,
                              backgroundColor: archivalCard,
                            }}
                          >
                            <div
                              className="relative aspect-[16/10] w-full overflow-hidden border-b lg:col-span-7 lg:aspect-auto lg:min-h-[360px] lg:border-b-0 lg:border-r"
                              style={{ borderColor: hairline, backgroundColor: paper }}
                            >
                              {coverSrc ? (
                                <img
                                  src={coverSrc}
                                  alt={leadProject.title}
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                                />
                              ) : (
                                <div className="flex h-full min-h-[240px] w-full flex-col items-center justify-center p-8 text-center">
                                  <span
                                    className="kg-serif text-5xl font-bold italic"
                                    style={{ color: sectionAccent }}
                                  >
                                    FIG. 01
                                  </span>
                                  <span className="mt-2 text-xs uppercase tracking-[0.2em] opacity-65">
                                    {leadProject.category}
                                  </span>
                                </div>
                              )}
                              <span
                                className="absolute left-3 top-3 border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] tabular-nums"
                                style={{
                                  borderColor: ink,
                                  backgroundColor: paper,
                                  color: ink,
                                }}
                              >
                                FIG. 01 · LEAD EXHIBIT
                              </span>
                            </div>

                            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
                              <div className="space-y-4">
                                <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.18em]">
                                  <span style={{ color: sectionAccent }}>
                                    {leadProject.exerciseNumber || leadProject.category}
                                  </span>
                                  <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                </div>

                                <h3 className="kg-serif text-2xl font-bold leading-tight sm:text-3xl">
                                  {leadProject.title}
                                </h3>

                                <p
                                  className="line-clamp-4 text-sm leading-relaxed"
                                  style={{ color: mutedInk }}
                                >
                                  {leadProject.summary}
                                </p>

                                {(leadProject.metrics?.length ?? 0) > 0 && (
                                  <div className="grid grid-cols-2 gap-2 pt-1">
                                    {leadProject.metrics.slice(0, 2).map((m, mIdx) => (
                                      <div
                                        key={`${m.label}-${mIdx}`}
                                        className="border p-2.5"
                                        style={{
                                          borderColor: hairline,
                                          backgroundColor: paper,
                                        }}
                                      >
                                        <p className="truncate text-[10px] font-bold uppercase tracking-wider opacity-65">
                                          {m.label}
                                        </p>
                                        <p
                                          className="mt-0.5 truncate text-sm font-bold tabular-nums"
                                          style={{ color: sectionAccent }}
                                        >
                                          {m.value}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div
                                className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4"
                                style={{ borderColor: hairline }}
                              >
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {hasSafeDocx && (
                                    <span
                                      className="inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                      style={{
                                        borderColor: sectionAccent,
                                        backgroundColor: sectionAccent,
                                        color: onVermilion,
                                      }}
                                    >
                                      <FileText className="h-3 w-3" />
                                      DOCX
                                    </span>
                                  )}
                                  {hasSafeVideo && (
                                    <span
                                      className="inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                      style={{ borderColor: hairlineStrong }}
                                    >
                                      <PlayCircle className="h-3 w-3" />
                                      Video
                                    </span>
                                  )}
                                  {(leadProject.tags ?? []).slice(0, 2).map((t) => (
                                    <span
                                      key={t}
                                      className="border px-2 py-0.5 text-[10px] font-medium opacity-80"
                                      style={{ borderColor: hairline }}
                                    >
                                      #{t}
                                    </span>
                                  ))}
                                </div>
                                <span
                                  className="text-[11px] font-bold uppercase tracking-[0.16em]"
                                  style={{ color: sectionAccent }}
                                >
                                  Mở hồ sơ ↗
                                </span>
                              </div>
                            </div>
                          </article>
                        );
                      })()}

                      {remainingProjects.length > 0 && (
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                          {remainingProjects.map((proj, rIdx) => {
                            const projIndex = rIdx + 1;
                            const figNum = String(rIdx + 2).padStart(2, '0');
                            const coverSrc = sanitizeImageSrc(proj.media?.[0]?.url);
                            const hasSafeDocx = Boolean(sanitizeHref(proj.docxUrl));
                            const hasSafeVideo = Boolean(sanitizeHref(proj.videoUrl));
                            return (
                              <article
                                key={proj.id}
                                data-project-card="true"
                                data-project-id={proj.id}
                                tabIndex={0}
                                onClick={(e) => openProject(e, projIndex)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setSelectedProjectIndex(projIndex);
                                  }
                                }}
                                className="group flex cursor-pointer flex-col overflow-hidden border transition-colors"
                                style={{
                                  borderColor: hairlineStrong,
                                  backgroundColor: archivalCard,
                                }}
                              >
                                <div
                                  className="relative aspect-[16/10] w-full overflow-hidden border-b"
                                  style={{
                                    borderColor: hairline,
                                    backgroundColor: paper,
                                  }}
                                >
                                  {coverSrc ? (
                                    <img
                                      src={coverSrc}
                                      alt={proj.title}
                                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                                      <span
                                        className="kg-serif text-4xl font-bold italic"
                                        style={{ color: ochre }}
                                      >
                                        FIG. {figNum}
                                      </span>
                                    </div>
                                  )}
                                  <span
                                    className="absolute left-3 top-3 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] tabular-nums"
                                    style={{
                                      borderColor: ink,
                                      backgroundColor: paper,
                                      color: ink,
                                    }}
                                  >
                                    FIG. {figNum}
                                  </span>
                                </div>

                                <div className="flex flex-1 flex-col justify-between p-6">
                                  <div className="space-y-2.5">
                                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.18em]">
                                      <span style={{ color: ochre }}>
                                        {proj.exerciseNumber || proj.category}
                                      </span>
                                      <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                    </div>
                                    <h3 className="kg-serif text-xl font-bold leading-snug sm:text-2xl">
                                      {proj.title}
                                    </h3>
                                    <p
                                      className="line-clamp-3 text-sm leading-relaxed"
                                      style={{ color: mutedInk }}
                                    >
                                      {proj.summary}
                                    </p>
                                  </div>

                                  <div
                                    className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5"
                                    style={{ borderColor: hairline }}
                                  >
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {hasSafeDocx && (
                                        <span
                                          className="inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                          style={{
                                            borderColor: sectionAccent,
                                            backgroundColor: sectionAccent,
                                            color: onVermilion,
                                          }}
                                        >
                                          <FileText className="h-3 w-3" />
                                          DOCX
                                        </span>
                                      )}
                                      {hasSafeVideo && (
                                        <span
                                          className="inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                          style={{ borderColor: hairlineStrong }}
                                        >
                                          <PlayCircle className="h-3 w-3" />
                                          Video
                                        </span>
                                      )}
                                      {(proj.tags ?? []).slice(0, 2).map((t) => (
                                        <span
                                          key={t}
                                          className="border px-2 py-0.5 text-[10px] opacity-75"
                                          style={{ borderColor: hairline }}
                                        >
                                          #{t}
                                        </span>
                                      ))}
                                    </div>
                                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] opacity-70 group-hover:opacity-100">
                                      Chi tiết ↗
                                    </span>
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* -------- MODE B: ARCHITECTURAL CATALOG INDEX -------- */
                    <div
                      className="border"
                      style={{
                        borderColor: hairlineStrong,
                        backgroundColor: archivalCard,
                      }}
                    >
                      {/* Desktop Index Table Header */}
                      <div
                        className="hidden grid-cols-12 gap-4 border-b px-5 py-3 text-[10px] font-bold uppercase tracking-[0.2em] md:grid"
                        style={{ borderColor: hairlineStrong, color: mutedInk }}
                      >
                        <div className="col-span-1">NO.</div>
                        <div className="col-span-5">TITLE</div>
                        <div className="col-span-3">CATEGORY</div>
                        <div className="col-span-2">ARTIFACTS</div>
                        <div className="col-span-1 text-right">OPEN</div>
                      </div>

                      <div className="divide-y" style={{ borderColor: hairline }}>
                        {projects.map((proj, pIdx) => {
                          const figNum = String(pIdx + 1).padStart(2, '0');
                          const hasSafeDocx = Boolean(sanitizeHref(proj.docxUrl));
                          const hasSafeVideo = Boolean(sanitizeHref(proj.videoUrl));
                          const mediaCount = proj.media?.length ?? 0;

                          return (
                            <article
                              key={proj.id}
                              data-project-card="true"
                              data-project-id={proj.id}
                              tabIndex={0}
                              onClick={(e) => openProject(e, pIdx)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setSelectedProjectIndex(pIdx);
                                }
                              }}
                              className="group grid cursor-pointer grid-cols-1 gap-3 px-4 py-4 transition-colors hover:bg-black/[0.03] sm:px-5 md:grid-cols-12 md:items-center md:gap-4"
                            >
                              <div className="flex items-center justify-between md:col-span-1">
                                <span
                                  className="text-xs font-bold uppercase tracking-wider tabular-nums"
                                  style={{ color: sectionAccent }}
                                >
                                  FIG. {figNum}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider md:hidden">
                                  OPEN <ArrowUpRight className="h-3.5 w-3.5" />
                                </span>
                              </div>

                              <div className="min-w-0 md:col-span-5">
                                <h3 className="kg-serif truncate text-lg font-bold">
                                  {proj.title}
                                </h3>
                                <p
                                  className="mt-0.5 line-clamp-1 text-xs"
                                  style={{ color: mutedInk }}
                                >
                                  {proj.summary}
                                </p>
                              </div>

                              <div className="min-w-0 md:col-span-3">
                                <span
                                  className="inline-block border px-2.5 py-0.5 text-[11px] font-semibold"
                                  style={{
                                    borderColor: hairline,
                                    backgroundColor: paper,
                                  }}
                                >
                                  {proj.exerciseNumber || proj.category}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 md:col-span-2">
                                {hasSafeDocx && (
                                  <span
                                    className="inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase"
                                    style={{
                                      borderColor: sectionAccent,
                                      backgroundColor: sectionAccent,
                                      color: onVermilion,
                                    }}
                                  >
                                    DOCX
                                  </span>
                                )}
                                {hasSafeVideo && (
                                  <span
                                    className="inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase"
                                    style={{ borderColor: hairlineStrong }}
                                  >
                                    Video
                                  </span>
                                )}
                                {mediaCount > 0 && (
                                  <span className="text-[11px] font-medium tabular-nums opacity-70">
                                    {mediaCount} IMG
                                  </span>
                                )}
                              </div>

                              <div className="hidden justify-end md:col-span-1 md:flex">
                                <span
                                  className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                  style={{ color: sectionAccent }}
                                >
                                  ↗
                                </span>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {renderTagsStrip()}
                </div>
              </section>
            );
          }

          // ======================== 4. SKILLS SECTION ========================
          if (section.type === 'skills') {
            const visibleCategories = getVisibleSkillCategories(section);
            return (
              <React.Fragment key={`${section.type}-${idx}`}>
                {dossierBar}
                <section
                  id={isFirstOccurrence ? 'skills' : undefined}
                  data-section-type="skills"
                  data-section-motif={section.motif ?? 'none'}
                  data-section-custom-background={section.backgroundColor ? 'true' : 'false'}
                  data-section-custom-surface={section.surfaceColor ? 'true' : 'false'}
                  data-section-custom-heading-color={section.headingColor ? 'true' : 'false'}
                  data-section-custom-text-color={section.textColor ? 'true' : 'false'}
                  onClick={handleSectionClick}
                  style={{
                    ...sectionStyle,
                    borderColor: hairline,
                    ['--tw-ring-color' as string]: isActive ? vermilion : undefined,
                  }}
                  className={`relative border-b ${sectionInteractiveClass}`}
                >
                  {section.motif && section.motif !== 'none' && (
                    <SectionMotif
                      presetId={section.motif}
                      primaryColor={sectionAccent}
                      opacity={0.18}
                      className="absolute inset-0"
                    />
                  )}
                  {renderEditableBadge()}

                  <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
                    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p
                          className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em]"
                          style={{ color: ochre }}
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>SPECIMEN CAPABILITIES</span>
                        </p>
                        <h2 className="kg-serif mt-1 text-3xl font-bold sm:text-4xl">
                          {section.title}
                        </h2>
                      </div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.2em] tabular-nums opacity-65">
                        {visibleCategories.length} CATEGORIES
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                      {visibleCategories.map(({ category: cat, index: cIdx }) => (
                        <div
                          key={`${cat.name}-${cIdx}`}
                          className="surface-block border p-6"
                          style={{
                            borderColor: hairlineStrong,
                            backgroundColor: archivalCard,
                          }}
                        >
                          <div
                            className="mb-5 flex items-center justify-between border-b pb-3"
                            style={{ borderColor: hairline }}
                          >
                            <h3 className="text-xs font-bold uppercase tracking-[0.18em]">
                              {cat.name}
                            </h3>
                            <span
                              className="text-[11px] font-bold tabular-nums"
                              style={{ color: sectionAccent }}
                            >
                              {String(cIdx + 1).padStart(2, '0')}
                            </span>
                          </div>

                          <div className="space-y-4">
                            {cat.skills.map((sk, sIdx) => {
                              const level =
                                typeof sk.level === 'number'
                                  ? Math.min(100, Math.max(0, sk.level))
                                  : undefined;
                              return (
                                <div key={`${sk.name}-${sIdx}`} className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                    <span>{sk.name}</span>
                                    {level !== undefined && (
                                      <span
                                        className="tabular-nums text-[11px]"
                                        style={{ color: mutedInk }}
                                      >
                                        {level}%
                                      </span>
                                    )}
                                  </div>
                                  <div
                                    className="h-[3px] w-full overflow-hidden"
                                    style={{
                                      backgroundColor: `color-mix(in srgb, ${ink} 12%, transparent)`,
                                    }}
                                  >
                                    <div
                                      className="h-full"
                                      style={{
                                        width: `${level ?? 85}%`,
                                        backgroundColor:
                                          sIdx % 2 === 0 ? sectionAccent : ochre,
                                      }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    {renderTagsStrip()}
                  </div>
                </section>
              </React.Fragment>
            );
          }

          // ======================== 5. EXPERIENCE SECTION ========================
          if (section.type === 'experience') {
            return (
              <React.Fragment key={`${section.type}-${idx}`}>
                {dossierBar}
                <section
                  id={isFirstOccurrence ? 'experience' : undefined}
                  data-section-type="experience"
                  data-section-motif={section.motif ?? 'none'}
                  data-section-custom-background={section.backgroundColor ? 'true' : 'false'}
                  data-section-custom-surface={section.surfaceColor ? 'true' : 'false'}
                  data-section-custom-heading-color={section.headingColor ? 'true' : 'false'}
                  data-section-custom-text-color={section.textColor ? 'true' : 'false'}
                  onClick={handleSectionClick}
                  style={{
                    ...sectionStyle,
                    borderColor: hairline,
                    ['--tw-ring-color' as string]: isActive ? vermilion : undefined,
                  }}
                  className={`relative border-b ${sectionInteractiveClass}`}
                >
                  {section.motif && section.motif !== 'none' && (
                    <SectionMotif
                      presetId={section.motif}
                      primaryColor={sectionAccent}
                      opacity={0.18}
                      className="absolute inset-0"
                    />
                  )}
                  {renderEditableBadge()}

                  <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
                    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p
                          className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em]"
                          style={{ color: ochre }}
                        >
                          <Briefcase className="h-3.5 w-3.5" />
                          <span>CHRONOLOGICAL LOG</span>
                        </p>
                        <h2 className="kg-serif mt-1 text-3xl font-bold sm:text-4xl">
                          {section.title}
                        </h2>
                      </div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.2em] tabular-nums opacity-65">
                        {section.items.length} ENTRIES
                      </span>
                    </div>

                    <div className="space-y-4">
                      {section.items.map((item, eIdx) => (
                        <div
                          key={item.id || eIdx}
                          className="surface-block grid grid-cols-1 gap-4 border p-6 md:grid-cols-12"
                          style={{
                            borderColor: hairlineStrong,
                            backgroundColor: archivalCard,
                          }}
                        >
                          <div className="md:col-span-3">
                            <span
                              className="inline-block border px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] tabular-nums"
                              style={{
                                borderColor: hairline,
                                backgroundColor: paper,
                                color: sectionAccent,
                              }}
                            >
                              {item.period}
                            </span>
                          </div>
                          <div className="min-w-0 space-y-2 md:col-span-9">
                            <h3 className="kg-serif text-xl font-bold">
                              {item.role}
                            </h3>
                            <p className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: ochre }}>
                              {item.organization}
                            </p>
                            {item.description && (
                              <p
                                className="text-sm leading-relaxed"
                                style={{ color: mutedInk }}
                              >
                                {item.description}
                              </p>
                            )}
                            {(item.achievements?.length ?? 0) > 0 && (
                              <ul className="space-y-1.5 pt-1 text-xs leading-relaxed">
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
                        </div>
                      ))}
                    </div>

                    {renderTagsStrip()}
                  </div>
                </section>
              </React.Fragment>
            );
          }

          // ======================== 6. EDUCATION SECTION ========================
          if (section.type === 'education') {
            return (
              <React.Fragment key={`${section.type}-${idx}`}>
                {dossierBar}
                <section
                  id={isFirstOccurrence ? 'education' : undefined}
                  data-section-type="education"
                  data-section-motif={section.motif ?? 'none'}
                  data-section-custom-background={section.backgroundColor ? 'true' : 'false'}
                  data-section-custom-surface={section.surfaceColor ? 'true' : 'false'}
                  data-section-custom-heading-color={section.headingColor ? 'true' : 'false'}
                  data-section-custom-text-color={section.textColor ? 'true' : 'false'}
                  onClick={handleSectionClick}
                  style={{
                    ...sectionStyle,
                    borderColor: hairline,
                    ['--tw-ring-color' as string]: isActive ? vermilion : undefined,
                  }}
                  className={`relative border-b ${sectionInteractiveClass}`}
                >
                  {section.motif && section.motif !== 'none' && (
                    <SectionMotif
                      presetId={section.motif}
                      primaryColor={sectionAccent}
                      opacity={0.18}
                      className="absolute inset-0"
                    />
                  )}
                  {renderEditableBadge()}

                  <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
                    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p
                          className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em]"
                          style={{ color: ochre }}
                        >
                          <GraduationCap className="h-3.5 w-3.5" />
                          <span>ACADEMIC CREDENTIALS</span>
                        </p>
                        <h2 className="kg-serif mt-1 text-3xl font-bold sm:text-4xl">
                          {section.title}
                        </h2>
                      </div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.2em] tabular-nums opacity-65">
                        {section.items.length} RECORDS
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      {section.items.map((item, edIdx) => (
                        <div
                          key={`${item.school}-${edIdx}`}
                          className="surface-block flex flex-col justify-between border p-6"
                          style={{
                            borderColor: hairlineStrong,
                            backgroundColor: archivalCard,
                          }}
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className="text-[11px] font-bold uppercase tracking-[0.16em] tabular-nums"
                                style={{ color: sectionAccent }}
                              >
                                {item.period}
                              </span>
                              {item.gpaOrHonors && (
                                <span
                                  className="border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                  style={{
                                    borderColor: hairline,
                                    backgroundColor: paper,
                                  }}
                                >
                                  {item.gpaOrHonors}
                                </span>
                              )}
                            </div>
                            <h3 className="kg-serif mt-3 text-xl font-bold">
                              {item.degree}
                            </h3>
                            <p className="mt-1 text-sm font-medium opacity-80">
                              {item.school}
                            </p>
                          </div>
                          {item.details && (
                            <p
                              className="mt-4 border-t pt-3 text-xs leading-relaxed"
                              style={{ borderColor: hairline, color: mutedInk }}
                            >
                              {item.details}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    {renderTagsStrip()}
                  </div>
                </section>
              </React.Fragment>
            );
          }

          // ======================== 7. CONTACT COLOPHON SECTION ========================
          if (section.type === 'contact') {
            const contactBg = section.backgroundColor || colophonBg;
            const contactFg = section.textColor || colophonText;
            const contactHeading = section.headingColor || contactFg;
            const conclusion = section.conclusion;
            const courseInfo = section.courseInfo;

            return (
              <section
                key={`${section.type}-${idx}`}
                id={isFirstOccurrence ? 'contact' : undefined}
                data-section-type="contact"
                data-section-motif={section.motif ?? 'none'}
                data-section-custom-background={section.backgroundColor ? 'true' : 'false'}
                data-section-custom-surface={section.surfaceColor ? 'true' : 'false'}
                data-section-custom-heading-color={section.headingColor ? 'true' : 'false'}
                data-section-custom-text-color={section.textColor ? 'true' : 'false'}
                onClick={handleSectionClick}
                style={{
                  ...sectionStyle,
                  backgroundColor: contactBg,
                  color: contactFg,
                  ['--tw-ring-color' as string]: isActive ? vermilion : undefined,
                }}
                className={`relative ${sectionInteractiveClass}`}
              >
                {section.motif && section.motif !== 'none' && (
                  <SectionMotif
                    presetId={section.motif}
                    primaryColor={sectionAccent}
                    opacity={0.14}
                    className="absolute inset-0"
                  />
                )}
                {renderEditableBadge()}

                <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
                  {/* Conclusion Block anchored with #conclusion for PublicPortfolioClient TOC */}
                  <div
                    id="conclusion"
                    className="mb-14 border-b pb-12"
                    style={{ borderColor: colophonHairline }}
                  >
                    {conclusion ? (
                      <div className="space-y-8">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                          <div>
                            <p
                              className="text-[11px] font-bold uppercase tracking-[0.22em]"
                              style={{ color: ochre }}
                            >
                              {conclusion.eyebrow || '04 · CONCLUSION & REFLECTION'}
                            </p>
                            <h3
                              className="kg-serif mt-2 text-2xl font-bold sm:text-4xl"
                              style={{ color: contactHeading }}
                            >
                              {conclusion.title}
                            </h3>
                          </div>
                          <Sparkles className="h-6 w-6" style={{ color: ochre }} />
                        </div>

                        {(conclusion.cards?.length ?? 0) > 0 && (
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            {conclusion.cards.map((card) => (
                              <div
                                key={card.id}
                                className="border p-5"
                                style={{
                                  borderColor: colophonHairline,
                                  backgroundColor:
                                    section.surfaceColor ||
                                    'rgba(255, 255, 255, 0.04)',
                                }}
                              >
                                <span
                                  className="text-xs font-bold tabular-nums"
                                  style={{ color: sectionAccent }}
                                >
                                  {card.number}
                                </span>
                                <h4
                                  className="kg-serif mt-2 text-lg font-bold"
                                  style={{ color: contactHeading }}
                                >
                                  {card.title}
                                </h4>
                                {card.body && (
                                  <p className="mt-2 text-xs leading-relaxed opacity-85">
                                    {card.body}
                                  </p>
                                )}
                                {card.bullets.length > 0 && (
                                  <ul className="mt-2.5 space-y-1.5 text-xs opacity-85">
                                    {card.bullets.map((b, bIdx) => (
                                      <li key={bIdx} className="flex items-start gap-2">
                                        <CheckCircle2
                                          className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                          style={{ color: ochre }}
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

                        {conclusion.projectLinks.length > 0 && (
                          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            {conclusion.projectLinks.length > 0 && (
                              <div
                                className="border p-5"
                                style={{
                                  borderColor: colophonHairline,
                                  backgroundColor:
                                    section.surfaceColor ||
                                    'rgba(255, 255, 255, 0.04)',
                                }}
                              >
                                <h4
                                  className="kg-serif text-base font-bold"
                                  style={{ color: contactHeading }}
                                >
                                  {conclusion.projectLinksTitle ||
                                    'Tổng hợp đường dẫn bài tập'}
                                </h4>
                                <ol className="mt-3 space-y-2 text-xs">
                                  {conclusion.projectLinks.map((item, lIdx) => {
                                    const safeLink = sanitizeHref(item.href);
                                    return (
                                      <li
                                        key={item.id || lIdx}
                                        className="flex items-start gap-2 leading-relaxed"
                                      >
                                        <span
                                          className="font-bold tabular-nums"
                                          style={{ color: sectionAccent }}
                                        >
                                          {String(lIdx + 1).padStart(2, '0')}.
                                        </span>
                                        {safeLink ? (
                                          <a
                                            href={safeLink}
                                            target={
                                              safeLink.startsWith('#')
                                                ? undefined
                                                : '_blank'
                                            }
                                            rel={
                                              safeLink.startsWith('#')
                                                ? undefined
                                                : 'noopener noreferrer'
                                            }
                                            onClick={(e) => e.stopPropagation()}
                                            className="underline decoration-current/30 underline-offset-4 hover:opacity-80"
                                          >
                                            {item.title}
                                            {item.text ? `: ${item.text}` : ''}
                                          </a>
                                        ) : (
                                          <span>
                                            {item.title}
                                            {item.text ? `: ${item.text}` : ''}
                                          </span>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ol>
                              </div>
                            )}

                          </div>
                        )}

                        {conclusion.closingNote && (
                          <p
                            className="border-l-2 pl-4 text-xs italic leading-relaxed opacity-85"
                            style={{ borderColor: sectionAccent }}
                          >
                            {conclusion.closingNote}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                          <p
                            className="text-[11px] font-bold uppercase tracking-[0.22em]"
                            style={{ color: ochre }}
                          >
                            04 · CONCLUSION &amp; COLOPHON
                          </p>
                          <p className="mt-2 max-w-2xl text-sm leading-relaxed opacity-85">
                            {section.thankYouMessage ||
                              'Cảm ơn bạn đã dành thời gian tham quan hồ sơ triển lãm.'}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] tabular-nums opacity-60">
                          FIN · VOL. 2026
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Inverted Colophon CTA */}
                  <div className="grid items-end gap-10 lg:grid-cols-12">
                    <div className="min-w-0 space-y-5 lg:col-span-8">
                      <p
                        className="text-[11px] font-bold uppercase tracking-[0.22em]"
                        style={{ color: ochre }}
                      >
                        EXHIBITION COLOPHON · CONTACT
                      </p>
                      <h2
                        className="kg-serif text-[clamp(2.25rem,6vw,4.5rem)] font-semibold italic leading-[1.02] tracking-tight"
                        style={{ color: contactHeading }}
                      >
                        {section.title || section.thankYouTitle || 'Kết nối & Hợp tác'}
                      </h2>
                      {section.subtitle && (
                        <p className="max-w-xl text-sm leading-relaxed opacity-85 sm:text-base">
                          {section.subtitle}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        {ownerEmailHref && (
                          <a
                            href={ownerEmailHref}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] transition-transform hover:-translate-y-0.5"
                            style={{
                              backgroundColor: sectionAccent,
                              color: onVermilion,
                            }}
                          >
                            <Mail className="h-4 w-4" />
                            <span>{ownerEmail}</span>
                          </a>
                        )}

                        {socials.map((soc, sIdx) => {
                          const safeUrl = sanitizeHref(soc.url);
                          if (!safeUrl) return null;
                          return (
                            <a
                              key={`${soc.platform}-${sIdx}`}
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-80"
                              style={{
                                borderColor: colophonHairline,
                                color: contactFg,
                              }}
                            >
                              <span>{soc.platform}</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          );
                        })}
                      </div>
                    </div>

                    {/* Colophon Archive Metadata */}
                    <div
                      className="space-y-3 border p-5 text-xs lg:col-span-4"
                      style={{ borderColor: colophonHairline }}
                    >
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.22em]"
                        style={{ color: ochre }}
                      >
                        CATALOG METADATA
                      </p>
                      <div className="space-y-1.5 opacity-90">
                        <p className="font-bold">
                          {courseInfo?.studentName || brandName}
                        </p>
                        <p className="opacity-75">{ownerRole}</p>
                        {courseInfo?.courseCode && (
                          <p className="pt-1 font-mono text-[11px] opacity-80">
                            {courseInfo.courseCode}
                            {courseInfo.courseName ? ` — ${courseInfo.courseName}` : ''}
                          </p>
                        )}
                        {courseInfo?.institution && (
                          <p className="opacity-70">{courseInfo.institution}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {renderTagsStrip()}
                </div>
              </section>
            );
          }

          return null;
        })}
      </main>

      {/* Project Dossier Modal */}
      {selectedProject && (
        <AssignmentDetailModal
          project={selectedProject}
          theme={theme}
          allProjects={allProjects}
          currentIndex={resolvedProjectIndex}
          navigationLoop={projSec?.navigationLoop ?? true}
          onNavigateProject={(_proj, nextIdx) => setSelectedProjectIndex(nextIdx)}
          onClose={() => setSelectedProjectIndex(null)}
        />
      )}
    </div>
  );
};
