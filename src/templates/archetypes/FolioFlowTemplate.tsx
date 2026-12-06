'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  ExternalLink,
  GraduationCap,
  List,
  Mail,
  MapPin,
  Pause,
  Phone,
  Play,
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
import { AvatarFrame } from '@/components/visual-primitives/AvatarFrame';
import { MediaFrame } from '@/components/visual-primitives/MediaFrame';
import { DecorationLayer } from '@/components/visual-primitives/DecorationLayer';
import { PortfolioReveal } from '@/components/motion/PortfolioMotionPrimitives';
import { MotionPreferenceProvider } from '@/components/motion/MotionPreferenceProvider';
import * as m from 'motion/react-m';
import { AssignmentDetailModal } from '@/templates/blocks/AssignmentDetailModal';
import { FolioFlowScrollStage } from './FolioFlowScrollStage';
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
  onRegenerateProjectImage,
  onSwitchProjectImageSource,
  generatingProjectId,
}: ArchetypeTemplateProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [modalProjects, setModalProjects] = useState<ProjectItem[]>([]);
  const [selectedProjectIndex, setSelectedProjectIndex] = useState<number>(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [visibleSectionIdx, setVisibleSectionIdx] = useState(0);
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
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

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const projectSpreads = Array.from(
      root.querySelectorAll<HTMLElement>('[data-ff-project-index]'),
    );
    if (projectSpreads.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const rawIndex = visible?.target.getAttribute('data-ff-project-index');
        const parsedIndex = rawIndex ? Number.parseInt(rawIndex, 10) : NaN;
        if (!Number.isNaN(parsedIndex)) setActiveProjectIndex(parsedIndex);
      },
      { threshold: [0.2, 0.45, 0.7] },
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

  const currentCounterIdx =
    editable && typeof activeSectionIndex === 'number' && activeSectionIndex >= 0
      ? activeSectionIndex
      : visibleSectionIdx;
  const projectCount = projSec?.projects.length ?? 0;
  const currentProjectNumber = projectCount
    ? Math.min(activeProjectIndex + 1, projectCount)
    : 0;

  const headingFontStack = getFontStack(theme.headingFont || 'Cormorant Garamond');
  const bodyFontStack = getFontStack(theme.bodyFont || 'Plus Jakarta Sans');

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
      const targetY = window.scrollY + rect.top - 72;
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
        .ff-marquee { animation: ffMarquee 32s linear infinite; }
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
        @media (min-width: 768px) {
          #hero { min-height: 1172px; }
          #hero .ff-hero-inner { min-height: 1172px; }
          #hero h1 { font-size: 216px; }
        }
        @media (min-width: 1440px) {
          #hero h1 { font-size: 216px; }
          [data-project-card] h3 { font-size: 58px; line-height: 1; }
        }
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
          .ff-spin, .ff-marquee, .ff-beat, .ff-hero-art { animation: none !important; }
        }
        .ff-persistent-chrome { position: fixed; inset: 0; z-index: 40; overflow: visible; pointer-events: none; }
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
        .ff-chrome-control:hover { background-color: color-mix(in srgb, currentColor 9%, transparent); }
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
          font-size: clamp(27px, 2.8vw, 38px);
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
        .ff-project-copy h2 {
          max-width: 720px;
          margin: 18px 0;
          font-family: var(--font-heading, var(--font-cormorant), Georgia, serif);
          font-size: clamp(46px, 5.6vw, 80px);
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
          .ff-project-detail { padding: 64px 18px; }
          .ff-project-detail-grid { gap: 32px; }
          .ff-project-copy h2 { font-size: clamp(42px, 12vw, 58px); }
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

        <header
          aria-label="Điều khiển FolioFlow"
          className="ff-persistent-chrome"
          data-testid="ff-persistent-chrome"
          style={{ color: isCreamPolarity(sections[currentCounterIdx]?.type) ? cobalt : cream }}
        >
          <a
            href="#hero"
            aria-label="Cuộn lên đầu trang"
            className="ff-chrome-monogram"
            data-testid="ff-monogram"
            onClick={(event) => {
              event.preventDefault();
              jumpToAnchor('hero', 0);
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
              onClick={() => setMotionPaused((paused) => !paused)}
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
              onClick={() => {
                const contactIdx = sections.findIndex((section) => section.type === 'contact');
                jumpToAnchor('contact', contactIdx >= 0 ? contactIdx : 0);
              }}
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
            style={{ backgroundColor: cobalt, color: cream }}
          >
            <div className="ff-marquee inline-block min-w-[200%] whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.28em]">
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
              `relative border-b transition-all duration-200 ${
                section.type === 'projects' ? '' : 'overflow-hidden'
              }`,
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
                    className={`ff-hero-inner relative z-10 mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 ${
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

                      <PortfolioReveal
                        className="max-w-full"
                        distance={36}
                        testId="folioflow-hero-reveal"
                      >
                        <h1
                          className={`ff-serif max-w-full [overflow-wrap:anywhere] text-[clamp(2.6rem,11vw,7.2rem)] italic ${
                            isSplitHero
                              ? 'ff-hero-title'
                              : 'max-w-5xl'
                          }`}
                        >
                          {section.headline}
                        </h1>
                      </PortfolioReveal>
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
                            className={`ff-hero-art ff-split-art relative mx-auto w-full max-w-[26rem] ${
                              splitImageOnLeft ? 'ff-image-left' : ''
                            }`}
                          >
                            <AvatarFrame
                              avatar={{
                                ...section.avatar,
                                url: heroAvatar,
                              }}
                              alt={section.fullName || displayName}
                              fullName={section.fullName || displayName}
                              primaryColor={resolvedText}
                              secondaryColor={theme.secondaryColor}
                              surfaceColor={resolvedSurface}
                              enableTilt={Boolean(theme.effects?.enableTilt)}
                              enableGlow={Boolean(theme.effects?.enableGlow)}
                              className="mx-auto"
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
                            <AvatarFrame
                              avatar={{
                                ...section.avatar,
                                url: heroAvatar,
                                frameStyle: 'circle',
                                aspectRatio: '1/1',
                              }}
                              alt={section.fullName || displayName}
                              fullName={section.fullName || displayName}
                              primaryColor={resolvedText}
                              secondaryColor={theme.secondaryColor}
                              surfaceColor={resolvedSurface}
                              enableTilt={Boolean(theme.effects?.enableTilt)}
                              enableGlow={Boolean(theme.effects?.enableGlow)}
                              className="relative z-10 h-36 w-36 sm:h-40 sm:w-40"
                            />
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
                                  <h2>{project.title}</h2>
                                </PortfolioReveal>
                                {project.chapterTitle && (
                                  <p className="ff-project-detail-meta">
                                    {project.chapterTitle}
                                    {project.exerciseNumber
                                      ? ` · ${project.exerciseNumber}`
                                      : ''}
                                  </p>
                                )}
                                <p>{project.summary}</p>
                                {project.assignmentBrief && (
                                  <p>{project.assignmentBrief}</p>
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
                  const reflectionCards = [
                    {
                      number: '01',
                      title: 'Trải nghiệm & cảm nhận',
                      body:
                        reflection?.experienceAndFeeling ||
                        section.subtitle ||
                        projSec?.projects[0]?.summary ||
                        'Mỗi dự án là một cơ hội để đặt câu hỏi, thử nghiệm và nhìn lại kết quả.',
                    },
                    {
                      number: '02',
                      title: 'Kiến thức & kỹ năng',
                      body:
                        reflection?.knowledgeAndSkills ||
                        Array.from(
                          new Set(projSec?.projects.flatMap((project) => project.tags) ?? []),
                        )
                          .slice(0, 5)
                          .join(' · ') ||
                        'Tư duy hệ thống, khả năng cộng tác và sự chủ động trong học hỏi.',
                    },
                    {
                      number: '03',
                      title: 'Tâm đắc & thách thức',
                      body:
                        reflection?.keyTakeawaysAndChallenges ||
                        conclusionConfig.cards[2]?.body ||
                        projSec?.projects.find((project) => project.keyTakeaways.length > 0)
                          ?.keyTakeaways.slice(0, 2)
                          .join(' ') ||
                        conclusionConfig.closingNote,
                    },
                  ];
                  const closingTitle =
                    section.thankYouTitle?.trim() || 'Cùng kiến tạo với sự rõ ràng.';
                  const authorName =
                    courseInfo?.studentName || profileOwner?.fullName || displayName;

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
                        <p className="ff-serif mt-3 text-4xl italic sm:text-6xl">
                          {section.title || 'Kết nối & Hợp tác'}
                        </p>
                        {section.subtitle && (
                          <p className="mx-auto mt-4 max-w-xl text-sm opacity-85 sm:text-base">
                            {section.subtitle}
                          </p>
                        )}

                        <div className="ff-reflection-grid mt-8 text-left">
                          {reflectionCards.map((card) => (
                            <article
                              key={card.number}
                              className="ff-reflection-card"
                              style={{ borderColor: resolvedBorder }}
                            >
                              <span>{card.number}</span>
                              <h3>{card.title}</h3>
                              <p>{card.body}</p>
                            </article>
                          ))}
                        </div>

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

                        <div className="mt-14">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] opacity-70">
                            {section.thankYouMessage || 'CẢM ƠN BẠN ĐÃ GHÉ THĂM'}
                          </p>
                          <h2 className="ff-contact-statement">{closingTitle}</h2>
                          <MotionPreferenceProvider>
                            <m.a
                              href={safeEmailHref || '#hero'}
                              whileHover={{ scale: 1.03 }}
                              transition={{
                                duration: 0.35,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="ff-contact-cta"
                            >
                              {email || 'Bắt đầu trò chuyện'}
                              <ArrowUpRight size={15} strokeWidth={1.5} />
                            </m.a>
                          </MotionPreferenceProvider>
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

                        <footer
                          className="ff-contact-footer"
                          style={{ borderColor: resolvedBorder }}
                        >
                          <span>
                            © {new Date().getFullYear()} {authorName}
                            {courseInfo?.institution
                              ? ` · ${courseInfo.institution}`
                              : ''}
                          </span>
                          {email && <a href={safeEmailHref}>{email}</a>}
                          {courseInfo?.courseCode && (
                            <span>
                              {courseInfo.courseCode}
                              {courseInfo.courseName
                                ? ` · ${courseInfo.courseName}`
                                : ''}
                            </span>
                          )}
                        </footer>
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
