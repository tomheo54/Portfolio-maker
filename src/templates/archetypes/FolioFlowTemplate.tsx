'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  ExternalLink,
  FileText,
  GraduationCap,
  List,
  Mail,
  MapPin,
  Pause,
  Phone,
  Play,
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
import { isDarkColor } from '@/components/visual-primitives';
import {
  BackgroundIllustrationLayer,
  SectionMotif,
} from '@/components/visual-primitives/BackgroundIllustrationLayer';
import { VisualEffectsLayer } from '@/components/visual-primitives/VisualEffectsLayer';
import { AssignmentDetailModal } from '@/templates/blocks/AssignmentDetailModal';
import { getVisibleSkillCategories } from '@/templates/blocks/skills-visibility';
import { DEFAULT_CONCLUSION_CONFIG } from '@/templates/blocks/conclusion-defaults';
import { getFontStack, getThemeTokens } from './archetypeStyles';
import type { ArchetypeTemplateProps } from './TemplateShell';

const SECTION_NAV_TITLES: Record<PortfolioSection['type'], string> = {
  hero: 'Mở đầu',
  about: 'Giới thiệu',
  skills: 'Kỹ năng',
  experience: 'Kinh nghiệm',
  education: 'Học vấn',
  projects: 'Dự án',
  contact: 'Liên hệ',
};

