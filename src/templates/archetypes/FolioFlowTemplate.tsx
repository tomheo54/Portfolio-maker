'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  List,
  Pause,
  Play,
  X,
} from 'lucide-react';
import type {
  AboutSection,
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
import { AvatarFrame } from '@/components/visual-primitives/AvatarFrame';
import { MediaFrame } from '@/components/visual-primitives/MediaFrame';
import { DecorationLayer } from '@/components/visual-primitives/DecorationLayer';
import { PortfolioReveal, PortfolioStagger, PortfolioStaggerItem } from '@/components/motion/PortfolioMotionPrimitives';
import { MotionPreferenceProvider } from '@/components/motion/MotionPreferenceProvider';
import * as m from 'motion/react-m';
import { useReducedMotion } from 'motion/react';
import { AssignmentDetailModal } from '@/templates/blocks/AssignmentDetailModal';
import { FolioFlowScrollStage } from './FolioFlowScrollStage';
import { getVisibleSkillCategories } from '@/templates/blocks/skills-visibility';
import { DEFAULT_CONCLUSION_CONFIG } from '@/templates/blocks/conclusion-defaults';
import { getFontStack, getThemeTokens } from './archetypeStyles';
import type { ArchetypeTemplateProps } from './TemplateShell';
import { usePortfolioStore } from '@/store/usePortfolioStore';

type FolioFlowInlineEditProps = {
  value: string;
  editable: boolean;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'strong' | 'div';
  className?: string;
  ariaLabel: string;
  placeholder?: string;
  multiline?: boolean;
  onActivate?: () => void;
  onSave: (value: string) => void;
};

function FolioFlowInlineEdit({
  value,
  editable,
  as = 'span',
  className,
  ariaLabel,
  placeholder = 'Nhấp để chỉnh sửa',
  multiline = false,
  onActivate,
  onSave,
}: FolioFlowInlineEditProps) {
  const Element = as;
  const headingLevel = as === 'h1' ? 1 : as === 'h2' ? 2 : as === 'h3' ? 3 : undefined;
  if (!editable) return <Element className={className}>{value || placeholder}</Element>;

  return (
    <Element
      className={`ff-inline-edit ${className ?? ''}`}
      contentEditable
      suppressContentEditableWarning
      role={headingLevel ? 'heading' : 'textbox'}
      aria-level={headingLevel}
      aria-label={headingLevel ? undefined : ariaLabel}
      tabIndex={0}
      onFocus={onActivate}
      onBlur={(event) => {
        const nextValue = event.currentTarget.textContent?.trim() ?? '';
        if (nextValue !== value) onSave(nextValue);
      }}
      onKeyDown={(event) => {
        if (!multiline && event.key === 'Enter') {
          event.preventDefault();
          event.currentTarget.blur();
        }
        if (event.key === 'Escape') {
          event.currentTarget.textContent = value;
          event.currentTarget.blur();
        }
      }}
      title="Nhấp để chỉnh sửa trực tiếp trong Studio"
    >
      {value || placeholder}
    </Element>
  );
}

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

function getNearestScrollContainer(element: HTMLElement | null): HTMLElement | null {
  let parent = element?.parentElement ?? null;
  while (parent) {
    const overflowY = window.getComputedStyle(parent).overflowY;
    if (/(auto|scroll)/.test(overflowY) && parent.scrollHeight > parent.clientHeight) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function scrollToElement(element: HTMLElement, motionPaused: boolean): void {
  const scrollContainer = getNearestScrollContainer(element);
  const behavior: ScrollBehavior = motionPaused ? 'auto' : 'smooth';
  if (scrollContainer) {
    const targetTop =
      element.getBoundingClientRect().top -
      scrollContainer.getBoundingClientRect().top +
      scrollContainer.scrollTop -
      72;
    scrollContainer.scrollTo({ top: Math.max(0, targetTop), behavior });
    return;
  }
  const targetTop = window.scrollY + element.getBoundingClientRect().top - 72;
  window.scrollTo({ top: Math.max(0, targetTop), behavior });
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
  onRegenerateProjectImage,
  onSwitchProjectImageSource,
  generatingProjectId,
}: ArchetypeTemplateProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [modalProjects, setModalProjects] = useState<ProjectItem[]>([]);
  const [selectedProjectIndex, setSelectedProjectIndex] = useState<number>(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [motionStarted, setMotionStarted] = useState(false);
  const [marqueePaused, setMarqueePaused] = useState(false);
  const [visibleSectionIdx, setVisibleSectionIdx] = useState(0);
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrollThumbHeight, setScrollThumbHeight] = useState(12);
  const [viewportHeight, setViewportHeight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const updateSection = usePortfolioStore((state) => state.updateSection);
  const updateProject = usePortfolioStore((state) => state.updateProject);

  const { theme, sections, profileOwner } = doc;
  const tokens = getThemeTokens(theme);

  // Core Royal Cobalt and Warm Cream palette from the reference specification
  const cobalt = '#0042AF';
  const cream = '#FEF1D0';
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
  const aboutSectionIndex = sections.findIndex((section) => section.type === 'about');
  const projSec = sections.find((s): s is ProjectsSection => s.type === 'projects');

  const email = aboutSec?.contactInfo?.email?.trim();
  const safeEmailHref = email ? sanitizeHref(`mailto:${email}`) : undefined;
  const socials = (aboutSec?.contactInfo?.socials ?? []).filter(
    (link) => link.platform.trim().toLowerCase() !== 'canva portfolio',
  );
  const avatarSrc = sanitizeImageUrl(heroSec?.avatar?.url || profileOwner?.avatarUrl);

  const displayName =
    heroSec?.fullName || profileOwner?.fullName || doc.seo?.title || 'Folio Flow';
  const nameParts = displayName.trim().split(/\s+/).filter(Boolean);
  const monogram = (
    nameParts.length > 1
      ? nameParts.slice(0, 3).map((part) => Array.from(part)[0] ?? '').join('')
      : Array.from(nameParts[0] ?? '').slice(0, 2).join('')
  ).toLocaleUpperCase('vi-VN');
  const displayRole =
    heroSec?.roleTitle || profileOwner?.roleTitle || 'PORTFOLIO TƯƠNG TÁC';

  const quickTags = heroSec?.quickTags?.length
    ? heroSec.quickTags
    : ['Chiến lược số', 'Phân tích nghiệp vụ', 'Đồ họa Web'];

  // Track reduced motion preference on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotionPreference = () => {
      const reduced = mq.matches;
      setMotionPaused(reduced);
      setMarqueePaused(reduced);
      setMotionStarted(!reduced);
    };
    syncMotionPreference();
    mq.addEventListener('change', syncMotionPreference);
    return () => mq.removeEventListener('change', syncMotionPreference);
  }, []);

  // Track the section crossing the viewport midpoint so fixed chrome switches
  // contrast exactly when the page moves between cobalt and cream sections.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const sectionEls = Array.from(
      root.querySelectorAll<HTMLElement>('[data-ff-section-idx]'),
    );
    if (sectionEls.length === 0) return;

    const scrollRoot = getNearestScrollContainer(root);
    const scrollTarget: HTMLElement | Window = scrollRoot ?? window;
    setViewportHeight(scrollRoot?.clientHeight ?? window.innerHeight);
    const syncVisibleSection = () => {
      const clientHeight = scrollRoot?.clientHeight ?? window.innerHeight;
      setViewportHeight(clientHeight);
      const scrollTop = scrollRoot?.scrollTop ?? window.scrollY;
      const scrollHeight = scrollRoot?.scrollHeight ?? document.documentElement.scrollHeight;
      const maxScroll = Math.max(1, scrollHeight - clientHeight);
      setScrollProgress(Math.min(1, Math.max(0, scrollTop / maxScroll)));
      setScrollThumbHeight(Math.max(4, Math.min(100, (clientHeight / Math.max(scrollHeight, 1)) * 100)));

      const centerElement = document.elementFromPoint(
        Math.floor(window.innerWidth / 2),
        Math.floor(window.innerHeight / 2),
      );
      const centeredSection = centerElement?.closest<HTMLElement>('[data-ff-section-idx]');
      const centeredIndex = centeredSection?.dataset.ffSectionIdx;
      if (centeredIndex !== undefined) {
        const parsedCenterIndex = Number.parseInt(centeredIndex, 10);
        if (!Number.isNaN(parsedCenterIndex)) {
          setVisibleSectionIdx(parsedCenterIndex);
          return;
        }
      }

      const viewportTop = scrollRoot?.getBoundingClientRect().top ?? 0;
      const viewportHeight = scrollRoot?.clientHeight ?? window.innerHeight;
      const midpoint = viewportTop + viewportHeight / 2;
      let closest: { index: number; distance: number } | undefined;

      for (const element of sectionEls) {
        const rect = element.getBoundingClientRect();
        const rawIndex = element.dataset.ffSectionIdx;
        const index = rawIndex ? Number.parseInt(rawIndex, 10) : NaN;
        if (Number.isNaN(index)) continue;
        if (rect.top <= midpoint && rect.bottom >= midpoint) {
          setVisibleSectionIdx(index);
          return;
        }
        const distance = Math.min(Math.abs(rect.top - midpoint), Math.abs(rect.bottom - midpoint));
        if (!closest || distance < closest.distance) closest = { index, distance };
      }
      if (closest) setVisibleSectionIdx(closest.index);
    };

    const syncTimer = window.setInterval(syncVisibleSection, 180);
    syncVisibleSection();
    scrollTarget.addEventListener('scroll', syncVisibleSection, { passive: true });
    window.addEventListener('scroll', syncVisibleSection, { passive: true });
    document.addEventListener('scroll', syncVisibleSection, { capture: true, passive: true });
    window.addEventListener('resize', syncVisibleSection);
    return () => {
      window.clearInterval(syncTimer);
      scrollTarget.removeEventListener('scroll', syncVisibleSection);
      window.removeEventListener('scroll', syncVisibleSection);
      document.removeEventListener('scroll', syncVisibleSection, true);
      window.removeEventListener('resize', syncVisibleSection);
    };
  }, [sections.length]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const projectSpreads = Array.from(
      root.querySelectorAll<HTMLElement>('[data-ff-project-index]'),
    );
    if (projectSpreads.length === 0) return;

    const scrollRoot = getNearestScrollContainer(root);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const rawIndex = visible?.target.getAttribute('data-ff-project-index');
        const parsedIndex = rawIndex ? Number.parseInt(rawIndex, 10) : NaN;
        if (!Number.isNaN(parsedIndex)) setActiveProjectIndex(parsedIndex);
      },
      { root: scrollRoot, threshold: [0.2, 0.45, 0.7] },
    );

    projectSpreads.forEach((spread) => observer.observe(spread));
    return () => observer.disconnect();
  }, [projSec?.projects.length]);

  // Close drawer on Escape
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const isCreamPolarity = (type: PortfolioSection['type']) =>
    type === 'about' ||
    type === 'skills' ||
    type === 'experience' ||
    type === 'education';

  const currentCounterIdx =
    visibleSectionIdx >= 0 && visibleSectionIdx < sections.length
      ? visibleSectionIdx
      : 0;
  const activeSectionType = sections[currentCounterIdx]?.type;
  const isOnCreamSurface = isCreamPolarity(activeSectionType);
  const chromeColor = isOnCreamSurface ? cobalt : cream;
  const projectCount = projSec?.projects.length ?? 0;
  const currentProjectNumber = projectCount
    ? Math.min(activeProjectIndex + 1, projectCount)
    : 0;

  const headingFontStack = getFontStack(theme.headingFont || 'Cormorant Garamond');
  const bodyFontStack = getFontStack(theme.bodyFont || 'Plus Jakarta Sans');

  const navItems = useMemo(() => {
    const seen = new Set<string>();
    return sections.flatMap((sec, idx) => {
      if (
        (sec.type === 'education' || sec.type === 'experience') &&
        sec.items.length === 0
      ) {
        return [];
      }
      const isFirst = !seen.has(sec.type);
      seen.add(sec.type);
      return [{
        idx,
        type: sec.type,
        anchorId: isFirst ? sec.type : `ff-sec-${idx}`,
        label: getSectionNavTitle(sec),
      }];
    });
  }, [sections]);

  const jumpToAnchor = (anchorId: string) => {
    setDrawerOpen(false);
    const el = window.document.getElementById(anchorId);
    if (!el) return;

    const sectionEl = el.closest<HTMLElement>('[data-ff-section-idx]');
    const sectionIndex = Number(sectionEl?.dataset.ffSectionIdx);
    if (
      editable &&
      onSelectSection &&
      Number.isInteger(sectionIndex) &&
      sectionIndex >= 0 &&
      sectionIndex < sections.length
    ) {
      onSelectSection(sectionIndex);
    }
    scrollToElement(el, motionPaused);
  };

  const openProjectModal = (projects: ProjectItem[], index: number) => {
    const item = projects[index];
    if (!item) return;
    setModalProjects(projects);
    setSelectedProjectIndex(index);
    setSelectedProject(item);
  };

  const saveContactEmail = (value: string) => {
    if (!aboutSec || aboutSectionIndex < 0) return;
    updateSection(aboutSectionIndex, {
      ...aboutSec,
      contactInfo: { ...aboutSec.contactInfo, email: value },
    });
  };

  const seenSectionTypes = new Set<PortfolioSection['type']>();

  const rootClasses = [
    'theme-folio-flow relative min-h-screen w-full overflow-x-clip antialiased',
    editable ? 'ff-edit-mode' : '',
    !editable ? 'pb-20 lg:pb-24' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={rootRef}
      data-ff-editable={editable ? 'true' : 'false'}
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
      <style jsx global>{`
        body:has(.public-portfolio-print-root .theme-folio-flow) {
          overflow-x: clip;
          overflow-y: visible;
        }
        .public-portfolio-print-root:has(.theme-folio-flow) {
          overflow-x: clip;
          overflow-y: visible;
        }
        .public-portfolio-print-root:has(.theme-folio-flow) [data-testid="public-portfolio-section-navigation"] {
          display: none !important;
        }
        .ff-custom-scrollbar {
          position: fixed;
          z-index: 60;
          top: 0;
          right: 0;
          width: 10px;
          height: 100dvh;
          pointer-events: none;
          background: ${cobalt};
          transition: background-color .45s cubic-bezier(.22, 1, .36, 1);
        }
        .ff-custom-scrollbar[data-ff-surface="cobalt"] { background: ${cream}; }
        .ff-custom-scrollbar-thumb {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          min-height: 36px;
          border: 2px solid ${cobalt};
          border-radius: 999px;
          background: ${cream};
          transition: background-color .45s cubic-bezier(.22, 1, .36, 1), border-color .45s cubic-bezier(.22, 1, .36, 1);
        }
        .ff-custom-scrollbar[data-ff-surface="cobalt"] .ff-custom-scrollbar-thumb {
          border-color: ${cream};
          background: ${cobalt};
        }
        .ff-custom-scrollbar-thumb::after {
          position: absolute;
          inset: 3px 1px;
          border-radius: inherit;
          background: color-mix(in srgb, currentColor 12%, transparent);
          content: '';
        }
        @media (max-width: 767px) { .ff-custom-scrollbar { display: none; } }
        html:has(.theme-folio-flow) { scrollbar-width: none; }
        html:has(.theme-folio-flow)::-webkit-scrollbar { display: none; }
        @keyframes ffSpin { to { transform: rotate(360deg); } }
        .ff-ticker-content { display: flex; flex: 0 0 max-content; min-width: max-content; align-items: center; gap: 48px; padding-right: 48px; white-space: nowrap; }
        @media (prefers-reduced-motion: reduce) { .ff-marquee { animation: none !important; transform: none !important; } }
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
        .ff-hero-section { min-height: max(100vh, 900px); }
        .ff-hero-inner {
          display: flex;
          width: min(100%, 1440px);
          min-height: max(130vh, 1172px);
          flex-direction: column;
          justify-content: center;
          gap: clamp(24px, 4vw, 58px);
          padding: 112px 32px 88px;
        }
        .ff-hero-eyebrow, .ff-kicker {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-family: var(--font-jakarta), sans-serif;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: .22em;
          line-height: 1.5;
          text-transform: uppercase;
        }
        .ff-hero-eyebrow { border: 1px solid currentColor; padding: 8px 14px; }
        .ff-hero-title {
          width: 100%;
          max-width: 100%;
          margin: 0;
          font-size: clamp(56px, var(--ff-hero-title-size, 15vw), 216px);
          font-weight: 500;
          letter-spacing: -.055em;
          line-height: .9;
          overflow-wrap: anywhere;
          text-align: center;
          text-transform: uppercase;
        }
        .ff-hero-lower {
          display: grid;
          width: 100%;
          grid-template-columns: minmax(0, .72fr) minmax(0, 1.28fr);
          align-items: center;
          gap: clamp(28px, 7vw, 112px);
          border-top: 1px solid color-mix(in srgb, currentColor 40%, transparent);
          padding-top: clamp(28px, 4vw, 58px);
        }
        .ff-hero-portrait { width: min(100%, 280px); }
        .ff-hero-portrait > * { max-width: none; }
        .ff-hero-lower.is-avatar-right .ff-hero-portrait { grid-column: 2; }
        .ff-hero-lower.is-avatar-right .ff-hero-orbit-field { grid-column: 1; grid-row: 1; }
        .ff-hero-orbit-field {
          position: relative;
          display: grid;
          min-height: clamp(220px, 31vw, 430px);
          place-items: center;
          border: 1px solid color-mix(in srgb, currentColor 25%, transparent);
          border-radius: 50%;
        }
        .ff-hero-orbit-field::before, .ff-hero-orbit-field::after {
          position: absolute;
          inset: 12% 25%;
          border: 1px dashed color-mix(in srgb, currentColor 38%, transparent);
          border-radius: 50%;
          content: '';
          pointer-events: none;
        }
        .ff-hero-orbit-field::after { transform: rotate(62deg); }
        .ff-hero-orbit-copy { position: relative; z-index: 1; width: min(100% - 32px, 560px); text-align: center; }
        .ff-hero-name { margin: 10px 0 0; font-size: clamp(36px, 5vw, 72px); font-weight: 600; }
        .ff-hero-role { margin: 18px 0 0; font-size: 11px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; }
        .ff-hero-links { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px 28px; }
        .ff-hero-link { min-height: 44px; display: inline-flex; align-items: center; gap: 8px; border-bottom: 1px solid currentColor; padding: 8px 0; font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; transition: opacity .35s cubic-bezier(.22, 1, .36, 1), transform .35s cubic-bezier(.22, 1, .36, 1); }
        .ff-hero-link:hover { opacity: .7; transform: translateY(-2px); }
        .ff-inline-edit { outline: none; cursor: text; }
        [data-ff-editable="true"] .ff-inline-edit:hover { background: color-mix(in srgb, currentColor 8%, transparent); outline: 1px dashed color-mix(in srgb, currentColor 48%, transparent); outline-offset: 3px; }
        [data-ff-editable="true"] .ff-inline-edit:focus { background: color-mix(in srgb, currentColor 7%, transparent); outline: 1px solid currentColor; outline-offset: 4px; }
        [data-ff-editable="true"] .ff-project-open:focus-visible,
        [data-ff-editable="true"] .ff-chrome-control:focus-visible,
        [data-ff-editable="true"] .ff-hero-link:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
        .ff-hero-orbit-field::before { animation: ffSpin 24s linear infinite; }
        .ff-hero-orbit-field::after { animation: ffSpin 18s linear infinite reverse; }
        .ff-about-layout {
          display: grid;
          width: min(100%, 1440px);
          grid-template-columns: minmax(0, 1.1fr) minmax(240px, .7fr);
          gap: clamp(36px, 9vw, 132px);
          align-items: center;
          padding: clamp(112px, 15vw, 216px) 32px;
        }
        .ff-section-title { margin: 14px 0 26px; font-size: clamp(42px, 4.2vw, 60.48px); font-weight: 600; letter-spacing: -.025em; line-height: .98; }
        .ff-about-biography { max-width: 660px; font-size: clamp(14px, 1.4vw, 18px); line-height: 1.8; white-space: pre-line; }
        .ff-about-objectives { display: grid; margin-top: 38px; border-top: 1px solid currentColor; }
        .ff-about-objective { display: grid; grid-template-columns: minmax(112px, .4fr) minmax(0, 1fr); gap: 20px; padding: 18px 0; border-bottom: 1px solid currentColor; }
        .ff-about-objective strong { font-size: 10px; letter-spacing: .12em; text-transform: uppercase; }
        .ff-about-objective p { margin: 0; font-size: 13px; line-height: 1.7; }
        .ff-about-portrait { width: min(100%, 360px); justify-self: end; }
        .ff-about-meta { display: grid; gap: 12px; margin-top: 18px; font-size: 11px; letter-spacing: .08em; }
        .ff-skills-layout { width: min(100%, 1440px); padding: clamp(72px, 7vw, 100px) 32px; }
        .ff-skills-heading { display: flex; align-items: end; justify-content: space-between; gap: 24px; border-bottom: 1px solid currentColor; padding-bottom: 28px; }
        .ff-skills-heading .ff-section-title { margin-bottom: 0; }
        .ff-skill-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 36px; }
        .ff-skill-category { min-width: 0; padding: 26px 0 30px; border-bottom: 1px solid currentColor; }
        .ff-skill-category h3 { margin: 0 0 18px; font-family: var(--font-heading, Georgia, serif); font-size: clamp(27px, 3.56vw, 51.2px); font-weight: 700; line-height: .98; overflow-wrap: anywhere; }
        .ff-skill-list { display: grid; gap: 0; }
        .ff-skill-row { display: flex; justify-content: space-between; gap: 14px; padding: 10px 0; border-top: 1px solid color-mix(in srgb, currentColor 28%, transparent); font-size: 12px; line-height: 1.5; }
        .ff-skill-level { flex: 0 0 auto; opacity: .7; font-variant-numeric: tabular-nums; }
        @media (max-width: 767px) {
          .ff-hero-inner { min-height: max(100svh, 720px); gap: 30px; padding: 92px 18px 76px; }
          .ff-hero-title { font-size: clamp(58px, 17vw, 96px); line-height: .88; }
          .ff-hero-lower { grid-template-columns: minmax(0, .75fr) minmax(0, 1.25fr); gap: 16px; padding-top: 24px; }
          .ff-hero-portrait { width: 100%; }
          .ff-hero-orbit-field { min-height: 220px; }
          .ff-hero-name { font-size: clamp(28px, 8vw, 42px); }
          .ff-hero-role { font-size: 9px; letter-spacing: .12em; }
          .ff-about-layout { grid-template-columns: minmax(0, 1fr); gap: 32px; padding: 100px 18px; }
          .ff-about-portrait { width: min(76%, 300px); justify-self: center; grid-row: 1; }
          .ff-about-objective { grid-template-columns: minmax(0, 1fr); gap: 8px; }
          .ff-skills-layout { padding: 92px 18px; }
          .ff-skills-heading { display: block; }
          .ff-skill-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 18px; }
        }
        @media (max-width: 420px) {
          .ff-hero-lower { grid-template-columns: minmax(0, 1fr); }
          .ff-hero-lower.is-avatar-right .ff-hero-portrait,
          .ff-hero-lower.is-avatar-right .ff-hero-orbit-field { grid-column: auto; grid-row: auto; }
          .ff-hero-portrait { width: min(62%, 190px); justify-self: center; }
          .ff-hero-orbit-field { min-height: 180px; }
          .ff-skill-grid { grid-template-columns: minmax(0, 1fr); }
        }
        @media (min-width: 768px) {
          #hero { min-height: max(130vh, 1172px); }
          #hero .ff-hero-inner { min-height: max(130vh, 1172px); }
        }
        .ff-spin { animation: ffSpin 26s linear infinite; }
        .ff-marquee {
          display: flex;
          width: max-content;
          min-width: max-content;
          animation-play-state: ${motionStarted && !marqueePaused ? 'running' : 'paused'};
          will-change: transform;
        }
        .ff-ticker-content { display: flex; flex: 0 0 max-content; min-width: max-content; align-items: center; gap: 48px; padding-right: 48px; white-space: nowrap; }
        @media (prefers-reduced-motion: reduce) { .ff-marquee { animation: none !important; transform: none !important; } }
        @keyframes ffBeat {
          0%, 100% { transform: scaleY(.38); }
          50% { transform: scaleY(1); }
        }
        .ff-beat { animation: ffBeat 1s linear infinite; transform-origin: bottom; }
        .ff-hero-art { animation: ffSettle 720ms cubic-bezier(.16, 1, .3, 1) both; }
        .ff-hero-container { container-type: inline-size; }
        .ff-chapter-grid {
          background-image:
            linear-gradient(to right, var(--ff-grid) 1px, transparent 1px),
            linear-gradient(to bottom, var(--ff-grid) 1px, transparent 1px);
          background-size: 12.5vw 12.5vw;
        }
        .ff-orbit {
          border: 1px solid currentColor;
          border-radius: 9999px;
        }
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
        .ff-paused .ff-marquee,
        .ff-paused .ff-beat,
        .ff-paused .ff-clock-orbit-outer,
        .ff-paused .ff-clock-orbit-inner {
          animation-play-state: paused !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .ff-spin, .ff-marquee, .ff-beat, .ff-hero-art,
          .ff-hero-orbit-field::before, .ff-hero-orbit-field::after { animation: none !important; }
        }
        .ff-persistent-chrome { position: fixed; inset: 0; z-index: 40; overflow: visible; pointer-events: none; color: ${cream}; }
        .ff-persistent-chrome[data-ff-surface="cream"] { color: ${cobalt}; }
        .ff-persistent-chrome[data-ff-surface="cobalt"] { color: ${cream}; }
        .ff-chrome-control {
          display: inline-flex;
          height: 34px;
          flex: 0 0 auto;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 0 17.6px;
          border: 1px solid currentColor;
          border-radius: 9999px;
          background: transparent;
          color: inherit;
          font-family: var(--font-jakarta), sans-serif;
          font-size: 11.2px;
          font-weight: 600;
          letter-spacing: 2.016px;
          line-height: 1;
          text-transform: uppercase;
          white-space: nowrap;
          transition: color .35s cubic-bezier(.22, 1, .36, 1), border-color .35s cubic-bezier(.22, 1, .36, 1), background-color .35s cubic-bezier(.22, 1, .36, 1);
        }
        .ff-persistent-chrome[data-ff-surface="cream"] .ff-chrome-control:hover { background-color: color-mix(in srgb, ${cobalt} 9%, transparent); }
        .ff-persistent-chrome[data-ff-surface="cobalt"] .ff-chrome-control:hover { background-color: color-mix(in srgb, ${cream} 14%, transparent); }
        .ff-chrome-top-right {
          position: fixed;
          top: 24px;
          right: 32px;
          z-index: 40;
          display: flex;
          width: 392px;
          height: 34px;
          align-items: center;
          justify-content: flex-end;
          gap: 9.6px;
          pointer-events: none;
        }
        .ff-chrome-top-right > * { pointer-events: auto; }
        .ff-chrome-monogram {
          position: fixed;
          top: 24px;
          left: 32px;
          z-index: 40;
          display: inline-flex;
          min-width: 24px;
          height: 34px;
          align-items: center;
          justify-content: center;
          pointer-events: auto;
          font-family: var(--font-jakarta), sans-serif;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: .25em;
          text-transform: uppercase;
          transition: color .6s cubic-bezier(.22, 1, .36, 1);
        }
        .ff-chrome-counter {
          position: fixed;
          bottom: 36px;
          left: 32px;
          z-index: 40;
          pointer-events: none;
          font-family: var(--font-jakarta), sans-serif;
          font-size: 12px;
          letter-spacing: .2em;
          font-variant-numeric: tabular-nums;
          transition: color .6s cubic-bezier(.22, 1, .36, 1);
        }
        .ff-chrome-bpm {
          position: fixed;
          right: 32px;
          bottom: 36px;
          z-index: 40;
          display: flex;
          align-items: center;
          gap: 10px;
          pointer-events: none;
          font-family: var(--font-jakarta), sans-serif;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .16em;
          transition: color .6s cubic-bezier(.22, 1, .36, 1);
        }
        .ff-chrome-beats { display: flex; height: 16px; align-items: flex-end; gap: 3px; }
        .ff-chrome-beats > span { display: block; width: 2px; background: currentColor; }
        .ff-chrome-ticker {
          position: fixed;
          right: 0;
          bottom: 0;
          left: 0;
          z-index: 30;
          height: 24px;
          overflow: hidden;
          pointer-events: none;
          background: var(--ff-stage-cobalt, #0042AF);
          color: var(--ff-stage-cream, #FEF1D0);
        }
        .theme-folio-flow[data-ff-surface="cream"] .ff-chrome-ticker { background: ${cream} !important; color: ${cobalt} !important; }
        .theme-folio-flow[data-ff-surface="cobalt"] .ff-chrome-ticker { background: ${cobalt} !important; color: ${cream} !important; }
        .ff-persistent-chrome[data-ff-surface="cobalt"] .ff-section-drawer {
          background: color-mix(in srgb, #0042AF 94%, #001B4D) !important;
          border-color: color-mix(in srgb, #FEF1D0 28%, transparent) !important;
          color: #FEF1D0 !important;
        }
        .ff-persistent-chrome[data-ff-surface="cream"] .ff-section-drawer {
          background: #FEF1D0 !important;
          border-color: color-mix(in srgb, #0042AF 24%, transparent) !important;
          color: #0042AF !important;
        }
        .ff-persistent-chrome[data-ff-surface="cobalt"] .ff-section-drawer a { border-color: color-mix(in srgb, #FEF1D0 22%, transparent) !important; color: #FEF1D0 !important; }
        .ff-persistent-chrome[data-ff-surface="cream"] .ff-section-drawer a { border-color: color-mix(in srgb, #0042AF 22%, transparent) !important; color: #0042AF !important; }
        .ff-section-drawer {
          position: absolute;
          top: 72px;
          right: 32px;
          z-index: 50;
          width: min(640px, calc(100vw - 64px));
          max-height: calc(100vh - 100px);
          overflow-y: auto;
          pointer-events: auto;
        }
        .ff-tun-track { position: relative; isolation: isolate; width: 100%; }
        .ff-tun-sticky {
          position: sticky;
          top: 0;
          z-index: 2;
          display: grid;
          width: 100%;
          height: 100vh;
          min-height: 620px;
          overflow: hidden;
          place-items: center;
        }
        .ff-tun-sticky::before,
        .ff-tun-static::before {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(to right, color-mix(in srgb, currentColor 12%, transparent) 1px, transparent 1px),
            linear-gradient(to bottom, color-mix(in srgb, currentColor 12%, transparent) 1px, transparent 1px);
          background-size: 64px 64px;
          content: '';
          pointer-events: none;
        }
        .ff-tun-intro,
        .ff-tun-stack,
        .ff-tun-process {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          padding: 48px 24px;
          text-align: center;
        }
        .ff-tun-intro { z-index: 1; }
        .ff-tun-eyebrow,
        .ff-tun-scroll-cue,
        .ff-clock-index {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-family: var(--font-jakarta), sans-serif;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .22em;
          text-transform: uppercase;
        }
        .ff-tun-title {
          max-width: 100%;
          margin: 20px 0 0;
          font-family: var(--font-heading, var(--font-cormorant), Georgia, serif);
          font-size: clamp(56px, 7vw, 100.8px);
          font-weight: 600;
          letter-spacing: -2.52px;
          line-height: .96;
          overflow-wrap: anywhere;
        }
        .ff-tun-intro > p,
        .ff-static-archive-heading > p {
          max-width: 560px;
          margin: 18px auto 0;
          font-size: 14px;
          line-height: 1.7;
          opacity: .78;
        }
        .ff-tun-scroll-cue {
          position: absolute;
          bottom: 58px;
          opacity: .68;
        }
        .ff-tun-stack { z-index: 2; perspective: 1300px; }
        .ff-stack-cards {
          position: relative;
          width: min(704px, calc(100vw - 32px));
          height: min(350px, calc((100vw - 32px) * .497));
          transform-style: preserve-3d;
        }
        .ff-project-stack-card {
          position: absolute;
          inset: 0;
          display: grid;
          min-height: 0;
          grid-template-columns: minmax(0, 1fr);
          gap: 20px;
          padding: 35.2px;
          overflow: hidden;
          border: 1px solid rgba(0, 66, 175, .15);
          border-radius: 32px;
          background: var(--ff-stage-cream, #FEF1D0);
          color: var(--ff-stage-cobalt, #0042AF);
          box-shadow: 0 26px 76px rgba(0, 32, 110, .28);
          text-align: left;
          transform-style: preserve-3d;
        }
        .ff-card-placeholder {
          display: flex;
          width: 100%;
          height: 100%;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 10px;
          border: 1px dashed color-mix(in srgb, var(--ff-stage-cobalt) 42%, transparent);
          border-radius: 20px;
          background: color-mix(in srgb, var(--ff-stage-cobalt) 6%, transparent);
        }
        .ff-card-placeholder > span {
          font-family: var(--font-heading, var(--font-cormorant), Georgia, serif);
          font-size: 72px;
          line-height: 1;
        }
        .ff-card-placeholder > small,
        .ff-card-meta,
        .ff-card-tags {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: .16em;
          text-transform: uppercase;
        }
        .ff-card-copy {
          display: flex;
          min-width: 0;
          min-height: 0;
          flex-direction: column;
          justify-content: space-between;
          gap: 12px;
          width: min(100%, 560px);
          margin: 0 auto;
        }
        .ff-card-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .ff-card-meta > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ff-card-copy h3 {
          display: -webkit-box;
          overflow: hidden;
          margin: 0;
          font-family: var(--font-heading, var(--font-cormorant), Georgia, serif);
          font-size: clamp(36px, 3.56vw, 51.2px);
          font-weight: 600;
          letter-spacing: -.035em;
          line-height: .98;
          overflow-wrap: anywhere;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }
        .ff-card-copy > p {
          display: -webkit-box;
          overflow: hidden;
          margin: 0;
          font-size: 11px;
          line-height: 1.55;
          opacity: .78;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 3;
        }
        .ff-card-tags { display: flex; min-width: 0; flex-wrap: wrap; gap: 6px; opacity: .7; }
        .ff-card-tags > span { max-width: 112px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ff-stack-orbit {
          position: absolute;
          width: min(890px, 78vw);
          height: min(560px, 64vh);
          border: 1px dashed color-mix(in srgb, currentColor 27%, transparent);
          border-radius: 50%;
          pointer-events: none;
        }
        .ff-stack-orbit-one { transform: rotate(-17deg); }
        .ff-stack-orbit-two { width: min(780px, 70vw); height: min(470px, 54vh); transform: rotate(21deg); opacity: .55; }
        .ff-stack-crosshair { position: absolute; top: 18%; right: 15%; opacity: .7; }
        .ff-tun-process {
          z-index: 3;
          justify-content: flex-start;
          padding-top: clamp(56px, 8vh, 90px);
        }
        .ff-tun-process > h2,
        .ff-static-process > h2 {
          max-width: 1000px;
          margin: 14px 0 0;
          font-family: var(--font-heading, var(--font-cormorant), Georgia, serif);
          font-size: clamp(42px, 5.78vw, 83.2px);
          font-weight: 600;
          letter-spacing: -2.08px;
          line-height: .96;
          overflow-wrap: anywhere;
        }
        .ff-process-clock {
          position: relative;
          display: grid;
          width: min(405px, 44vh, 72vw);
          aspect-ratio: 1;
          margin: clamp(22px, 4vh, 42px) auto 0;
          place-items: center;
        }
        .ff-clock-orbit {
          position: absolute;
          inset: 0;
          border: 1px solid color-mix(in srgb, currentColor 54%, transparent);
          border-radius: 50%;
        }
        .ff-clock-orbit-outer { animation: ffSpin 44s linear infinite; }
        .ff-clock-orbit-inner {
          inset: 12%;
          border-style: dashed;
          opacity: .76;
          animation: ffSpin 32s linear infinite reverse;
        }
        .ff-clock-ticks { position: absolute; inset: 0; }
        .ff-clock-ticks > span {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 8px;
          height: 8px;
          margin: -4px;
          border: 1px solid currentColor;
          border-radius: 50%;
        }
        .ff-clock-ticks > span.is-active { background: #D9932E; border-color: #D9932E; }
        .ff-clock-hand {
          position: absolute;
          top: 10%;
          left: calc(50% - 1px);
          width: 2px;
          height: 40%;
          transform-origin: 50% 100%;
          background: #D9932E;
          box-shadow: 0 0 14px rgba(217, 147, 46, .5);
        }
        .ff-clock-center {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #D9932E;
          transform: translate(-50%, -50%);
        }
        .ff-clock-label {
          position: absolute;
          z-index: 2;
          padding: 8px 12px;
          border: 1px solid color-mix(in srgb, currentColor 28%, transparent);
          border-radius: 999px;
          background: color-mix(in srgb, currentColor 8%, transparent);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: .14em;
          text-transform: uppercase;
          transition: background-color .35s cubic-bezier(.22, 1, .36, 1), color .35s cubic-bezier(.22, 1, .36, 1), border-color .35s cubic-bezier(.22, 1, .36, 1);
        }
        .ff-clock-label.is-active { border-color: #D9932E; background: #D9932E; color: #09275C; }
        .ff-clock-label-1 { top: -4%; left: 50%; transform: translateX(-50%); }
        .ff-clock-label-2 { top: 50%; right: -17%; transform: translateY(-50%); }
        .ff-clock-label-3 { bottom: -4%; left: 50%; transform: translateX(-50%); }
        .ff-clock-label-4 { top: 50%; left: -13%; transform: translateY(-50%); }
        .ff-clock-caption {
          position: relative;
          z-index: 1;
          width: 66%;
          text-align: center;
        }
        .ff-clock-index { font-size: 8px; opacity: .72; }
        .ff-clock-caption h3 {
          margin: 9px 0 7px;
          font-family: var(--font-heading, var(--font-cormorant), Georgia, serif);
          font-size: clamp(27px, 3.2vw, 46.4px);
          font-weight: 600;
          letter-spacing: -.045em;
          line-height: .98;
          overflow-wrap: anywhere;
        }
        .ff-clock-caption p { margin: 0; font-size: 10px; line-height: 1.45; opacity: .75; }
        .ff-tun-counter {
          position: absolute;
          z-index: 5;
          bottom: 30px;
          left: clamp(18px, 4vw, 60px);
          display: flex;
          align-items: center;
          gap: 9px;
          font-family: var(--font-jakarta), sans-serif;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .15em;
          font-variant-numeric: tabular-nums;
        }
        #tun .ff-tun-counter { display: none !important; }
        .ff-counter-divider { opacity: .5; }
        .ff-tun-marker { position: absolute; z-index: 5; top: 28px; right: 36px; font-size: 20px; opacity: .75; }
        .ff-project-detail {
          position: relative;
          padding: clamp(72px, 9vw, 124px) 32px;
          border-top: 1px solid rgba(0, 66, 175, .18);
          background-color: var(--ff-stage-cream, #FEF1D0);
          color: var(--ff-stage-cobalt, #0042AF);
        }
        .ff-project-detail-grid {
          display: grid;
          width: min(1376px, 100%);
          grid-template-columns: minmax(0, 1fr);
          align-items: center;
          gap: 42px;
          margin: 0 auto;
        }
        .ff-project-media {
          position: relative;
          aspect-ratio: 4 / 3;
          min-width: 0;
          border: 1px solid var(--ff-stage-cream, #FEF1D0);
          border-radius: 6px;
          background: color-mix(in srgb, var(--ff-stage-cobalt) 8%, transparent);
          box-shadow: 12px 12px 0 rgba(254, 241, 208, .22);
          transition: transform 700ms cubic-bezier(.16, 1, .3, 1);
        }
        .ff-project-detail-grid:hover .ff-project-media { transform: translate(-4px, -4px); }
        .ff-project-media > * { width: 100%; height: 100%; }
        .ff-project-copy { min-width: 0; }
        .ff-project-copy h2,
        .ff-project-title {
          max-width: 720px;
          margin: 18px 0;
          font-family: var(--font-heading, var(--font-cormorant), Georgia, serif);
          font-size: clamp(40px, 3.56vw, 51.2px);
          font-weight: 600;
          letter-spacing: -.045em;
          line-height: .94;
          overflow-wrap: anywhere;
        }
        .ff-project-copy > p { max-width: 620px; font-size: 14px; line-height: 1.8; opacity: .82; }
        .ff-project-detail-meta { font-size: 10px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; }
        .ff-project-detail-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 24px; }
        .ff-project-detail-tags > span { padding: 7px 10px; border: 1px solid rgba(0, 66, 175, .2); border-radius: 999px; font-size: 10px; }
        .ff-project-open {
          display: inline-flex;
          min-height: 46px;
          align-items: center;
          gap: 10px;
          margin-top: 28px;
          padding: 12px 20px;
          border-radius: 999px;
          background: #0042AF;
          color: #FEF1D0;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .15em;
          text-transform: uppercase;
        }
        .ff-closing-block { padding: 28px 0 0; }
        .ff-reflection-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
        .ff-reflection-card { min-width: 0; padding: 20px; border: 1px solid rgba(0, 66, 175, .2); }
        .ff-reflection-card > span { font-size: 9px; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; }
        .ff-reflection-card h3 { margin: 12px 0 8px; font-family: var(--font-heading, var(--font-cormorant), Georgia, serif); font-size: 24px; line-height: 1; }
        .ff-reflection-card p { margin: 0; font-size: 12px; line-height: 1.7; opacity: .8; }
        .ff-contact-statement {
          max-width: 1080px;
          margin: 64px auto 0;
          font-family: var(--font-heading, var(--font-cormorant), Georgia, serif);
          font-size: clamp(52px, 9vw, 129.6px);
          font-weight: 600;
          letter-spacing: -3.24px;
          line-height: .88;
          overflow-wrap: anywhere;
        }
        .ff-contact-cta {
          display: inline-flex;
          min-height: 58px;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-top: 32px;
          padding: 19.2px 38.4px;
          border-radius: 999px;
          background: #0042AF;
          color: #FEF1D0;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .18em;
          text-transform: uppercase;
        }
        .ff-contact-footer {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px 20px;
          margin-top: 72px;
          padding-top: 18px;
          border-top: 1px solid rgba(0, 66, 175, .22);
          font-size: 10px;
          opacity: .76;
        }
        .ff-records-layout { width: min(100%, 1440px); margin: 0 auto; padding: clamp(72px, 7vw, 100px) 32px; }
        .ff-records-heading { max-width: 760px; margin: 0 auto 54px; text-align: center; }
        .ff-records-heading h2 { margin: 14px 0 0; font-size: clamp(42px, 4.2vw, 60.48px); }
        .ff-record-list { border-top: 1px solid currentColor; }
        .ff-record-row { display: grid; grid-template-columns: minmax(150px, .34fr) minmax(0, 1fr); gap: 34px; padding: 26px 0; border-bottom: 1px solid currentColor; }
        .ff-record-period { font-family: var(--font-jakarta), sans-serif; font-size: 10px; font-weight: 700; letter-spacing: .16em; line-height: 1.6; text-transform: uppercase; }
        .ff-record-body h3 { margin: -7px 0 8px; font-size: clamp(30px, 3.6vw, 51.2px); }
        .ff-record-body p { margin: 0; font-size: 13px; line-height: 1.75; }
        .ff-record-org { margin-bottom: 12px !important; font-size: 10px !important; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
        .ff-contact-section {
          position: sticky;
          z-index: 25;
          top: 0;
          min-height: 100vh;
          min-height: 100svh;
          background: #0042AF;
          color: #FEF1D0;
        }
        .ff-contact-layout { display: flex; width: min(100%, 1440px); min-height: 100vh; min-height: 100svh; flex-direction: column; margin: 0 auto; padding: 92px 32px 38px; }
        .ff-conclusion-heading { max-width: 860px; margin: 0 auto 34px; text-align: center; }
        .ff-conclusion-heading h2 { margin: 12px 0 0; font-size: clamp(42px, 6vw, 82px); line-height: .96; }
        .ff-contact-reflections { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; margin: 0 auto 28px; }
        .ff-contact-reflection { min-width: 0; border: 1px solid color-mix(in srgb, currentColor 22%, transparent); border-radius: 24px; padding: 24px; background: color-mix(in srgb, #001B4D 45%, transparent); }
        .ff-contact-reflection > span { color: #FEF1D0; font-family: var(--font-jakarta), sans-serif; font-size: 15px; font-weight: 800; letter-spacing: .02em; }
        .ff-contact-reflection h3 { margin: 14px 0 10px; font-family: var(--font-jakarta), sans-serif; font-size: 16px; font-weight: 750; line-height: 1.4; }
        .ff-contact-reflection p { margin: 0; font-size: 13px; line-height: 1.75; }
        .ff-conclusion-panel { margin: 0 auto 64px; border: 1px solid color-mix(in srgb, currentColor 22%, transparent); border-radius: 24px; padding: clamp(22px, 3vw, 36px); background: color-mix(in srgb, #001B4D 45%, transparent); }
        .ff-conclusion-panel h3 { margin: 0; font-family: var(--font-jakarta), sans-serif; font-size: clamp(20px, 2vw, 28px); font-weight: 750; line-height: 1.3; }
        .ff-conclusion-links { display: grid; gap: 12px; margin-top: 20px; }
        .ff-conclusion-link { display: flex; align-items: baseline; gap: 12px; min-height: 26px; font-size: 13px; line-height: 1.55; }
        .ff-conclusion-link-number { color: #FEF1D0; font-family: var(--font-jakarta), sans-serif; font-size: 12px; font-weight: 800; }
        .ff-conclusion-note { margin: 22px 0 0; border-top: 1px solid color-mix(in srgb, currentColor 22%, transparent); padding-top: 18px; font-size: 12px; line-height: 1.7; opacity: .76; }
        .ff-contact-main { width: 100%; max-width: 1180px; margin: auto; text-align: center; }
        .ff-contact-main .ff-contact-statement { margin-top: 26px; }
        .ff-contact-main > p { max-width: 700px; margin: 20px auto 0; font-size: 13px; line-height: 1.7; }
        .ff-contact-cta { border-radius: 999px; background: #FEF1D0; color: #0042AF; transition: transform .35s cubic-bezier(.22, 1, .36, 1), background-color .35s cubic-bezier(.22, 1, .36, 1), color .35s cubic-bezier(.22, 1, .36, 1); }
        .ff-contact-cta:hover { transform: translateY(-3px); background-color: #ffffff; color: #0042AF; }
        .ff-contact-footer { display: grid; grid-template-columns: 1fr 1fr 1fr; align-items: center; margin-top: 40px; padding: 18px 0; border-top: 1px solid color-mix(in srgb, currentColor 42%, transparent); text-align: left; }
        .ff-contact-footer > :nth-child(2) { text-align: center; }
        .ff-contact-footer > :last-child { text-align: right; }
        .ff-contact-course { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 18px; border-top: 1px solid color-mix(in srgb, currentColor 25%, transparent); padding-top: 14px; font-size: 9px; letter-spacing: .08em; }
        .ff-tun-static {
          position: relative;
          padding: 92px 20px 72px;
          overflow: hidden;
        }
        .ff-tun-static > * { position: relative; z-index: 1; }
        .ff-static-archive-heading { max-width: 880px; margin: 0 auto 44px; text-align: center; }
        .ff-static-archive-heading .ff-tun-title { font-size: clamp(50px, 9vw, 92px); }
        .ff-static-project-list { display: grid; max-width: 900px; gap: 18px; margin: 0 auto; }
        .ff-project-static-card {
          display: grid;
          min-width: 0;
          min-height: 220px;
          grid-template-columns: minmax(0, 1fr);
          gap: 20px;
          padding: 24px;
          border: 1px solid rgba(0, 66, 175, .15);
          border-radius: 24px;
          background: var(--ff-stage-cream, #FEF1D0);
          color: var(--ff-stage-cobalt, #0042AF);
          box-shadow: 0 18px 52px rgba(0, 32, 110, .2);
          text-align: left;
        }
        .ff-static-process { max-width: 900px; margin: 104px auto 0; text-align: center; }
        @media (min-width: 1024px) {
          .ff-project-detail-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 56px; }
          .ff-project-detail-grid.is-reversed .ff-project-media { order: 2; }
          .ff-project-detail-grid.is-reversed .ff-project-copy { order: 1; }
          .ff-reflection-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
        }
        @media (max-width: 767px) {
          .ff-chrome-monogram { top: 12px; left: 12px; }
          .ff-chrome-top-right { top: 12px; right: 12px; width: auto; max-width: calc(100vw - 48px); gap: 4px; }
          .ff-chrome-control { height: 34px; gap: 4px; padding: 0 8px; font-size: 9px; letter-spacing: .08em; }
          .ff-chrome-counter { bottom: 34px; left: 12px; font-size: 10px; }
          .ff-chrome-bpm { right: 12px; bottom: 34px; font-size: 9px; }
          .ff-chrome-ticker { height: 22px; }
          .ff-section-drawer { top: 56px; right: 12px; width: calc(100vw - 24px); max-height: calc(100vh - 72px); }
          .ff-tun-sticky { position: relative; height: auto; min-height: 0; overflow: visible; }
          .ff-tun-intro, .ff-tun-stack, .ff-tun-process { position: relative; inset: auto; min-height: 0; padding: 0; opacity: 1 !important; transform: none !important; }
          .ff-tun-intro { min-height: 340px; padding: 64px 18px 54px; }
          .ff-tun-title { font-size: clamp(48px, 13vw, 72px); letter-spacing: -1.6px; }
          .ff-tun-scroll-cue { position: static; margin-top: 28px; }
          .ff-tun-stack { display: none; }
          .ff-tun-process { padding: 70px 18px 50px; }
          .ff-tun-process > h2, .ff-static-process > h2 { font-size: clamp(38px, 11vw, 56px); letter-spacing: -1.4px; }
          .ff-process-clock { width: min(330px, 76vw); margin-top: 30px; }
          .ff-clock-label-2 { right: -8%; }
          .ff-clock-label-4 { left: -5%; }
          .ff-clock-label { padding: 7px 9px; font-size: 8px; }
          .ff-clock-caption { width: 70%; }
          .ff-clock-caption h3 { font-size: clamp(27px, 8vw, 36px); }
          .ff-tun-counter { bottom: 15px; }
          .ff-records-layout { padding: 88px 18px; }
          .ff-records-heading { margin-bottom: 36px; }
          .ff-record-row { grid-template-columns: minmax(0, 1fr); gap: 12px; padding: 20px 0; }
          .ff-contact-layout { padding: 70px 18px 30px; }
          .ff-contact-reflections { grid-template-columns: minmax(0, 1fr); gap: 0; margin-bottom: 68px; }
          .ff-contact-main .ff-contact-statement { margin-top: 20px; font-size: clamp(42px, 13vw, 72px); letter-spacing: -.045em; }
          .ff-contact-footer { grid-template-columns: minmax(0, 1fr); gap: 12px; margin-top: 52px; }
          .ff-contact-footer > :nth-child(2), .ff-contact-footer > :last-child { text-align: left; }
          .ff-contact-course { justify-content: flex-start; }
          .ff-contact-cta { min-height: 48px; margin-top: 24px; padding: 14px 22px; font-size: 9px; }
          .ff-contact-reflection { padding: 16px 0; }
          .ff-project-detail { padding: 64px 18px; }
          .ff-project-detail-grid { gap: 32px; }
          .ff-project-copy h2, .ff-project-title { font-size: clamp(36px, 10vw, 48px); }
          .ff-contact-statement { margin-top: 44px; font-size: clamp(48px, 13vw, 76px); letter-spacing: -1.7px; }
          .ff-contact-footer { margin-top: 48px; }
          .ff-project-static-card { min-height: 0; padding: 18px; }
          .ff-project-static-card .ff-card-copy { min-height: 0; }
          .ff-project-static-card .ff-card-copy h3 { font-size: clamp(30px, 9vw, 40px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .ff-clock-orbit-outer, .ff-clock-orbit-inner { animation: none !important; }
          .ff-project-detail-grid:hover .ff-project-media { transform: none; }
        }
      `}</style>

      <div className={motionPaused ? 'ff-paused' : undefined}>
        {/* Contained Background & Visual Effects Layers (never fixed inset-0) */}
        <BackgroundIllustrationLayer
          config={theme.backgroundIllustration}
          primaryColor={cream}
        />
        <DecorationLayer
          decorations={
            heroSec?.decorations ??
            []
          }
          primaryColor={theme.primaryColor}
          secondaryColor={theme.secondaryColor}
        />
        <VisualEffectsLayer
          effects={theme.effects}
          primaryColor={theme.primaryColor}
          secondaryColor={theme.secondaryColor}
        />

        {/* Architectural 12.5vw Grid Overlay (contained inside root) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[21] opacity-30"
          style={{
            backgroundImage: `linear-gradient(to right, ${mixAlpha(cream, 20)} 1px, transparent 1px), linear-gradient(to bottom, ${mixAlpha(cream, 20)} 1px, transparent 1px)`,
            backgroundSize: '12.5vw 12.5vw',
          }}
        />

        {/* Subtle Noise Grain Overlay (contained inside root) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[22] opacity-[0.04]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          }}
        />

        <header
          aria-label="Điều khiển FolioFlow"
          className={`ff-persistent-chrome${motionPaused ? ' ff-paused' : ''}`}
          data-testid="ff-persistent-chrome"
          data-ff-surface={isOnCreamSurface ? 'cream' : 'cobalt'}
          style={{ color: chromeColor }}
          data-ff-motion-started={motionStarted ? 'true' : 'false'}
        >
          <a
            href="#hero"
            aria-label="Cuộn lên đầu trang"
            className="ff-chrome-monogram"
            data-testid="ff-monogram"
            onClick={(event) => {
              event.preventDefault();
              jumpToAnchor('hero');
            }}
          >
            {monogram}
          </a>

          <div
            className="ff-chrome-top-right"
            data-testid="ff-top-right-controls"
          >
            <button
              type="button"
              onClick={() => {
                setMotionPaused((paused) => !paused);
                setMarqueePaused((paused) => !paused);
              }}
              aria-pressed={!motionPaused}
              aria-label={motionPaused ? 'Bật nhịp điệu' : 'Tắt nhịp điệu'}
              className="ff-chrome-control"
              data-testid="ff-rhythm-toggle"
            >
              {motionPaused ? (
                <Play aria-hidden="true" className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              ) : (
                <Pause aria-hidden="true" className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              )}
              <span>{motionPaused ? 'Bật nhịp điệu' : 'Tắt nhịp điệu'}</span>
            </button>

            <button
              type="button"
              onClick={() => jumpToAnchor('contact')}
              aria-label="Lời nhắn"
              className="ff-chrome-control"
              data-testid="ff-message-link"
            >
              Lời nhắn
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((open) => !open)}
              aria-expanded={drawerOpen}
              aria-controls="ff-section-drawer"
              aria-label="Mục lục"
              className="ff-chrome-control"
              data-testid="ff-toc-toggle"
            >
              {drawerOpen ? (
                <X aria-hidden="true" className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              ) : (
                <List aria-hidden="true" className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              )}
              <span>Mục lục</span>
            </button>
          </div>

          <span
            aria-label={`Dự án ${currentProjectNumber} trên ${projectCount}`}
            aria-live="polite"
            className="ff-chrome-counter"
            data-testid="ff-persistent-project-counter"
          >
            {String(currentProjectNumber).padStart(2, '0')} /{' '}
            {String(projectCount).padStart(2, '0')}
          </span>

          <div
            aria-label="Nhịp độ 96 BPM"
            className="ff-chrome-bpm"
            data-testid="ff-bpm-bars"
          >
            <span>BPM 96</span>
            <span className="ff-chrome-beats">
              {[0, 100, 200, 400].map((delay, index) => (
                <span
                  key={delay}
                  className="ff-beat"
                  style={{
                    height: `${8 + index * 2}px`,
                    animationDelay: `${delay}ms`,
                  }}
                />
              ))}
            </span>
          </div>

          <div
            className="ff-chrome-ticker"
            data-testid="ff-bottom-ticker"
            style={{
              backgroundColor: isOnCreamSurface ? cream : cobalt,
              color: isOnCreamSurface ? cobalt : cream,
            }}
          >
            <m.div
              className="ff-marquee text-[10px] font-semibold uppercase tracking-[0.28em]"
              data-testid="ff-marquee-track"
              data-loop-groups="3"
              data-sequences-per-group="3"
              data-motion-state={motionStarted && !marqueePaused ? 'running' : 'paused'}
              animate={motionStarted && !marqueePaused ? { x: '-33.333333%' } : { x: 0 }}
              transition={
                motionStarted && !marqueePaused
                  ? { duration: 24, ease: 'linear', repeat: Infinity, repeatType: 'loop' }
                  : { duration: 0 }
              }
            >
              {[0, 1, 2].map((copy) => (
                <div
                  key={copy}
                  className="ff-ticker-content"
                  aria-hidden={copy === 0 ? undefined : 'true'}
                >
                  <span>{displayName}</span>
                  <span>•</span>
                  <span>{displayRole}</span>
                  <span>•</span>
                  <span>{projSec ? `${projSec.projects.length} DỰ ÁN TIÊU BIỂU` : 'FOLIO FLOW'}</span>
                </div>
              ))}
            </m.div>
          </div>

          <div className="ff-custom-scrollbar" data-testid="ff-custom-scrollbar" data-ff-surface={isOnCreamSurface ? 'cream' : 'cobalt'} aria-hidden="true">
            <span
              className="ff-custom-scrollbar-thumb"
              data-testid="ff-custom-scrollbar-thumb"
              style={{
                height: `${scrollThumbHeight}%`,
                top: `calc(${scrollProgress * Math.max(0, 100 - scrollThumbHeight)}% + ${Math.min(8, viewportHeight / 100)}px)`,
              }}
            />
          </div>

          <span className="ff-scrollbar-sensor" aria-hidden="true" />

          {drawerOpen && (
            <div
              role="dialog"
              aria-label="Mục lục Portfolio"
              id="ff-section-drawer"
              className="ff-section-drawer rounded-2xl border px-4 py-5 shadow-2xl sm:px-6"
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
                <div
                  className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
                  data-testid="ff-section-drawer-links"
                >
                  {navItems.map((item) => (
                    <a
                      key={`drawer-${item.idx}`}
                      href={`#${item.anchorId}`}
                      onClick={(e) => {
                        e.preventDefault();
                        jumpToAnchor(item.anchorId);
                      }}
                      aria-current={currentCounterIdx === item.idx ? 'location' : undefined}
                      className={`flex min-h-[44px] items-center justify-between rounded-2xl border px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-white/10 ${currentCounterIdx === item.idx ? 'bg-white/10' : ''}`}
                      style={{ borderColor: mixAlpha(cream, 22) }}
                    >
                      <span className="truncate">
                        <span className="mr-2 font-mono text-[11px] opacity-70 tabular-nums">{String(item.idx + 1).padStart(2, '0')}.</span>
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
                        jumpToAnchor('conclusion');
                      }}
                      className="flex min-h-[44px] items-center justify-between rounded-2xl border px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-white/10"
                      style={{ borderColor: mixAlpha(cream, 28) }}
                    >
                      <span><span className="mr-2 font-mono text-[11px] opacity-70">★</span>Lời kết &amp; Tổng hợp</span>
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
            if (
              (section.type === 'education' || section.type === 'experience') &&
              section.items.length === 0
            ) {
              return null;
            }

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
              `relative border-b transition-all duration-200 ${
                section.type === 'projects' ? '' : 'overflow-hidden'
              }`,
              section.type === 'hero' &&
              ['split-left', 'split-right', 'split-modern'].includes(section.variant ?? '')
                ? 'ff-hero-container'
                : '',
              section.type === 'contact' ? 'ff-contact-section' : '',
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
            const inlineEdit = (
              value: string,
              onSave: (nextValue: string) => void,
              className: string,
              as: FolioFlowInlineEditProps['as'] = 'span',
              multiline = false,
              placeholder?: string,
            ) => (
              <FolioFlowInlineEdit
                value={value}
                editable={editable}
                as={as}
                className={className}
                ariaLabel={`Chỉnh sửa ${getSectionNavTitle(section)}`}
                placeholder={placeholder}
                multiline={multiline}
                onActivate={() => onSelectSection?.(idx)}
                onSave={onSave}
              />
            );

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
                  const heroHeadline = section.headline?.trim();
                  const heroHeadlineFontVw = Math.min(
                    15,
                    90 / (Array.from(heroHeadline || 'PORTFOLIO').length * 0.88),
                  );
                  const heroAvatarOnRight = section.mediaPosition
                    ? section.mediaPosition === 'right'
                    : section.layoutInverted !== undefined
                      ? !section.layoutInverted
                      : section.variant === 'split-right';
                  return (
                    <div
                      className="ff-hero-inner relative z-10 mx-auto"
                      style={{ ['--ff-hero-title-size' as string]: `${heroHeadlineFontVw}vw` }}
                    >
                      <div className="flex flex-col items-center gap-6 text-center">
                        {inlineEdit(
                          section.roleTitle || displayRole,
                          (value) => updateSection(idx, { ...section, roleTitle: value }),
                          'ff-hero-eyebrow',
                          'span',
                          false,
                          'Chức danh / ngành học',
                        )}
                        {(heroHeadline || editable) && (
                          <PortfolioReveal
                            className="w-full"
                            distance={36}
                            testId="folioflow-hero-reveal"
                          >
                            {inlineEdit(
                              section.headline,
                              (value) => updateSection(idx, { ...section, headline: value }),
                              'ff-serif ff-hero-title',
                              'h1',
                              false,
                              'Nhấp để thêm tiêu đề portfolio',
                            )}
                          </PortfolioReveal>
                        )}
                      </div>

                      <div className={`ff-hero-lower ${heroAvatarOnRight ? 'is-avatar-right' : ''}`}>
                        {heroAvatar ? (
                          <figure className="ff-hero-portrait">
                            <AvatarFrame
                              avatar={{ ...section.avatar, url: heroAvatar }}
                              alt={section.fullName || displayName}
                              fullName={section.fullName || displayName}
                              primaryColor={cream}
                              secondaryColor={cobalt}
                              surfaceColor={cream}
                              enableTilt={Boolean(theme.effects?.enableTilt)}
                              enableGlow={Boolean(theme.effects?.enableGlow)}
                              className="mx-auto"
                            />
                          </figure>
                        ) : (
                          <div className="ff-hero-portrait flex min-h-48 items-center justify-center border border-current text-center">
                            <span className="ff-serif text-5xl">{monogram}</span>
                          </div>
                        )}

                        <div className="ff-hero-orbit-field">
                          <div className="ff-hero-orbit-copy">
                            <span className="ff-kicker">Định danh cốt lõi</span>
                            {inlineEdit(
                              section.fullName || displayName,
                              (value) => updateSection(idx, { ...section, fullName: value }),
                              'ff-serif ff-hero-name',
                              'span',
                              false,
                              'Họ và tên',
                            )}
                            {inlineEdit(
                              section.quickTags?.[0] || displayRole,
                              (value) => updateSection(
                                idx,
                                section.quickTags.length
                                  ? { ...section, quickTags: [value, ...section.quickTags.slice(1)] }
                                  : { ...section, roleTitle: value },
                              ),
                              'ff-hero-role',
                              'span',
                              false,
                              'Lĩnh vực chính',
                            )}
                          </div>
                        </div>
                      </div>

                      {section.ctaButtons?.length ? (
                        <div className="ff-hero-links">
                          {section.ctaButtons.map((cta, ctaIdx) => {
                            const href = sanitizeHref(cta.href);
                            if (!href) return null;
                            return (
                              <a
                                key={`${cta.label}-${ctaIdx}`}
                                href={href}
                                className="ff-hero-link"
                                onClick={(event) => {
                                  if (!href.startsWith('#')) return;
                                  event.preventDefault();
                                  const targetId = href.slice(1);
                                  jumpToAnchor(targetId);
                                }}
                              >
                                {cta.label}
                                <ArrowUpRight aria-hidden="true" size={14} strokeWidth={1.5} />
                              </a>
                            );
                          })}
                        </div>
                      ) : null}

                      {(section.shortBio || editable) && (
                        <div className="mx-auto max-w-2xl text-center text-sm leading-7 opacity-80">
                          {inlineEdit(
                            section.shortBio,
                            (value) => updateSection(idx, { ...section, shortBio: value }),
                            'block whitespace-pre-line',
                            'p',
                            true,
                            'Thêm lời giới thiệu ngắn',
                          )}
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
                  const aboutAvatar = avatarSrc;
                  const contactDetails = [
                    section.educationSchool,
                    section.contactInfo?.location,
                    section.contactInfo?.phone,
                  ].filter((value): value is string => Boolean(value?.trim()));

                  return (
                    <div className="ff-about-layout relative z-10 mx-auto">
                      <div className="min-w-0">
                        <p className="ff-kicker">
                          CHƯƠNG {String(idx + 1).padStart(2, '0')} — HỒ SƠ CÁ NHÂN
                        </p>
                        <PortfolioReveal distance={28}>
                          {inlineEdit(
                            section.title,
                            (value) => updateSection(idx, { ...section, title: value }),
                            'ff-serif ff-section-title',
                            'h2',
                            false,
                            'Tiêu đề Giới thiệu',
                          )}
                        </PortfolioReveal>
                        {inlineEdit(
                          section.biography,
                          (value) => updateSection(idx, { ...section, biography: value }),
                          'ff-about-biography',
                          'p',
                          true,
                          'Viết phần giới thiệu bản thân',
                        )}

                        {(learningGoals || portfolioObjective || editable) && (
                          <div className="ff-about-objectives">
                            {(learningGoals || editable) && (
                              <article data-about-frame="true" className="ff-about-objective">
                                <strong>
                                  {section.cardTitles?.learningGoals || 'Mục tiêu học tập'}
                                </strong>
                                {inlineEdit(
                                  learningGoals || '',
                                  (value) => updateSection(idx, { ...section, learningGoals: value }),
                                  'block',
                                  'p',
                                  true,
                                  'Thêm mục tiêu học tập',
                                )}
                              </article>
                            )}
                            {(portfolioObjective || editable) && (
                              <article data-about-frame="true" className="ff-about-objective">
                                <strong>
                                  {section.cardTitles?.portfolioObjective || 'Mục tiêu Portfolio'}
                                </strong>
                                {inlineEdit(
                                  portfolioObjective || '',
                                  (value) => updateSection(idx, { ...section, portfolioObjective: value }),
                                  'block',
                                  'p',
                                  true,
                                  'Thêm mục tiêu portfolio',
                                )}
                              </article>
                            )}
                          </div>
                        )}

                        {contactDetails.length > 0 && (
                          <div className="ff-about-meta">
                            {contactDetails.map((detail) => (
                              <span key={detail}>{detail}</span>
                            ))}
                          </div>
                        )}
                      </div>

                      {section.showAvatar !== false && aboutAvatar && (
                        <figure className="ff-about-portrait">
                          <AvatarFrame
                            avatar={{
                              ...heroSec?.avatar,
                              url: aboutAvatar,
                            }}
                            alt={section.title || displayName}
                            fullName={displayName}
                            primaryColor={cobalt}
                            secondaryColor={cream}
                            surfaceColor={cream}
                            enableTilt={Boolean(theme.effects?.enableTilt)}
                            enableGlow={Boolean(theme.effects?.enableGlow)}
                            className="mx-auto"
                          />
                          <figcaption className="ff-about-meta">
                            <span>{displayName}</span>
                            {section.educationDegree && <span>{section.educationDegree}</span>}
                          </figcaption>
                        </figure>
                      )}
                    </div>
                  );
                }

                case 'projects': {
                  return (
                    <>
                      <FolioFlowScrollStage
                        projects={section.projects}
                        cobalt={resolvedBg}
                        cream={resolvedText}
                        motionPaused={motionPaused}
                        onActiveProjectChange={setActiveProjectIndex}
                      />
                      {section.projects.map((project, projectIndex) => {
                        const coverUrl = sanitizeImageUrl(project.media?.[0]?.url);
                        const isReversed =
                          project.layoutInverted ??
                          (project.mediaPosition === 'left'
                            ? false
                            : project.mediaPosition === 'right'
                              ? true
                              : projectIndex % 2 === 1);
                        return (
                          <article
                            key={project.id}
                            id={`project-${String(projectIndex + 1).padStart(2, '0')}`}
                            data-ff-project-index={projectIndex}
                            className="ff-project-detail"
                            style={{
                              ['--ff-stage-cobalt' as string]: resolvedBg,
                              ['--ff-stage-cream' as string]: resolvedText,
                            }}
                          >
                            <div
                              className={`ff-project-detail-grid ${
                                isReversed ? 'is-reversed' : ''
                              }`}
                            >
                              <div
                                className="ff-project-media"
                                onClick={(event) => event.stopPropagation()}
                              >
                                {coverUrl && project.media[0] ? (
                                  <MediaFrame
                                    media={{ ...project.media[0], url: coverUrl }}
                                    variant="rounded-card"
                                    aspectClass="h-full w-full"
                                    radiusClass="rounded-[6px]"
                                    primaryColor={resolvedText}
                                    secondaryColor={theme.secondaryColor}
                                    surfaceColor={resolvedSurface}
                                    editable={editable}
                                    isGenerating={generatingProjectId === project.id}
                                    compactBadge
                                    className="border-0 shadow-none"
                                    onClick={() =>
                                      openProjectModal(section.projects, projectIndex)
                                    }
                                    onRegenerateAiImage={
                                      onRegenerateProjectImage
                                        ? () => onRegenerateProjectImage(project.id)
                                        : undefined
                                    }
                                    onSwitchToDocx={
                                      onSwitchProjectImageSource
                                        ? () =>
                                            onSwitchProjectImageSource(
                                              project.id,
                                              'docx',
                                            )
                                        : undefined
                                    }
                                  />
                                ) : (
                                  <div className="ff-card-placeholder">
                                    <span>
                                      {String(projectIndex + 1).padStart(2, '0')}
                                    </span>
                                    <small>{project.category || 'CASE STUDY'}</small>
                                  </div>
                                )}
                              </div>
                              <div className="ff-project-copy">
                                <span className="ff-project-detail-meta">
                                  PROJECT / {String(projectIndex + 1).padStart(2, '0')}
                                  {project.category ? ` · ${project.category}` : ''}
                                </span>
                                <PortfolioReveal distance={36}>
                                  {inlineEdit(
                                    project.title,
                                    (value) => updateProject(project.id, { title: value }),
                                    'ff-project-title',
                                    'h2',
                                    false,
                                    'Tên bài tập / dự án',
                                  )}
                                </PortfolioReveal>
                                {project.chapterTitle && (
                                  <p className="ff-project-detail-meta">
                                    {project.chapterTitle}
                                    {project.exerciseNumber
                                      ? ` · ${project.exerciseNumber}`
                                      : ''}
                                  </p>
                                )}
                                {inlineEdit(
                                  project.summary,
                                  (value) => updateProject(project.id, { summary: value }),
                                  'ff-project-copy-body',
                                  'p',
                                  true,
                                  'Mô tả ngắn dự án',
                                )}
                                {(project.assignmentBrief || editable) && inlineEdit(
                                  project.assignmentBrief || '',
                                  (value) => updateProject(project.id, { assignmentBrief: value }),
                                  'ff-project-copy-body',
                                  'p',
                                  true,
                                  'Đề bài / mục tiêu học tập',
                                )}
                                {project.keyTakeaways.length > 0 && (
                                  <ul className="mt-5 space-y-2 text-sm leading-relaxed">
                                    {project.keyTakeaways.slice(0, 3).map((takeaway) => (
                                      <li key={takeaway}>— {takeaway}</li>
                                    ))}
                                  </ul>
                                )}
                                {project.metrics.length > 0 && (
                                  <div className="ff-project-detail-tags">
                                    {project.metrics.slice(0, 3).map((metric) => (
                                      <span key={`${metric.label}-${metric.value}`}>
                                        <strong>{metric.value}</strong> {metric.label}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {project.tags.length > 0 && (
                                  <div className="ff-project-detail-tags">
                                    {project.tags.map((tag, tagIndex) => (
                                      <span key={`${tag}-${tagIndex}`}>#{tag}</span>
                                    ))}
                                  </div>
                                )}
                                <button
                                  type="button"
                                  className="ff-project-open"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    openProjectModal(section.projects, projectIndex)
                                  }}
                                >
                                  Mở bài tập chi tiết
                                  <ArrowUpRight size={15} strokeWidth={1.5} />
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </>
                  );
                }

                case 'skills': {
                  const visibleCategories = getVisibleSkillCategories(section);
                  return (
                    <div className="ff-skills-layout relative z-10 mx-auto">
                      <div className="ff-skills-heading">
                        <div>
                          <p className="ff-kicker">
                            CHƯƠNG {String(idx + 1).padStart(2, '0')} — NĂNG LỰC CHUYÊN MÔN
                          </p>
                          {inlineEdit(
                            section.title,
                            (value) => updateSection(idx, { ...section, title: value }),
                            'ff-serif ff-section-title',
                            'h2',
                            false,
                            'Tiêu đề Kỹ năng',
                          )}
                        </div>
                        <span className="ff-kicker hidden pb-2 sm:inline-flex">
                          {String(visibleCategories.length).padStart(2, '0')} LĨNH VỰC
                        </span>
                      </div>
                      <PortfolioStagger className="ff-skill-grid">
                        {visibleCategories.map(({ category: cat, index: cIdx }) => (
                          <PortfolioStaggerItem key={cIdx} className="ff-skill-category">
                            {inlineEdit(
                              cat.name,
                              (value) => updateSection(idx, {
                                ...section,
                                categories: section.categories.map((category, categoryIndex) =>
                                  categoryIndex === cIdx ? { ...category, name: value } : category,
                                ),
                              }),
                              '',
                              'h3',
                              false,
                              'Tên nhóm kỹ năng',
                            )}
                            <div className="ff-skill-list">
                              {cat.skills.map((skill, skillIndex) => (
                                <div
                                  key={`${skill.name}-${skillIndex}`}
                                  className="ff-skill-row"
                                >
                                  {inlineEdit(
                                    skill.name,
                                    (value) => updateSection(idx, {
                                      ...section,
                                      categories: section.categories.map((category, categoryIndex) =>
                                        categoryIndex === cIdx
                                          ? {
                                              ...category,
                                              skills: category.skills.map((item, itemIndex) =>
                                                itemIndex === skillIndex ? { ...item, name: value } : item,
                                              ),
                                            }
                                          : category,
                                      ),
                                    }),
                                    'min-w-0',
                                    'span',
                                    false,
                                    'Tên kỹ năng',
                                  )}
                                  {typeof skill.level === 'number' && (
                                    <span className="ff-skill-level">{skill.level}%</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </PortfolioStaggerItem>
                        ))}
                      </PortfolioStagger>
                    </div>
                  );
                }

                case 'experience': {
                  return (
                    <div className="ff-records-layout relative z-10">
                      <header className="ff-records-heading">
                        <p className="ff-kicker">
                          CHƯƠNG {String(idx + 1).padStart(2, '0')} — KINH NGHIỆM THỰC TIỄN
                        </p>
                        {inlineEdit(
                          section.title,
                          (value) => updateSection(idx, { ...section, title: value }),
                          'ff-serif',
                          'h2',
                          false,
                          'Tiêu đề Kinh nghiệm',
                        )}
                      </header>
                      <div className="ff-record-list">
                        {section.items.map((item, itemIndex) => (
                          <article className="ff-record-row" key={item.id || itemIndex}>
                            {inlineEdit(
                              item.period,
                              (value) => updateSection(idx, {
                                ...section,
                                items: section.items.map((entry, entryIndex) =>
                                  entryIndex === itemIndex ? { ...entry, period: value } : entry,
                                ),
                              }),
                              'ff-record-period',
                              'p',
                              false,
                              'Thời gian',
                            )}
                            <div className="ff-record-body">
                              {inlineEdit(
                                item.role,
                                (value) => updateSection(idx, {
                                  ...section,
                                  items: section.items.map((entry, entryIndex) =>
                                    entryIndex === itemIndex ? { ...entry, role: value } : entry,
                                  ),
                                }),
                                'ff-serif',
                                'h3',
                                false,
                                'Vai trò / vị trí',
                              )}
                              {inlineEdit(
                                item.organization,
                                (value) => updateSection(idx, {
                                  ...section,
                                  items: section.items.map((entry, entryIndex) =>
                                    entryIndex === itemIndex ? { ...entry, organization: value } : entry,
                                  ),
                                }),
                                'ff-record-org',
                                'p',
                                false,
                                'Tổ chức',
                              )}
                              {(item.description || editable) && inlineEdit(
                                item.description,
                                (value) => updateSection(idx, {
                                  ...section,
                                  items: section.items.map((entry, entryIndex) =>
                                    entryIndex === itemIndex ? { ...entry, description: value } : entry,
                                  ),
                                }),
                                '',
                                'p',
                                true,
                                'Mô tả kinh nghiệm',
                              )}
                              {item.achievements.length > 0 && (
                                <ul className="mt-3 space-y-1 text-xs leading-relaxed">
                                  {item.achievements.map((achievement) => (
                                    <li key={achievement}>— {achievement}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  );
                }

                case 'education': {
                  return (
                    <div className="ff-records-layout relative z-10">
                      <header className="ff-records-heading">
                        <p className="ff-kicker">
                          CHƯƠNG {String(idx + 1).padStart(2, '0')} — HỌC VẤN &amp; ĐÀO TẠO
                        </p>
                        {inlineEdit(
                          section.title,
                          (value) => updateSection(idx, { ...section, title: value }),
                          'ff-serif',
                          'h2',
                          false,
                          'Tiêu đề Học vấn',
                        )}
                      </header>
                      <div className="ff-record-list">
                        {section.items.map((item, itemIndex) => (
                          <article className="ff-record-row" key={`${item.school}-${itemIndex}`}>
                            {inlineEdit(
                              item.period,
                              (value) => updateSection(idx, {
                                ...section,
                                items: section.items.map((entry, entryIndex) =>
                                  entryIndex === itemIndex ? { ...entry, period: value } : entry,
                                ),
                              }),
                              'ff-record-period',
                              'p',
                              false,
                              'Thời gian học',
                            )}
                            <div className="ff-record-body">
                              {inlineEdit(
                                item.degree,
                                (value) => updateSection(idx, {
                                  ...section,
                                  items: section.items.map((entry, entryIndex) =>
                                    entryIndex === itemIndex ? { ...entry, degree: value } : entry,
                                  ),
                                }),
                                'ff-serif',
                                'h3',
                                false,
                                'Chuyên ngành / Bằng cấp',
                              )}
                              {inlineEdit(
                                item.school,
                                (value) => updateSection(idx, {
                                  ...section,
                                  items: section.items.map((entry, entryIndex) =>
                                    entryIndex === itemIndex ? { ...entry, school: value } : entry,
                                  ),
                                }),
                                'ff-record-org',
                                'p',
                                false,
                                'Trường học',
                              )}
                              {item.gpaOrHonors && (
                                <span className="ff-record-org">{item.gpaOrHonors}</span>
                              )}
                              {(item.details || editable) && inlineEdit(
                                item.details || '',
                                (value) => updateSection(idx, {
                                  ...section,
                                  items: section.items.map((entry, entryIndex) =>
                                    entryIndex === itemIndex ? { ...entry, details: value } : entry,
                                  ),
                                }),
                                '',
                                'p',
                                true,
                                'Mô tả học vấn',
                              )}
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  );
                }

                case 'contact': {
                  const conclusion = section.conclusion ?? DEFAULT_CONCLUSION_CONFIG;
                  const conclusionProjectLinks = conclusion.projectLinks.length
                    ? conclusion.projectLinks
                    : (projSec?.projects ?? []).map((project, projectIndex) => ({
                        id: project.id || `project-${projectIndex + 1}`,
                        title: project.title,
                        text: project.summary || '',
                        href: `#project-${String(projectIndex + 1).padStart(2, '0')}`,
                      }));
                  const courseInfo = section.courseInfo;
                  const reflection = section.personalReflection;
                  const hasClosingNotes = Boolean(
                    editable || conclusion.cards.length || conclusionProjectLinks.length || conclusion.closingNote ||
                    reflection?.experienceAndFeeling || reflection?.knowledgeAndSkills || reflection?.keyTakeawaysAndChallenges,
                  );
                  const reflectionCards = [
                    { number: '01', title: 'Trải nghiệm & cảm nhận', body: reflection?.experienceAndFeeling, field: 'experienceAndFeeling' as const },
                    { number: '02', title: 'Kiến thức & kỹ năng', body: reflection?.knowledgeAndSkills, field: 'knowledgeAndSkills' as const },
                    { number: '03', title: 'Tâm đắc & thách thức', body: reflection?.keyTakeawaysAndChallenges, field: 'keyTakeawaysAndChallenges' as const },
                  ].filter((card) => card.body || editable);
                  const updateConclusion = (patch: Partial<typeof conclusion>) =>
                    updateSection(idx, {
                      ...section,
                      conclusion: { ...conclusion, ...patch },
                    });
                  const saveConclusionCard = (
                    cardIndex: number,
                    patch: Partial<(typeof conclusion.cards)[number]>,
                  ) => updateConclusion({
                    cards: conclusion.cards.map((card, index) =>
                      index === cardIndex ? { ...card, ...patch } : card,
                    ),
                  });
                  const saveConclusionBullet = (
                    cardIndex: number,
                    bulletIndex: number,
                    value: string,
                  ) => updateConclusion({
                    cards: conclusion.cards.map((card, index) =>
                      index === cardIndex
                        ? { ...card, bullets: card.bullets.map((bullet, itemIndex) => itemIndex === bulletIndex ? value : bullet) }
                        : card,
                    ),
                  });
                  const closingTitle =
                    section.thankYouTitle?.trim() && section.thankYouTitle !== 'Thank You !'
                      ? section.thankYouTitle.trim()
                      : section.title?.trim() || 'Cùng kiến tạo với nhịp điệu & sự rõ ràng.';
                  const authorName =
                    courseInfo?.studentName || profileOwner?.fullName || displayName;
                  const saveClosingTitle = (value: string) => {
                    if (section.thankYouTitle?.trim() && section.thankYouTitle !== 'Thank You !') {
                      updateSection(idx, { ...section, thankYouTitle: value });
                    } else {
                      updateSection(idx, { ...section, title: value });
                    }
                  };
                  const footerEmail = email || socials.find((link) => sanitizeHref(link.url))?.url;

                  return (
                    <div className="ff-contact-layout relative z-10">
                      <div className="ff-conclusion-heading">
                        {inlineEdit(
                          conclusion.eyebrow,
                          (value) => updateConclusion({ eyebrow: value }),
                          'ff-kicker justify-center',
                          'p',
                          false,
                          'Nhãn Conclusion',
                        )}
                        {inlineEdit(
                          conclusion.title,
                          (value) => updateConclusion({ title: value }),
                          'ff-serif',
                          'h2',
                          false,
                          'Tiêu đề Conclusion',
                        )}
                      </div>
                      {hasClosingNotes && (
                        <div className="ff-contact-reflections">
                          {conclusion.cards.length > 0
                            ? conclusion.cards.slice(0, 3).map((card, cardIndex) => (
                                <article className="ff-contact-reflection" key={card.id}>
                                  <span>{inlineEdit(card.number, (value) => saveConclusionCard(cardIndex, { number: value }), '', 'span', false, `Số thẻ ${cardIndex + 1}`)}</span>
                                  {inlineEdit(
                                    card.title,
                                    (value) => saveConclusionCard(cardIndex, { title: value }),
                                    '',
                                    'h3',
                                    false,
                                    `Tiêu đề thẻ ${cardIndex + 1}`,
                                  )}
                                  {(card.body || editable) && inlineEdit(
                                    card.body,
                                    (value) => saveConclusionCard(cardIndex, { body: value }),
                                    '',
                                    'p',
                                    true,
                                    `Nội dung thẻ ${cardIndex + 1}`,
                                  )}
                                  {card.bullets.length > 0 && (
                                    <ul className="mt-3 space-y-2 text-[13px] leading-relaxed">
                                      {card.bullets.map((bullet, bulletIndex) => (
                                        <li key={`${card.id}-bullet-${bulletIndex}`}>
                                          {inlineEdit(
                                            bullet,
                                            (value) => saveConclusionBullet(cardIndex, bulletIndex, value),
                                            '',
                                            'span',
                                            false,
                                            `Ý ${bulletIndex + 1} thẻ ${cardIndex + 1}`,
                                          )}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </article>
                              ))
                            : reflectionCards.map((card) => (
                                <article className="ff-contact-reflection" key={card.number}>
                                  <span>{card.number}</span>
                                  <h3>{card.title}</h3>
                                  {inlineEdit(
                                    card.body || '',
                                    (value) => updateSection(idx, {
                                      ...section,
                                      personalReflection: {
                                        ...section.personalReflection,
                                        [card.field]: value,
                                      },
                                    }),
                                    '',
                                    'p',
                                    true,
                                    card.title,
                                  )}
                                </article>
                              ))}
                        </div>
                      )}

                      {(conclusionProjectLinks.length > 0 || editable) && (
                        <div className="ff-conclusion-panel">
                          {inlineEdit(
                            conclusion.projectLinksTitle,
                            (value) => updateConclusion({ projectLinksTitle: value }),
                            '',
                            'h3',
                            false,
                            'Tiêu đề danh sách bài tập',
                          )}
                          <div className="ff-conclusion-links">
                            {conclusionProjectLinks.map((link, linkIndex) => (
                              <div className="ff-conclusion-link" key={link.id}>
                                <span className="ff-conclusion-link-number">
                                  {String(linkIndex + 1).padStart(2, '0')}.
                                </span>
                                {inlineEdit(
                                  link.title,
                                  (value) => {
                                    const links = conclusionProjectLinks.map((entry, index) =>
                                      index === linkIndex ? { ...entry, title: value } : entry,
                                    );
                                    updateConclusion({ projectLinks: links });
                                  },
                                  '',
                                  'span',
                                  false,
                                  `Tên bài tập ${linkIndex + 1}`,
                                )}
                              </div>
                            ))}
                          </div>
                          {(conclusion.closingNote || editable) && inlineEdit(
                            conclusion.closingNote,
                            (value) => updateConclusion({ closingNote: value }),
                            'ff-conclusion-note',
                            'p',
                            true,
                            'Ghi chú cuối Conclusion',
                          )}
                        </div>
                      )}

                      <div id={isFirstOfType ? 'conclusion' : undefined} className="ff-contact-main">
                        {inlineEdit(
                          section.thankYouMessage || '06 // ĐIỂM CHẠM KẾT NỐI',
                          (value) => updateSection(idx, { ...section, thankYouMessage: value }),
                          'ff-kicker justify-center',
                          'p',
                          false,
                          'Nhãn phần liên hệ',
                        )}
                        {inlineEdit(
                          closingTitle,
                          saveClosingTitle,
                          'ff-serif ff-contact-statement',
                          'h2',
                          false,
                          'Thông điệp kết thúc',
                        )}
                        {(section.subtitle || editable) && inlineEdit(
                          section.subtitle || '',
                          (value) => updateSection(idx, { ...section, subtitle: value }),
                          '',
                          'p',
                          true,
                          'Lời nhắn liên hệ',
                        )}
                        {(conclusion?.closingNote || section.thankYouSubtitle || editable) && inlineEdit(
                          conclusion?.closingNote || section.thankYouSubtitle || '',
                          (value) => updateSection(idx, { ...section, thankYouSubtitle: value }),
                          '',
                          'p',
                          true,
                          'Lời kết',
                        )}

                        <div className="mt-7 flex flex-wrap justify-center gap-3">
                          {safeEmailHref && email && (
                            <MotionPreferenceProvider>
                              <m.a
                                href={safeEmailHref}
                                whileHover={{ scale: 1.03 }}
                                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                                className="ff-contact-cta"
                              >
                                Bắt đầu trò chuyện
                                <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.5} />
                              </m.a>
                            </MotionPreferenceProvider>
                          )}
                          {socials.map((link, index) => {
                            const href = sanitizeHref(link.url);
                            if (!href) return null;
                            return (
                              <a
                                key={`${link.platform}-${index}`}
                                href={href}
                                target={href.startsWith('http') ? '_blank' : undefined}
                                rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                                className="ff-hero-link"
                              >
                                {link.platform}
                                <ExternalLink aria-hidden="true" size={13} strokeWidth={1.5} />
                              </a>
                            );
                          })}
                        </div>
                      </div>

                      <footer className="ff-contact-footer">
                        <span>© {new Date().getFullYear()} {authorName}</span>
                        <span>Thiết kế &amp; phát triển: {authorName}</span>
                        {editable ? (
                          inlineEdit(email || '', saveContactEmail, '', 'span', false, 'Email liên hệ')
                        ) : footerEmail ? (
                          <a href={sanitizeHref(footerEmail) || safeEmailHref}>{email || footerEmail}</a>
                        ) : <span />}
                      </footer>

                      {courseInfo && (
                        <div className="ff-contact-course">
                          {courseInfo.courseCode && <span>{courseInfo.courseCode}</span>}
                          {courseInfo.courseName && <span>{courseInfo.courseName}</span>}
                          {courseInfo.institution && <span>{courseInfo.institution}</span>}
                          {courseInfo.studentClass && <span>{courseInfo.studentClass}</span>}
                          {courseInfo.studentId && <span>{courseInfo.studentId}</span>}
                          {courseInfo.instructorName && <span>{courseInfo.instructorName}</span>}
                        </div>
                      )}
                    </div>
                  );
                }
              }
            };

            return (
              <m.section
                key={`${section.type}-${idx}`}
                id={isFirstOfType ? section.type : `ff-sec-${idx}`}
                data-ff-section-idx={idx}
                data-section-type={section.type}
                data-section-index={idx}
                data-section-motif={section.motif ?? 'none'}
                data-section-custom-background={section.backgroundColor ? 'true' : 'false'}
                data-section-custom-surface={section.surfaceColor ? 'true' : 'false'}
                data-section-custom-heading-color={section.headingColor ? 'true' : 'false'}
                data-section-custom-text-color={section.textColor ? 'true' : 'false'}
                initial={section.type === 'contact' && !prefersReducedMotion ? { opacity: 0.94, y: 96 } : false}
                animate={
                  section.type === 'contact' && visibleSectionIdx === idx
                    ? { opacity: 1, y: 0 }
                    : undefined
                }
                whileInView={section.type === 'contact' ? { opacity: 1, y: 0 } : undefined}
                viewport={{ once: true, amount: 0.01 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.82,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={sectionStyle}
                onClick={(e) => {
          if (editable && onSelectSection) {
                    e.stopPropagation();
                    onSelectSection(idx);
                  }
                }}
                onViewportEnter={() => {
                  if (!editable) setVisibleSectionIdx(idx);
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
              </m.section>
            );
          })}
        </main>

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