function sanitizeHref(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  if (value.startsWith('#')) return value;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const parsed = new URL(value);
    if (['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
      return value;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function sanitizeImageUrl(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  if (/^data:image\/[a-z0-9.+-]+(?:;|,)/i.test(value)) {
    return value;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return value;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function mixAlpha(color: string, percent: number, fallback = '#FEF1D0'): string {
  const safe = color?.trim() || fallback;
  return `color-mix(in srgb, ${safe} ${percent}%, transparent)`;
}

function getSectionNavTitle(section: PortfolioSection): string {
  if ('title' in section && section.title?.trim()) {
    return section.title.trim();
  }
  return SECTION_NAV_TITLES[section.type];
}

export function FolioFlowTemplate({
  document: doc,
  editable = false,
  activeSectionIndex = null,
  onSelectSection,
}: ArchetypeTemplateProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [modalProjects, setModalProjects] = useState<ProjectItem[]>([]);
  const [selectedProjectIndex, setSelectedProjectIndex] = useState<number>(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [visibleSectionIdx, setVisibleSectionIdx] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const { theme, sections, profileOwner } = doc;
  const tokens = getThemeTokens(theme);

  // Core alternating Royal Cobalt <-> Warm Cream polarity
  const cobalt = theme.backgroundColor || '#0042AF';
  const cream = theme.textColor || '#FEF1D0';
  const cobaltSurface =
    theme.surfaceColor && theme.surfaceColor !== cobalt
      ? theme.surfaceColor
      : isDarkColor(cobalt)
        ? `color-mix(in srgb, ${cobalt} 84%, #001B4D)`
        : '#F8FAFC';
  const creamSurface = isDarkColor(cream)
    ? `color-mix(in srgb, ${cream} 88%, #1E293B)`
    : '#FFFFFF';

  const heroSec = sections.find((s): s is HeroSection => s.type === 'hero');
  const aboutSec = sections.find((s): s is AboutSection => s.type === 'about');
  const projSec = sections.find((s): s is ProjectsSection => s.type === 'projects');

  const email = aboutSec?.contactInfo?.email?.trim();
  const safeEmailHref = email ? sanitizeHref(`mailto:${email}`) : undefined;
  const socials = aboutSec?.contactInfo?.socials ?? [];
  const avatarSrc = sanitizeImageUrl(heroSec?.avatar?.url || profileOwner?.avatarUrl);

  const displayName =
    heroSec?.fullName || profileOwner?.fullName || doc.seo?.title || 'Folio Flow';
  const displayRole =
    heroSec?.roleTitle || profileOwner?.roleTitle || 'PORTFOLIO TƯƠNG TÁC';

  const quickTags = heroSec?.quickTags?.length
    ? heroSec.quickTags
    : ['Chiến lược số', 'Phân tích nghiệp vụ', 'Đồ họa Web'];

  // Track reduced motion preference on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setMotionPaused(true);
    }
  }, []);

  // Track visible section index for live 01 / 0N HUD counter
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const sectionEls = Array.from(
      root.querySelectorAll<HTMLElement>('[data-ff-section-idx]')
    );
    if (sectionEls.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const rawIdx = entry.target.getAttribute('data-ff-section-idx');
            const parsed = rawIdx ? Number.parseInt(rawIdx, 10) : NaN;
            if (!Number.isNaN(parsed)) {
              setVisibleSectionIdx(parsed);
            }
          }
        }
      },
      { threshold: 0.25 }
    );

    sectionEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections.length]);

  // Close drawer on Escape
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const currentCounterIdx =
    editable && typeof activeSectionIndex === 'number' && activeSectionIndex >= 0
      ? activeSectionIndex
      : visibleSectionIdx;

  const headingFontStack = getFontStack(theme.headingFont || 'Cormorant Garamond');
  const bodyFontStack = getFontStack(theme.bodyFont || 'Plus Jakarta Sans');

  const topTocActive = !editable && theme.tableOfContents?.placement === 'top';

  const navItems = useMemo(() => {
    const seen = new Set<string>();
    return sections
      .map((sec, idx) => {
        const isFirst = !seen.has(sec.type);
        seen.add(sec.type);
        return {
          idx,
          type: sec.type,
          anchorId: isFirst ? sec.type : `ff-sec-${idx}`,
          label: getSectionNavTitle(sec),
        };
      });
  }, [sections]);

  const jumpToAnchor = (anchorId: string, idx: number) => {
    setDrawerOpen(false);
    if (editable && onSelectSection) {
      onSelectSection(idx);
    }
    const el = window.document.getElementById(anchorId);
    if (el) {
      const rect = el.getBoundingClientRect();
      const targetY = window.scrollY + rect.top - (topTocActive ? 88 : 72);
      window.scrollTo({
        top: Math.max(0, targetY),
        behavior: motionPaused ? 'auto' : 'smooth',
      });
    }
  };

  const openProjectModal = (projects: ProjectItem[], index: number) => {
    const item = projects[index];
    if (!item) return;
    setModalProjects(projects);
    setSelectedProjectIndex(index);
    setSelectedProject(item);
  };

  const isCreamPolarity = (type: PortfolioSection['type']) =>
    type === 'about' ||
    type === 'skills' ||
    type === 'experience' ||
    type === 'education';

  const seenSectionTypes = new Set<PortfolioSection['type']>();

  const rootClasses = [
    'theme-folio-flow relative min-h-screen w-full overflow-x-clip antialiased',
    !editable ? 'pb-20 lg:pb-24' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={rootRef}
      data-effect-tilt={theme.effects?.enableTilt ? 'enabled' : 'disabled'}
      data-effect-glow={theme.effects?.enableGlow ? 'enabled' : 'disabled'}
      data-effect-parallax={theme.effects?.enableParallax ? 'enabled' : 'disabled'}
      data-effect-float={theme.effects?.enableFloat ? 'enabled' : 'disabled'}
      data-effect-sparkles={theme.effects?.enableSparkles ? 'enabled' : 'disabled'}
      className={rootClasses}
      style={{
        backgroundColor: cobalt,
        color: cream,
        fontFamily: bodyFontStack,
        ['--font-heading' as string]: headingFontStack,
        ...tokens.cssVariables,
      }}
    >
      <style>{`
        @keyframes ffSpin { to { transform: rotate(360deg); } }
        @keyframes ffMarquee { to { transform: translateX(-50%); } }
        @keyframes ffSettle {
          from { opacity: 0; transform: translateY(18px) scale(.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .ff-serif {
          font-family: var(--font-heading, var(--font-cormorant), "Cormorant Garamond", Georgia, serif);
          font-weight: 600;
          line-height: 0.98;
          letter-spacing: -0.025em;
        }
        .ff-spin { animation: ffSpin 26s linear infinite; }
        .ff-marquee { animation: ffMarquee 34s linear infinite; }
        .ff-hero-art { animation: ffSettle 720ms cubic-bezier(.16, 1, .3, 1) both; }
        .ff-hero-container { container-type: inline-size; }
        .ff-split-layout { grid-template-columns: minmax(0, 1fr); }
        .ff-split-copy { align-items: flex-start; order: 1; text-align: left; }
        .ff-split-art { order: 2; }
        .ff-split-copy .ff-hero-title { font-size: clamp(2.6rem, 8cqw, 6.2rem); }
        .ff-split-copy .ff-hero-badge,
        .ff-split-copy .ff-hero-actions { justify-content: flex-start; }
        @container (min-width: 48rem) {
          .ff-split-layout { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .ff-split-copy.ff-image-left { order: 2; }
          .ff-split-art.ff-image-left { order: 1; }
        }
        .ff-paused .ff-spin,
        .ff-paused .ff-marquee {
          animation-play-state: paused !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .ff-spin, .ff-marquee, .ff-hero-art { animation: none !important; }
        }
      `}</style>

      <div className={motionPaused ? 'ff-paused' : undefined}>
        {/* Contained Background & Visual Effects Layers (never fixed inset-0) */}
        <BackgroundIllustrationLayer
          config={theme.backgroundIllustration}
          primaryColor={cream}
        />
        <VisualEffectsLayer
          effects={theme.effects}
          primaryColor={theme.primaryColor}
          secondaryColor={theme.secondaryColor}
        />

        {/* Architectural 12.5vw Grid Overlay (contained inside root) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-30"
          style={{
            backgroundImage: `linear-gradient(to right, ${mixAlpha(cream, 20)} 1px, transparent 1px), linear-gradient(to bottom, ${mixAlpha(cream, 20)} 1px, transparent 1px)`,
            backgroundSize: '12.5vw 12.5vw',
          }}
        />

        {/* Subtle Noise Grain Overlay (contained inside root) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-[0.04]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          }}
        />

        {/* Interactive Corner HUD Header */}
        <header
          className={`${
            topTocActive ? 'relative lg:pt-14' : 'sticky top-0'
          } z-30 border-b backdrop-blur-md transition-colors`}
          style={{
            backgroundColor: `color-mix(in srgb, ${cobalt} 86%, transparent)`,
            borderColor: mixAlpha(cream, 22),
            color: cream,
          }}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <span className="ff-serif min-w-0 flex-1 truncate text-xl italic sm:text-2xl">
                {displayName}
              </span>
              <span
                aria-label="Vị trí chương hiện tại"
                className="shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-[0.18em] tabular-nums"
                style={{
                  borderColor: mixAlpha(cream, 32),
                  backgroundColor: mixAlpha(cream, 10),
                }}
              >
                {String(Math.min(currentCounterIdx + 1, Math.max(sections.length, 1))).padStart(2, '0')} /{' '}
                {String(Math.max(sections.length, 1)).padStart(2, '0')}
              </span>
            </div>

            <nav
              aria-label="Điều hướng FolioFlow"
              className={`${editable ? 'hidden 2xl:flex' : 'hidden xl:flex'} items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.16em]`}
            >
              {navItems.slice(0, 5).map((item) => (
                <a
                  key={`ff-nav-${item.idx}`}
                  href={`#${item.anchorId}`}
                  onClick={(e) => {
                    e.preventDefault();
                    jumpToAnchor(item.anchorId, item.idx);
                  }}
                  aria-current={currentCounterIdx === item.idx ? 'location' : undefined}
                  className={`cursor-pointer whitespace-nowrap transition-opacity hover:opacity-100 ${
                    currentCounterIdx === item.idx ? 'opacity-100' : 'opacity-70'
                  }`}
                >
                  {String(item.idx + 1).padStart(2, '0')}. {item.label}
                </a>
              ))}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMotionPaused((p) => !p)}
                aria-pressed={!motionPaused}
                aria-label={motionPaused ? 'Bật nhịp điệu chuyển động' : 'Tạm dừng nhịp điệu chuyển động'}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors hover:bg-white/10"
                style={{ borderColor: mixAlpha(cream, 34), color: cream }}
              >
                {motionPaused ? (
                  <Play className="h-3 w-3 shrink-0" />
                ) : (
                  <Pause className="h-3 w-3 shrink-0" />
                )}
                <span className="hidden xl:inline">Nhịp điệu</span>
              </button>

              <button
                type="button"
                onClick={() => setDrawerOpen((o) => !o)}
                aria-expanded={drawerOpen}
                aria-label="Mở mục lục Portfolio"
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] transition-colors"
                style={{
                  borderColor: cream,
                  backgroundColor: drawerOpen ? cream : 'transparent',
                  color: drawerOpen ? cobalt : cream,
                }}
              >
                {drawerOpen ? <X className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
                <span>Mục lục</span>
              </button>

              {safeEmailHref && !editable && (
                <a
                  href={safeEmailHref}
                  className="hidden min-h-[44px] cursor-pointer items-center rounded-full border px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] transition-colors hover:opacity-90 lg:inline-flex"
                  style={{ backgroundColor: cream, color: cobalt, borderColor: cream }}
                >
                  Liên hệ
                </a>
              )}
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="Tiến độ chương mục"
            aria-valuemin={1}
            aria-valuemax={Math.max(sections.length, 1)}
            aria-valuenow={Math.min(currentCounterIdx + 1, Math.max(sections.length, 1))}
            className="h-1"
            style={{ backgroundColor: mixAlpha(cream, 12) }}
          >
            <span
              className="block h-full transition-[width] duration-300"
              style={{
                width: `${(Math.min(currentCounterIdx + 1, Math.max(sections.length, 1)) / Math.max(sections.length, 1)) * 100}%`,
                backgroundColor: cream,
              }}
            />
          </div>

          {/* Interactive Mục lục Drawer (Desktop & 375px Mobile) */}
          {drawerOpen && (
            <div
              role="dialog"
              aria-label="Mục lục Portfolio"
              className="border-t px-4 py-5 shadow-2xl sm:px-6"
              style={{
                backgroundColor: cobaltSurface,
                borderColor: mixAlpha(cream, 24),
                color: cream,
              }}
            >
              <div className="mx-auto max-w-6xl">
                <div className="mb-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.22em] opacity-75">
                  <span>MỤC LỤC CHƯƠNG MỤC ({sections.length})</span>
                  <span>{displayName}</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {navItems.map((item) => (
                    <a
                      key={`drawer-${item.idx}`}
                      href={`#${item.anchorId}`}
                      onClick={(e) => {
                        e.preventDefault();
                        jumpToAnchor(item.anchorId, item.idx);
                      }}
                      aria-current={currentCounterIdx === item.idx ? 'location' : undefined}
                      className={`flex min-h-[44px] items-center justify-between rounded-2xl border px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-white/10 ${
                        currentCounterIdx === item.idx ? 'bg-white/10' : ''
                      }`}
                      style={{ borderColor: mixAlpha(cream, 22) }}
                    >
                      <span className="truncate">
                        <span className="mr-2 font-mono text-[11px] opacity-70 tabular-nums">
                          {String(item.idx + 1).padStart(2, '0')}.
                        </span>
                        {item.label}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-75" />
                    </a>
                  ))}
                  {sections.some((s) => s.type === 'contact') && (
                    <a
                      href="#conclusion"
                      onClick={(e) => {
                        e.preventDefault();
                        const contactIdx = sections.findIndex((s) => s.type === 'contact');
                        jumpToAnchor('conclusion', contactIdx >= 0 ? contactIdx : 0);
                      }}
                      className="flex min-h-[44px] items-center justify-between rounded-2xl border px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-white/10"
                      style={{ borderColor: mixAlpha(cream, 28) }}
                    >
                      <span>
                        <span className="mr-2 font-mono text-[11px] opacity-70">★</span>
                        Lời kết &amp; Tổng hợp
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-75" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </header>

        {/* Dynamic User-Ordered Sections */}
        <main className="relative z-20">
          {sections.map((section, idx) => {
            const isFirstOfType = !seenSectionTypes.has(section.type);
            seenSectionTypes.add(section.type);

            const creamMode = isCreamPolarity(section.type);
            const defaultBg = creamMode ? cream : cobalt;
            const defaultText = creamMode ? cobalt : cream;
            const customBg = section.backgroundColor;

            // Ensure readable fallback text if user customized backgroundColor without textColor
            const resolvedText =
              section.textColor ||
              (customBg
                ? isDarkColor(customBg)
                  ? isDarkColor(cream)
                    ? '#FEF1D0'
                    : cream
                  : isDarkColor(cobalt)
                    ? cobalt
                    : '#111827'
                : defaultText);

            const resolvedBg = customBg || defaultBg;
            const resolvedBorder = mixAlpha(resolvedText, 22);
            const resolvedSurface =
              section.surfaceColor ||
              (creamMode ? creamSurface : cobaltSurface);

            const secBodyFont = getFontStack(
              section.bodyFont ?? theme.bodyFont ?? 'Plus Jakarta Sans'
            );
            const secHeadingFont = getFontStack(
              section.headingFont ?? theme.headingFont ?? 'Cormorant Garamond'
            );

            const isSelected = editable && activeSectionIndex === idx;

            const sectionStyle: React.CSSProperties = {
              backgroundColor: resolvedBg,
              color: resolvedText,
              borderColor: resolvedBorder,
              fontFamily: secBodyFont,
              ['--font-heading' as string]: secHeadingFont,
              ['--primary' as string]: section.accentColor ?? theme.primaryColor,
              ['--section-heading-color' as string]: section.headingColor,
              ['--section-text-color' as string]: section.textColor,
              ['--section-surface-color' as string]: section.surfaceColor,
            };

            const wrapperClass = [
              'relative overflow-hidden border-b transition-all duration-200',
              section.type === 'hero' &&
              ['split-left', 'split-right', 'split-modern'].includes(section.variant ?? '')
                ? 'ff-hero-container'
                : '',
              editable ? 'cursor-pointer hover:ring-2 hover:ring-inset hover:ring-amber-400/50' : '',
              isSelected
                ? creamMode
                  ? 'ring-2 ring-inset ring-[#0042AF]'
                  : 'ring-2 ring-inset ring-[#FEF1D0]'
                : '',
            ]
              .filter(Boolean)
              .join(' ');

            const crosshairColor = mixAlpha(resolvedText, 45);

            const renderCrosshairs = () => (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 hidden sm:block"
              >
                {[12.5, 25, 37.5, 50, 62.5, 75, 87.5].map((pct) => (
                  <span
                    key={pct}
                    className="absolute top-0 -translate-x-1/2 -translate-y-1/2 select-none font-mono text-xs leading-none"
                    style={{ left: `${pct}vw`, color: crosshairColor }}
                  >
                    +
                  </span>
                ))}
              </div>
            );

            const renderSectionTags = () =>
              section.tags && section.tags.length > 0 ? (
                <div className="relative z-10 mx-auto flex max-w-6xl flex-wrap gap-2 px-4 pb-8 sm:px-6">
                  {section.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border px-3 py-1 text-[11px] font-semibold"
                      style={{
                        borderColor: mixAlpha(resolvedText, 30),
                        backgroundColor: mixAlpha(resolvedText, 8),
                      }}
                    >
                      #{tag.replace(/^#+/, '')}
                    </span>
                  ))}
                </div>
              ) : null;

            const renderSectionInner = () => {
              switch (section.type) {
                case 'hero': {
                  const heroAvatar =
                    section.showAvatar === false
                      ? undefined
                      : sanitizeImageUrl(
                          section.avatar?.url || profileOwner?.avatarUrl
                        );
                  const isSplitHero =
                    Boolean(heroAvatar) &&
                    ['split-left', 'split-right', 'split-modern'].includes(
                      section.variant ?? ''
                    );
                  const splitImageOnLeft =
                    section.variant === 'split-left' ||
                    (section.variant === 'split-modern' &&
                      Boolean(
                        section.layoutInverted ??
                          section.mediaPosition === 'left'
                      ));
                  return (
                    <div
                      className={`relative z-10 mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 ${
                        isSplitHero
                          ? 'ff-split-layout grid min-h-[82vh] items-center gap-10'
                          : 'flex min-h-[82vh] flex-col items-center justify-center text-center'
                      }`}
                    >
                      <div
                        className={`w-full min-w-0 ${
                          isSplitHero
                            ? `ff-split-copy flex flex-col ${
                                splitImageOnLeft ? 'ff-image-left' : ''
                              }`
                            : 'flex flex-col items-center text-center'
                        }`}
                      >
                      <div
                        className={`mb-6 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] sm:text-[11px] sm:tracking-[0.22em] ${
                          isSplitHero ? 'ff-hero-badge' : ''
                        }`}
                        style={{ borderColor: resolvedBorder }}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span className="min-w-0 break-words leading-snug">
                          {section.roleTitle || displayRole}
                        </span>
                      </div>

                      <h1
                        className={`ff-serif max-w-full [overflow-wrap:anywhere] text-[clamp(2.6rem,11vw,7.2rem)] italic ${
                          isSplitHero
                            ? 'ff-hero-title'
                            : 'max-w-5xl'
                        }`}
                      >
                        {section.headline}
                      </h1>
                      {section.fullName && (
                        <p className="ff-serif mt-3 max-w-full break-words text-xl italic opacity-90 sm:text-2xl">
                          {section.fullName}
                        </p>
                      )}

                      {section.shortBio && (
                        <p className="mt-6 max-w-xl whitespace-pre-line text-sm leading-relaxed opacity-90 sm:text-base">
                          {section.shortBio}
                        </p>
                      )}

                      {section.ctaButtons && section.ctaButtons.length > 0 && (
                        <div
                          className={`mt-7 flex flex-wrap justify-center gap-3 ${
                            isSplitHero ? 'ff-hero-actions' : ''
                          }`}
                        >
                          {section.ctaButtons.map((cta, ctaIdx) => {
                            const safeUrl = sanitizeHref(cta.href);
                            if (!safeUrl) return null;
                            const isPrimary = ctaIdx === 0 || cta.style === 'primary';
                            return (
                              <a
                                key={`${cta.label}-${ctaIdx}`}
                                href={safeUrl}
                                onClick={(e) => {
                                  if (safeUrl.startsWith('#')) {
                                    e.preventDefault();
                                    const targetId = safeUrl.slice(1);
                                    window.document
                                      .getElementById(targetId)
                                      ?.scrollIntoView({ behavior: motionPaused ? 'auto' : 'smooth' });
                                  }
                                }}
                                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] transition-transform hover:-translate-y-0.5"
                                style={
                                  isPrimary
                                    ? {
                                        backgroundColor: resolvedText,
                                        color: resolvedBg,
                                        borderColor: resolvedText,
                                      }
                                    : { borderColor: resolvedText }
                                }
                              >
                                {cta.label}
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </a>
                            );
                          })}
                        </div>
                      )}
                      </div>

                      {heroAvatar ? (
                        isSplitHero ? (
                          <figure
                            className={`ff-hero-art ff-split-art relative mx-auto aspect-[4/5] w-full max-w-[26rem] overflow-hidden rounded-[2rem] border shadow-xl ${
                              splitImageOnLeft ? 'ff-image-left' : ''
                            }`}
                            style={{
                              borderColor: resolvedBorder,
                              backgroundColor: resolvedSurface,
                            }}
                          >
                            <img
                              src={heroAvatar}
                              alt={section.fullName || displayName}
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-3 z-10 rounded-[1.4rem] border"
                              style={{ borderColor: mixAlpha('#FFFFFF', 72) }}
                            />
                            <figcaption
                              className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1 border-t px-5 py-4 backdrop-blur-md"
                              style={{
                                borderColor: mixAlpha(resolvedText, 24),
                                backgroundColor: mixAlpha(resolvedBg, 88),
                                color: resolvedText,
                              }}
                            >
                              <span className="text-[9px] font-bold uppercase tracking-[0.2em] opacity-75">
                                FOLIO / 01
                              </span>
                              <span className="ff-serif break-words text-xl italic">
                                {section.fullName || displayName}
                              </span>
                            </figcaption>
                          </figure>
                        ) : (
                          <div
                            className="ff-hero-art relative mt-10 flex h-[240px] w-[min(420px,86vw)] items-center justify-center rounded-[160px] border"
                            style={{
                              borderColor: resolvedBorder,
                              background: `radial-gradient(circle, ${mixAlpha(resolvedText, 14)}, transparent 70%)`,
                            }}
                          >
                            <div
                              aria-hidden="true"
                              className="ff-spin pointer-events-none absolute -inset-3 rounded-[180px] border border-dashed sm:-inset-4"
                              style={{ borderColor: resolvedBorder }}
                            />
                            <div
                              className="relative z-10 h-36 w-36 overflow-hidden rounded-full border-2 shadow-2xl sm:h-40 sm:w-40"
                              style={{ borderColor: resolvedText }}
                            >
                              <img
                                src={heroAvatar}
                                alt={section.fullName || displayName}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          </div>
                        )
                      ) : (
                        <div
                          className="relative mt-10 rounded-full border px-6 py-4"
                          style={{
                            borderColor: resolvedBorder,
                            backgroundColor: mixAlpha(resolvedBg, 85),
                          }}
                        >
                          <span className="ff-serif break-words text-xl sm:text-2xl">
                            {section.fullName || displayName}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                }

                case 'about': {
                  const learningGoals =
                    section.learningGoals || profileOwner?.learningGoals;
                  const portfolioObjective =
                    section.portfolioObjective || profileOwner?.portfolioObjective;
                  const monolithBg = isDarkColor(cobalt) ? cobalt : '#0042AF';
                  const monolithText = isDarkColor(monolithBg) ? cream : '#FEF1D0';

                  return (
                    <div className="relative z-10 mx-auto grid max-w-6xl items-start gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12">
                      <div className="space-y-6 lg:col-span-7">
                        <p className="text-[11px] font-bold uppercase tracking-[0.22em] opacity-75">
                          CHƯƠNG {String(idx + 1).padStart(2, '0')} — HỒ SƠ CÁ NHÂN
                        </p>
                        <h2 className="ff-serif text-4xl sm:text-6xl">
                          {section.title}
                        </h2>
                        <p className="whitespace-pre-line text-sm leading-7 opacity-90 sm:text-base">
                          {section.biography}
                        </p>

                        {(learningGoals || portfolioObjective) && (
                          <div className="grid gap-4 pt-2 sm:grid-cols-2">
                            {learningGoals && (
                              <div
                                data-about-frame="true"
                                className="rounded-3xl border p-5"
                                style={{
                                  backgroundColor: resolvedSurface,
                                  borderColor: resolvedBorder,
                                }}
                              >
                                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em]">
                                  <Target className="h-3.5 w-3.5 shrink-0" />
                                  <span>
                                    {section.cardTitles?.learningGoals || 'Mục tiêu học tập'}
                                  </span>
                                </div>
                                <p className="text-sm leading-relaxed opacity-90">
                                  {learningGoals}
                                </p>
                              </div>
                            )}
                            {portfolioObjective && (
                              <div
                                data-about-frame="true"
                                className="rounded-3xl border p-5"
                                style={{
                                  backgroundColor: resolvedSurface,
                                  borderColor: resolvedBorder,
                                }}
                              >
                                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em]">
                                  <Compass className="h-3.5 w-3.5 shrink-0" />
                                  <span>
                                    {section.cardTitles?.portfolioObjective ||
                                      'Mục tiêu Portfolio'}
                                  </span>
                                </div>
                                <p className="text-sm leading-relaxed opacity-90">
                                  {portfolioObjective}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {(section.contactInfo?.location ||
                          section.contactInfo?.phone ||
                          section.contactInfo?.website ||
                          section.educationSchool) && (
                          <div className="flex flex-wrap gap-2.5 pt-2 text-xs font-medium">
                            {section.educationSchool && (
                              <span
                                className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5"
                                style={{ borderColor: resolvedBorder }}
                              >
                                <GraduationCap className="h-3.5 w-3.5" />
                                {section.educationSchool}
                                {section.educationDegree
                                  ? ` · ${section.educationDegree}`
                                  : ''}
                              </span>
                            )}
                            {section.contactInfo?.location && (
                              <span
                                className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5"
                                style={{ borderColor: resolvedBorder }}
                              >
                                <MapPin className="h-3.5 w-3.5" />
                                {section.contactInfo.location}
                              </span>
                            )}
                            {section.contactInfo?.phone && (
                              <span
                                className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5"
                                style={{ borderColor: resolvedBorder }}
                              >
                                <Phone className="h-3.5 w-3.5" />
                                {section.contactInfo.phone}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Royal Cobalt Monolith Highlight Card */}
                      <div className="flex justify-center lg:col-span-5 lg:justify-end">
                        <div
                          data-about-frame="true"
                          className="relative flex min-h-[360px] w-full max-w-[360px] flex-col justify-between rounded-[32px] p-7 shadow-2xl sm:p-8"
                          style={{
                            backgroundColor: section.surfaceColor || monolithBg,
                            color: section.surfaceColor ? resolvedText : monolithText,
                          }}
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.18em]">
                            <span>ĐIỂM NHẤN</span>
                            <span className="tabular-nums">
                              01 / {String(Math.max(section.highlights.length, 1)).padStart(2, '0')}
                            </span>
                          </div>

                          <ul className="my-6 space-y-3">
                            {section.highlights.length > 0 ? (
                              section.highlights.map((hl, i) => (
                                <li
                                  key={i}
                                  className="rounded-2xl border p-3.5 text-xs font-semibold"
                                  style={{
                                    borderColor: mixAlpha(
                                      section.surfaceColor ? resolvedText : monolithText,
                                      22
                                    ),
                                  }}
                                >
                                  <span className="block text-sm font-bold">{hl.value}</span>
                                  {hl.label && (
                                    <span className="mt-0.5 block opacity-80">{hl.label}</span>
                                  )}
                                </li>
                              ))
                            ) : (
                              <li
                                className="rounded-2xl border p-4 text-xs opacity-85"
                                style={{
                                  borderColor: mixAlpha(
                                    section.surfaceColor ? resolvedText : monolithText,
                                    22
                                  ),
                                }}
                              >
                                {heroSec?.shortBio || displayRole}
                              </li>
                            )}
                          </ul>

                          <div className="ff-serif text-right text-2xl italic">
                            {displayName}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                case 'projects': {
                  return (
                    <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                      <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] opacity-75">
                            CHƯƠNG {String(idx + 1).padStart(2, '0')} — BÀI TẬP &amp; DỰ ÁN
                          </p>
                          <h2 className="ff-serif mt-2 text-4xl sm:text-6xl">
                            {section.title}
                          </h2>
                          {section.subtitle && (
                            <p className="mt-2 max-w-2xl text-sm opacity-80">
                              {section.subtitle}
                            </p>
                          )}
                        </div>
                        <span className="text-xs font-semibold uppercase tracking-[0.2em] opacity-80 tabular-nums">
                          {section.projects.length} TÁC PHẨM
                        </span>
                      </div>

                      {/* Alternating Desktop Project Split Rows */}
                      <div className="space-y-8">
                        {section.projects.map((proj, pIdx) => {
                          const coverUrl = sanitizeImageUrl(proj.media?.[0]?.url);
                          const isReversed = pIdx % 2 === 1;
                          return (
                            <article
                              key={proj.id}
                              data-project-card="true"
                              data-project-id={proj.id}
                              role="button"
                              aria-label={`Mở chi tiết dự án: ${proj.title}`}
                              aria-haspopup="dialog"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation();
                                openProjectModal(section.projects, pIdx);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  openProjectModal(section.projects, pIdx);
                                }
                              }}
                              className="group grid cursor-pointer overflow-hidden rounded-[28px] border transition-all duration-300 hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300 md:grid-cols-12"
                              style={{
                                borderColor: resolvedBorder,
                                backgroundColor: resolvedSurface,
                              }}
                            >
                              <div
                                className={`relative aspect-[16/10] w-full overflow-hidden border-b md:col-span-6 md:aspect-auto md:min-h-[300px] md:border-b-0 ${
                                  isReversed
                                    ? 'md:order-2 md:border-l'
                                    : 'md:border-r'
                                }`}
                                style={{ borderColor: resolvedBorder }}
                              >
                                {coverUrl ? (
                                  <img
                                    src={coverUrl}
                                    alt={proj.title}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                ) : (
                                  <div
                                    className="flex h-full min-h-[220px] w-full flex-col items-center justify-center p-6 text-center"
                                    style={{
                                      background: `radial-gradient(circle at 35% 35%, ${mixAlpha(resolvedText, 16)}, transparent 70%)`,
                                    }}
                                  >
                                    <span className="ff-serif text-5xl italic opacity-35">
                                      0{pIdx + 1}
                                    </span>
                                    <span className="mt-2 text-[10px] font-bold uppercase tracking-[0.22em] opacity-65">
                                      {proj.category || 'CASE STUDY'}
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div
                                className={`flex min-w-0 flex-col justify-between space-y-4 p-6 sm:p-8 md:col-span-6 ${
                                  isReversed ? 'md:order-1' : ''
                                }`}
                              >
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] opacity-80">
                                    <span className="truncate">
                                      FLOW {String(pIdx + 1).padStart(2, '0')}
                                      {proj.category ? ` · ${proj.category}` : ''}
                                    </span>
                                    <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                  </div>

                                  <h3 className="ff-serif text-3xl sm:text-4xl">
                                    {proj.title}
                                  </h3>

                                  <p className="line-clamp-3 text-sm leading-relaxed opacity-85">
                                    {proj.summary}
                                  </p>

                                  {/* Metrics Preview Pills */}
                                  {proj.metrics && proj.metrics.length > 0 && (
                                    <div className="flex flex-wrap gap-2 pt-1">
                                      {proj.metrics.slice(0, 3).map((m, mIdx) => (
                                        <span
                                          key={mIdx}
                                          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold"
                                          style={{
                                            borderColor: mixAlpha(resolvedText, 28),
                                            backgroundColor: mixAlpha(resolvedText, 8),
                                          }}
                                        >
                                          <strong className="font-bold">{m.value}</strong>
                                          <span className="opacity-75">{m.label}</span>
                                        </span>
                                      ))}
                                    </div>
                                  )}

                                  {/* Key Takeaways Preview Pills */}
                                  {proj.keyTakeaways && proj.keyTakeaways.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                      {proj.keyTakeaways.slice(0, 2).map((tk, tkIdx) => (
                                        <span
                                          key={tkIdx}
                                          className="max-w-full truncate rounded-xl border px-2.5 py-1 text-[11px] opacity-85"
                                          style={{ borderColor: mixAlpha(resolvedText, 18) }}
                                        >
                                          ✦ {tk}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-2">
                                  {proj.docxUrl && (
                                    <span
                                      className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
                                      style={{
                                        backgroundColor: resolvedText,
                                        color: resolvedBg,
                                      }}
                                    >
                                      <FileText className="h-3 w-3" />
                                      DOCX
                                    </span>
                                  )}
                                  {proj.videoUrl && (
                                    <span
                                      className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
                                      style={{ borderColor: resolvedText }}
                                    >
                                      <PlayCircle className="h-3 w-3" />
                                      Video
                                    </span>
                                  )}
                                  {proj.tags.slice(0, 3).map((tag, tIdx) => (
                                    <span
                                      key={tIdx}
                                      className="rounded-full border px-2.5 py-1 text-[10px] font-semibold opacity-80"
                                      style={{ borderColor: resolvedBorder }}
                                    >
                                      #{tag}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  );
                }

                case 'skills': {
                  const visibleCategories = getVisibleSkillCategories(section);
                  return (
                    <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                      <p className="text-[11px] font-bold uppercase tracking-[0.22em] opacity-75">
                        CHƯƠNG {String(idx + 1).padStart(2, '0')} — NĂNG LỰC CHUYÊN MÔN
                      </p>
                      <h2 className="ff-serif mt-2 text-4xl sm:text-5xl">
                        {section.title}
                      </h2>
                      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {visibleCategories.map(({ category: cat, index: cIdx }) => (
                          <div
                            key={cIdx}
                            className="surface-block rounded-3xl border p-6 shadow-sm"
                            style={{
                              borderColor: resolvedBorder,
                              backgroundColor: resolvedSurface,
                            }}
                          >
                            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.2em]">
                              {cat.name}
                            </h3>
                            <div className="flex flex-wrap gap-2">
                              {cat.skills.map((s, sIdx) => (
                                <span
                                  key={sIdx}
                                  className="rounded-full border px-3 py-1 text-xs font-medium"
                                  style={{ borderColor: resolvedBorder }}
                                >
                                  {s.name}
                                  {typeof s.level === 'number' ? ` · ${s.level}%` : ''}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                case 'experience': {
                  return (
                    <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                      <p className="text-[11px] font-bold uppercase tracking-[0.22em] opacity-75">
                        CHƯƠNG {String(idx + 1).padStart(2, '0')} — KINH NGHIỆM THỰC TIỄN
                      </p>
                      <h2 className="ff-serif mt-2 text-4xl sm:text-5xl">
                        {section.title}
                      </h2>
                      <div className="mt-8 grid gap-6 md:grid-cols-2">
                        {section.items.map((item, eIdx) => (
                          <div
                            key={item.id || eIdx}
                            className="surface-block rounded-3xl border p-6 shadow-sm"
                            style={{
                              borderColor: resolvedBorder,
                              backgroundColor: resolvedSurface,
                            }}
                          >
                            <p className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                              {item.period}
                            </p>
                            <h3 className="ff-serif mt-1.5 text-2xl">{item.role}</h3>
                            <p className="mt-0.5 text-xs font-semibold opacity-80">
                              {item.organization}
                            </p>
                            {item.description && (
                              <p className="mt-3 text-sm leading-relaxed opacity-85">
                                {item.description}
                              </p>
                            )}
                            {item.achievements && item.achievements.length > 0 && (
                              <ul className="mt-3 space-y-1 text-xs opacity-80">
                                {item.achievements.map((ach, aIdx) => (
                                  <li key={aIdx}>• {ach}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                case 'education': {
                  return (
                    <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                      <p className="text-[11px] font-bold uppercase tracking-[0.22em] opacity-75">
                        CHƯƠNG {String(idx + 1).padStart(2, '0')} — HỌC VẤN &amp; ĐÀO TẠO
                      </p>
                      <h2 className="ff-serif mt-2 text-4xl sm:text-5xl">
                        {section.title}
                      </h2>
                      <div className="mt-8 grid gap-6 md:grid-cols-2">
                        {section.items.map((item, edIdx) => (
                          <div
                            key={edIdx}
                            className="surface-block rounded-3xl border p-6 shadow-sm"
                            style={{
                              borderColor: resolvedBorder,
                              backgroundColor: resolvedSurface,
                            }}
                          >
                            <p className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                              {item.period}
                            </p>
                            <h3 className="ff-serif mt-1.5 text-2xl">{item.degree}</h3>
                            <p className="mt-0.5 text-xs font-semibold opacity-80">
                              {item.school}
                              {item.gpaOrHonors ? ` · ${item.gpaOrHonors}` : ''}
                            </p>
                            {item.details && (
                              <p className="mt-3 text-sm leading-relaxed opacity-85">
                                {item.details}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                case 'contact': {
                  const conclusion = section.conclusion;
                  const conclusionConfig = conclusion ?? DEFAULT_CONCLUSION_CONFIG;
                  const showConclusion = Boolean(conclusion);
                  const reflection = section.personalReflection;
                  const courseInfo = section.courseInfo;

                  return (
                    <div className="relative z-10 mx-auto max-w-6xl space-y-12 px-4 py-16 sm:px-6 sm:py-20">
                      {/* Conclusion Sub-Block anchored with #conclusion on first contact occurrence */}
                      {showConclusion && (
                        <div
                          id={isFirstOfType ? 'conclusion' : undefined}
                          className="rounded-[28px] border p-6 sm:p-10"
                          style={{
                            borderColor: resolvedBorder,
                            backgroundColor: resolvedSurface,
                          }}
                        >
                          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                            <div>
                              <p className="text-[11px] font-bold uppercase tracking-[0.22em] opacity-75">
                                {conclusionConfig.eyebrow}
                              </p>
                              <h3 className="ff-serif mt-2 text-3xl sm:text-5xl">
                                {conclusionConfig.title}
                              </h3>
                            </div>
                            <BookOpen className="h-6 w-6 opacity-60" />
                          </div>

                          {conclusionConfig.cards.length > 0 && (
                            <div className="grid gap-4 md:grid-cols-3">
                              {conclusionConfig.cards.map((card) => (
                                <div
                                  key={card.id}
                                  className="rounded-2xl border p-5"
                                  style={{ borderColor: resolvedBorder }}
                                >
                                  <span className="font-mono text-xs font-bold opacity-70">
                                    {card.number}
                                  </span>
                                  <h4 className="mt-1.5 text-base font-bold">
                                    {card.title}
                                  </h4>
                                  {card.body && (
                                    <p className="mt-2 whitespace-pre-line text-xs leading-relaxed opacity-85">
                                      {card.body}
                                    </p>
                                  )}
                                  {card.bullets.length > 0 && (
                                    <ul className="mt-2 space-y-1.5 text-xs opacity-85">
                                      {card.bullets.map((b, bIdx) => (
                                        <li key={bIdx}>• {b}</li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          {conclusionConfig.closingNote && (
                            <p
                              className="mt-6 border-t pt-4 text-xs leading-relaxed opacity-80"
                              style={{ borderColor: resolvedBorder }}
                            >
                              {conclusionConfig.closingNote}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Main Contact & Thank-you Block */}
                      <div
                        id={!showConclusion && isFirstOfType ? 'conclusion' : undefined}
                        className="mx-auto max-w-4xl text-center"
                      >
                        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] opacity-75">
                          CHƯƠNG {String(idx + 1).padStart(2, '0')} — KẾT NỐI
                        </p>
                        <h2 className="ff-serif mt-3 text-4xl italic sm:text-6xl">
                          {section.title || 'Kết nối & Hợp tác'}
                        </h2>
                        {section.subtitle && (
                          <p className="mx-auto mt-4 max-w-xl text-sm opacity-85 sm:text-base">
                            {section.subtitle}
                          </p>
                        )}

                        {reflection &&
                          (reflection.experienceAndFeeling ||
                            reflection.knowledgeAndSkills ||
                            reflection.keyTakeawaysAndChallenges) && (
                            <div className="mt-8 grid gap-4 text-left sm:grid-cols-3">
                              {reflection.experienceAndFeeling && (
                                <div
                                  className="rounded-2xl border p-4 text-xs leading-relaxed"
                                  style={{ borderColor: resolvedBorder }}
                                >
                                  <p className="mb-1 font-bold uppercase tracking-wider opacity-75">
                                    Trải nghiệm
                                  </p>
                                  <p className="opacity-90">{reflection.experienceAndFeeling}</p>
                                </div>
                              )}
                              {reflection.knowledgeAndSkills && (
                                <div
                                  className="rounded-2xl border p-4 text-xs leading-relaxed"
                                  style={{ borderColor: resolvedBorder }}
                                >
                                  <p className="mb-1 font-bold uppercase tracking-wider opacity-75">
                                    Kiến thức &amp; Kỹ năng
                                  </p>
                                  <p className="opacity-90">{reflection.knowledgeAndSkills}</p>
                                </div>
                              )}
                              {reflection.keyTakeawaysAndChallenges && (
                                <div
                                  className="rounded-2xl border p-4 text-xs leading-relaxed"
                                  style={{ borderColor: resolvedBorder }}
                                >
                                  <p className="mb-1 font-bold uppercase tracking-wider opacity-75">
                                    Tâm đắc &amp; Thách thức
                                  </p>
                                  <p className="opacity-90">
                                    {reflection.keyTakeawaysAndChallenges}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}

                        <div className="mt-8 flex flex-wrap justify-center gap-3">
                          {safeEmailHref && email && (
                            <a
                              href={safeEmailHref}
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] transition-transform hover:-translate-y-0.5"
                              style={{ backgroundColor: resolvedText, color: resolvedBg }}
                            >
                              <Mail className="h-4 w-4" />
                              {email}
                            </a>
                          )}
                          {socials.map((link, sIdx) => {
                            const href = sanitizeHref(link.url);
                            if (!href) return null;
                            return (
                              <a
                                key={sIdx}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] transition-colors hover:bg-white/10"
                                style={{ borderColor: resolvedText }}
                              >
                                {link.platform}
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            );
                          })}
                        </div>

                        {courseInfo && (
                          <div
                            className="mt-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t pt-5 text-xs opacity-75"
                            style={{ borderColor: resolvedBorder }}
                          >
                            <span className="font-bold">
                              {courseInfo.studentName || displayName}
                            </span>
                            {courseInfo.courseCode && (
                              <span>
                                {courseInfo.courseCode}
                                {courseInfo.courseName ? ` · ${courseInfo.courseName}` : ''}
                              </span>
                            )}
                            {courseInfo.institution && <span>{courseInfo.institution}</span>}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }
              }
            };

            return (
              <section
                key={`${section.type}-${idx}`}
                id={isFirstOfType ? section.type : `ff-sec-${idx}`}
                data-ff-section-idx={idx}
                data-section-type={section.type}
                data-section-motif={section.motif ?? 'none'}
                data-section-custom-background={section.backgroundColor ? 'true' : 'false'}
                data-section-custom-surface={section.surfaceColor ? 'true' : 'false'}
                data-section-custom-heading-color={section.headingColor ? 'true' : 'false'}
                data-section-custom-text-color={section.textColor ? 'true' : 'false'}
                style={sectionStyle}
                onClick={(e) => {
                  if (editable && onSelectSection) {
                    e.stopPropagation();
                    onSelectSection(idx);
                  }
                }}
                className={wrapperClass}
              >
                {section.motif && section.motif !== 'none' && (
                  <SectionMotif
                    presetId={section.motif}
                    primaryColor={section.accentColor ?? theme.primaryColor}
                    opacity={0.2}
                    className="absolute inset-0"
                  />
                )}
                {renderCrosshairs()}
                {renderSectionInner()}
                {renderSectionTags()}
              </section>
            );
          })}
        </main>

        {/* Inline Non-Sticky Infinite Marquee Ticker */}
        <div
          className="relative z-20 overflow-hidden border-t py-2.5 text-[10px] font-semibold uppercase tracking-[0.28em]"
          style={{
            backgroundColor: cobalt,
            color: cream,
            borderColor: mixAlpha(cream, 22),
          }}
        >
          <div className="ff-marquee inline-block min-w-[200%] whitespace-nowrap">
            <span className="mr-12">{displayName}</span>
            <span className="mr-12">•</span>
            <span className="mr-12">{displayRole}</span>
            <span className="mr-12">•</span>
            <span className="mr-12">
              {projSec ? `${projSec.projects.length} DỰ ÁN TIÊU BIỂU` : 'FOLIO FLOW'}
            </span>
            <span className="mr-12">•</span>
            <span className="mr-12">{displayName}</span>
            <span className="mr-12">•</span>
            <span className="mr-12">{displayRole}</span>
          </div>
        </div>
      </div>

      {selectedProject && (
        <AssignmentDetailModal
          project={selectedProject}
          allProjects={modalProjects}
          currentIndex={selectedProjectIndex}
          onNavigateProject={(nextProj, nextIdx) => {
            setSelectedProject(nextProj);
            setSelectedProjectIndex(nextIdx);
          }}
          theme={theme}
          onClose={() => setSelectedProject(null)}
        />
      )}
    </div>
  );
}
