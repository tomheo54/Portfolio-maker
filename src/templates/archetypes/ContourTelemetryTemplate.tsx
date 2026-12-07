'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Code2,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  Link2,
  Mail,
  MapPin,
  Menu,
  Phone,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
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
import { AvatarFrame } from '@/components/visual-primitives/AvatarFrame';
import { BackgroundIllustrationLayer } from '@/components/visual-primitives/BackgroundIllustrationLayer';
import { DecorationLayer } from '@/components/visual-primitives/DecorationLayer';
import { MediaFrame } from '@/components/visual-primitives/MediaFrame';
import { VisualEffectsLayer } from '@/components/visual-primitives/VisualEffectsLayer';
import { MotionPreferenceProvider } from '@/components/motion/MotionPreferenceProvider';
import {
  CONTOUR_EASE,
  ContourReveal,
  useNearestScrollContainer,
} from '@/components/motion/ContourTelemetryMotion';
import { AssignmentDetailModal } from '@/templates/blocks/AssignmentDetailModal';
import { getVisibleSkillCategories } from '@/templates/blocks/skills-visibility';
import { getFontStack } from './archetypeStyles';
import type { ArchetypeTemplateProps } from './TemplateShell';

const SECTION_LABELS: Record<PortfolioSection['type'], string> = {
  hero: 'Mở đầu',
  about: 'Giới thiệu',
  skills: 'Kỹ năng',
  experience: 'Kinh nghiệm',
  education: 'Học vấn',
  projects: 'Bài tập',
  contact: 'Liên hệ',
};

const REF03_PALETTE = {
  paper: '#EEF3F4',
  ink: '#0B1026',
  inkSoft: '#4B5575',
  teal: '#0A7A8C',
  yellow: '#FFD43B',
  rule: 'rgba(11, 16, 38, 0.14)',
  glass: 'rgba(245, 248, 249, 0.78)',
  surface: 'rgba(255, 255, 255, 0.56)',
  white: '#FFFFFF',
} as const;

function safeHref(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  if (value.startsWith('#')) return value;
  try {
    const url = new URL(value);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)
      ? value
      : undefined;
  } catch {
    return /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(value)
      ? `mailto:${value}`
      : undefined;
  }
}

function safeImageUrl(value?: string): string | undefined {
  const url = value?.trim();
  if (!url) return undefined;
  if (
    (url.startsWith('/') && !url.startsWith('//')) ||
    /^data:image\/[a-z0-9.+-]+(?:;|,)/i.test(url)
  ) {
    return url;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? url
      : undefined;
  } catch {
    return undefined;
  }
}

function TerrainLines({ dark = false }: { dark?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="ct-terrain"
      viewBox="0 0 1600 1000"
      preserveAspectRatio="xMidYMin slice"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        opacity={dark ? 0.14 : 0.085}
      >
        <path d="M-120 210C20 20 250 30 380 160s340 160 500 15 360-190 540-60 270 130 390 20" />
        <path d="M-110 255C40 70 245 75 370 200s345 155 510 20 360-175 525-50 275 125 395 25" />
        <path d="M-95 302C55 120 240 120 365 240s350 150 520 25 360-160 510-40 280 120 400 30" />
        <path d="M-80 350C70 170 235 165 360 280s355 145 530 30 355-140 495-30 285 115 405 35" />
        <path d="M-70 400C85 225 230 215 355 325s360 145 540 35 350-125 480-20 290 110 410 40" />
        <path d="M-55 455C100 280 225 265 350 370s365 145 550 40 345-110 465-10 295 105 415 45" />
        <path d="M-40 510C115 335 220 315 345 415s370 145 560 45 340-95 450 0 300 100 420 50" />
        <path d="M-25 565C130 390 215 365 340 460s375 145 570 50 335-80 435 10 305 95 425 55" />
        <path d="M-10 620C145 445 210 415 335 505s380 145 580 55 330-65 420 20 310 90 430 60" />
        <path d="M10 675C160 500 205 465 330 550s385 145 590 60 325-50 405 30 315 85 435 65" />
        <path d="M35 730C180 555 200 515 325 595s390 145 600 65 320-35 390 40 320 80 440 70" />
        <path d="M65 785C205 610 195 565 320 640s395 145 610 70 315-20 375 50 325 75 445 75" />
      </g>
    </svg>
  );
}

function CornerFrame({
  children,
  className = '',
  allFour = false,
}: {
  children: React.ReactNode;
  className?: string;
  allFour?: boolean;
}) {
  return (
    <div
      className={`ct-corners ${allFour ? 'ct-corners-4' : ''} ${className}`}
    >
      {allFour ? (
        <>
          <span aria-hidden="true" className="ct-corner-tr" />
          <span aria-hidden="true" className="ct-corner-bl" />
        </>
      ) : null}
      {children}
    </div>
  );
}

function SectionTitle({
  index,
  eyebrow,
  title,
  note,
}: {
  index: number;
  eyebrow: string;
  title: string;
  note?: string;
}) {
  return (
    <div className="ct-section-heading">
      <div className="min-w-0">
        <p className="ct-eyebrow">
          <span>{String(index).padStart(2, '0')}</span>
          <span aria-hidden="true" className="ct-eyebrow-line" />
          <span>{eyebrow}</span>
        </p>
        <h2>{title}</h2>
      </div>
      {note ? <p className="ct-section-note">{note}</p> : null}
    </div>
  );
}

function SkillTelemetryBar({
  level,
  root,
  reduceMotion,
}: {
  level: number;
  root: Element | null;
  reduceMotion: boolean | null;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const clamped = Math.max(0, Math.min(100, level));

  useEffect(() => {
    const node = barRef.current;
    if (!node || reduceMotion || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(node);
        }
      },
      { root, threshold: 0.2 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduceMotion, root]);

  return (
    <div ref={barRef} className="ct-skill-meter" aria-hidden="true">
      <m.div
        className="ct-skill-meter-fill"
        initial={reduceMotion ? false : { scaleX: 0 }}
        animate={reduceMotion || visible ? { scaleX: clamped / 100 } : { scaleX: 0 }}
        transition={{
          duration: reduceMotion ? 0 : 0.85,
          ease: CONTOUR_EASE,
        }}
      />
    </div>
  );
}

function ContourTelemetryContent({
  document: doc,
  editable = false,
  activeSectionIndex = null,
  onSelectSection,
  onRegenerateProjectImage,
  onSwitchProjectImageSource,
  generatingProjectId,
}: ArchetypeTemplateProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollContainer = useNearestScrollContainer(rootRef);
  const reduceMotion = useReducedMotion();
  const [activeSectionId, setActiveSectionId] = useState('hero');
  const [menuOpen, setMenuOpen] = useState(false);
  const [auraEnabled, setAuraEnabled] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  const { theme, sections, profileOwner } = doc;
  const hero = sections.find((section): section is HeroSection => section.type === 'hero');
  const about = sections.find((section): section is AboutSection => section.type === 'about');
  const skills = sections.find((section): section is SkillsSection => section.type === 'skills');
  const education = sections.find((section): section is EducationSection => section.type === 'education');
  const projects = sections.find((section): section is ProjectsSection => section.type === 'projects');
  const contact = sections.find((section): section is ContactSection => section.type === 'contact');

  const name = hero?.fullName || profileOwner?.fullName || doc.seo?.title || 'Portfolio';
  const role = hero?.roleTitle || profileOwner?.roleTitle || 'Portfolio Sinh Viên';
  const avatarUrl = safeImageUrl(hero?.avatar?.url || profileOwner?.avatarUrl);
  const showHeroAvatar = hero?.showAvatar !== false;
  const heroMediaLeft =
    hero?.layoutInverted === true || hero?.mediaPosition === 'left';

  const projectItems = projects?.projects ?? [];
  const projectCategories = useMemo(() => {
    const unique = Array.from(
      new Set(
        projectItems
          .map((item) => item.category?.trim())
          .filter((cat): cat is string => Boolean(cat)),
      ),
    );
    return unique.length > 1 ? ['Tất cả', ...unique] : [];
  }, [projectItems]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'Tất cả' || !projectCategories.includes(selectedCategory)) {
      return projectItems;
    }
    return projectItems.filter(
      (item) => item.category?.trim() === selectedCategory,
    );
  }, [projectCategories, projectItems, selectedCategory]);

  const visibleSkillCategories = useMemo(() => {
    const categories = skills ? getVisibleSkillCategories(skills) : [];
    return editable
      ? categories
      : categories.filter(
          ({ category }) => !/(\btools?\b|công cụ)/i.test(category.name),
        );
  }, [editable, skills]);

  const projectCount = projectItems.length;
  const skillCount = visibleSkillCategories.reduce(
    (count, { category }) => count + (category.skills?.length ?? 0),
    0,
  );
  const educationCount = education?.items?.length ?? 0;

  const primaryHeroCta = hero?.ctaButtons?.[0];
  const projectsSectionIndex = projects ? sections.indexOf(projects) : -1;

  // Override rule: enforce ref-03 palette & Bricolage Grotesque + Onest
  const headingFont =
    'var(--font-bricolage), "Bricolage Grotesque", var(--font-body), sans-serif';
  const bodyFont =
    'var(--font-onest), "Onest", var(--font-body), "Be Vietnam Pro", system-ui, sans-serif';

  const rootStyle = {
    '--ct-paper': REF03_PALETTE.paper,
    '--ct-ink': REF03_PALETTE.ink,
    '--ct-muted': REF03_PALETTE.inkSoft,
    '--ct-teal': REF03_PALETTE.teal,
    '--ct-yellow': REF03_PALETTE.yellow,
    '--ct-rule': REF03_PALETTE.rule,
    '--ct-dark': REF03_PALETTE.ink,
    '--ct-glass': REF03_PALETTE.glass,
    '--ct-surface': REF03_PALETTE.surface,
    '--ct-heading-font': headingFont,
    '--ct-body-font': bodyFont,
  } as React.CSSProperties;

  const firstSectionIds = useMemo(() => {
    const seen = new Set<PortfolioSection['type']>();
    return sections.map((section, index) => {
      if (!seen.has(section.type)) {
        seen.add(section.type);
        return section.type;
      }
      return `ct-section-${index}`;
    });
  }, [sections]);

  const projectsSectionId =
    projectsSectionIndex >= 0 ? firstSectionIds[projectsSectionIndex] : 'projects';
  const primaryHeroHref = safeHref(primaryHeroCta?.href);
  const primaryHeroAnchor = primaryHeroHref?.startsWith('#')
    ? primaryHeroHref.slice(1)
    : undefined;
  const primaryHeroSectionIndex = primaryHeroAnchor
    ? sections.findIndex(
        (section, index) =>
          firstSectionIds[index] === primaryHeroAnchor ||
          section.type === primaryHeroAnchor,
      )
    : projectsSectionIndex;
  const primaryHeroTargetId =
    primaryHeroSectionIndex >= 0
      ? firstSectionIds[primaryHeroSectionIndex]
      : projectsSectionId;

  const navItems = useMemo(() => {
    const seen = new Set<string>();
    return sections.flatMap((section, index) => {
      if (section.type === 'hero' || section.type === 'contact') return [];
      if (
        (section.type === 'education' || section.type === 'experience') &&
        !section.items?.length
      ) {
        return [];
      }
      if (section.type === 'skills' && visibleSkillCategories.length === 0) {
        return [];
      }
      const label = SECTION_LABELS[section.type];
      if (seen.has(label)) return [];
      seen.add(label);
      return [{ id: firstSectionIds[index], label, index }];
    });
  }, [firstSectionIds, sections, visibleSkillCategories.length]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const nodes = Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>('[data-ct-observed-section]') ??
        [],
    );
    if (!nodes.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const id = current?.target.getAttribute('data-ct-observed-section');
        if (id) setActiveSectionId(id);
      },
      {
        root: scrollContainer,
        threshold: [0.12, 0.35, 0.6],
        rootMargin: '-12% 0px -35% 0px',
      },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [scrollContainer, sections.length]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const scrollToSection = (id: string, index?: number) => {
    setMenuOpen(false);
    if (editable && typeof index === 'number') onSelectSection?.(index);
    const target = window.document.getElementById(id);
    if (!target) return;
    const behavior: ScrollBehavior = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
      ? 'auto'
      : 'smooth';
    if (scrollContainer) {
      const top =
        scrollContainer.scrollTop +
        target.getBoundingClientRect().top -
        scrollContainer.getBoundingClientRect().top -
        76;
      scrollContainer.scrollTo({ top: Math.max(0, top), behavior });
    } else {
      window.scrollTo({
        top: Math.max(0, window.scrollY + target.getBoundingClientRect().top - 76),
        behavior,
      });
    }
  };

  const openProject = (project: ProjectItem) => setSelectedProject(project);
  const openProjectIndex = selectedProject
    ? Math.max(
        0,
        projectItems.findIndex((project) => project.id === selectedProject.id),
      )
    : 0;

  const sectionClick = (event: React.MouseEvent, index: number) => {
    if (!editable) return;
    event.stopPropagation();
    onSelectSection?.(index);
  };

  const nameWords = useMemo(() => {
    const tokens = name.trim().split(/\s+/).filter(Boolean);
    if (tokens.length <= 1) return [name];
    if (tokens.length === 2) return tokens;
    const splitAt = Math.ceil(tokens.length / 2);
    return [tokens.slice(0, splitAt).join(' '), tokens.slice(splitAt).join(' ')];
  }, [name]);

  const isLongHeroName = name.trim().length > 15;
  const heroMetaEntries = useMemo(() => {
    const items: Array<{ icon: 'pin' | 'edu' | 'code'; text: string }> = [];
    if (about?.contactInfo?.location) {
      items.push({ icon: 'pin', text: about.contactInfo.location });
    }
    items.push({ icon: 'edu', text: role });
    const tagsText = hero?.quickTags?.filter(Boolean).slice(0, 3).join(' · ');
    if (tagsText) {
      items.push({ icon: 'code', text: tagsText });
    }
    return items;
  }, [about?.contactInfo?.location, hero?.quickTags, role]);

  return (
    <div
      ref={rootRef}
      className="theme-contour-telemetry ct-root relative isolate min-h-screen w-full overflow-x-clip antialiased"
      style={rootStyle}
      data-effect-tilt={theme.effects?.enableTilt ? 'enabled' : 'disabled'}
      data-effect-glow={theme.effects?.enableGlow ? 'enabled' : 'disabled'}
      data-effect-parallax={theme.effects?.enableParallax ? 'enabled' : 'disabled'}
      data-effect-float={theme.effects?.enableFloat ? 'enabled' : 'disabled'}
      data-effect-sparkles={theme.effects?.enableSparkles ? 'enabled' : 'disabled'}
    >
      <style jsx global>{`
        .public-portfolio-print-root:has(.theme-contour-telemetry)
          [data-testid='public-portfolio-section-navigation'] {
          display: none !important;
        }
        .ct-root {
          color: var(--ct-ink);
          background-color: var(--ct-paper);
          background-image:
            linear-gradient(to right, rgba(11, 16, 38, 0.042) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(11, 16, 38, 0.042) 1px, transparent 1px);
          background-size: 96px 96px;
          font-family: var(--ct-body-font);
          font-size: 17px;
          line-height: 1.6;
        }
        .ct-root * {
          box-sizing: border-box;
        }
        .ct-terrain {
          position: absolute;
          inset: 0;
          z-index: -1;
          width: 100%;
          height: 100%;
          color: var(--ct-ink);
          pointer-events: none;
        }
        .ct-wrap {
          width: min(100% - 2rem, 1280px);
          margin-inline: auto;
        }
        .ct-display {
          font-family: var(--ct-heading-font);
          font-weight: 800;
          letter-spacing: -0.01em;
          line-height: 0.84;
          text-transform: uppercase;
        }
        .ct-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 0.7rem;
          color: var(--ct-teal);
          font-family: var(--ct-body-font);
          font-size: 13px;
          font-weight: 500;
          letter-spacing: 0.06em;
          line-height: 1.5;
          text-transform: uppercase;
        }
        .ct-eyebrow-line {
          display: inline-block;
          width: 2rem;
          height: 1px;
          background: currentColor;
        }

        /* Floating Glass Pill Chrome (Spec §4) */
        .ct-nav-wrap {
          position: sticky;
          top: 1rem;
          z-index: 40;
          display: flex;
          justify-content: center;
          padding: 0 1rem;
          pointer-events: none;
        }
        .ct-nav {
          position: relative;
          pointer-events: auto;
          display: flex;
          align-items: center;
          gap: 0.25rem;
          max-width: 100%;
          min-height: 52px;
          padding: 0.34rem 0.42rem 0.34rem 0.9rem;
          border: 1px solid rgba(255, 255, 255, 0.85);
          border-radius: 9999px;
          background: rgba(245, 248, 249, 0.78);
          box-shadow:
            0 14px 34px rgba(11, 16, 38, 0.08),
            inset 0 1px 0 rgba(255, 255, 255, 0.92);
          backdrop-filter: blur(18px) saturate(1.7);
          -webkit-backdrop-filter: blur(18px) saturate(1.7);
        }
        .ct-brand {
          max-width: min(36vw, 13.5rem);
          overflow: hidden;
          padding: 0.45rem 0.65rem 0.45rem 0.25rem;
          color: var(--ct-ink);
          font-family: var(--ct-heading-font);
          font-size: 17px;
          font-weight: 800;
          letter-spacing: 0.01em;
          line-height: 1;
          text-overflow: ellipsis;
          text-transform: uppercase;
          white-space: nowrap;
        }
        .ct-nav-desktop {
          display: flex;
          align-items: center;
          gap: 0.15rem;
        }
        .ct-nav-link {
          position: relative;
          display: inline-flex;
          align-items: center;
          border-radius: 9999px;
          padding: 0.56rem 0.86rem;
          color: var(--ct-ink);
          font-family: var(--ct-body-font);
          font-size: 14.5px;
          font-weight: 400;
          line-height: 1.2;
          white-space: nowrap;
          transition: color 0.22s ease;
        }
        .ct-nav-link:hover {
          color: var(--ct-teal);
        }
        .ct-nav-pill-bg {
          position: absolute;
          inset: 0;
          z-index: -1;
          border-radius: 9999px;
          background: rgba(11, 16, 38, 0.07);
        }
        .ct-nav-contact {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          gap: 0.38rem;
          margin-left: 0.25rem;
          border-radius: 9999px;
          padding: 0.62rem 1.05rem;
          background: var(--ct-ink);
          color: #ffffff;
          font-family: var(--ct-body-font);
          font-size: 14.5px;
          font-weight: 500;
          line-height: 1.2;
          white-space: nowrap;
          transition:
            transform 0.25s cubic-bezier(0.16, 1, 0.3, 1),
            background-color 0.25s ease;
        }
        .ct-nav-contact:hover {
          transform: translateY(-1px);
          background: var(--ct-teal);
        }
        .ct-mobile-nav {
          display: none;
        }

        /* Hero Section (Spec §3, §5, §6 + view_00.png) */
        .ct-hero {
          position: relative;
          display: grid;
          align-items: center;
          min-height: calc(100svh - 4.5rem);
          padding: clamp(2.5rem, 5vw, 4.25rem) 0 clamp(2.5rem, 4vw, 3.5rem);
        }
        .ct-hero-grid {
          display: grid;
          grid-template-columns:
            minmax(0, 1.04fr)
            minmax(260px, 0.92fr)
            minmax(230px, 0.72fr);
          align-items: center;
          gap: clamp(1.5rem, 3.2vw, 3.5rem);
        }
        .ct-hero-grid[data-no-avatar='true'] {
          grid-template-columns: minmax(0, 1.3fr) minmax(260px, 0.85fr);
        }
        .ct-hero-copy {
          position: relative;
          z-index: 2;
          min-width: 0;
        }
        .ct-hero-copy[data-inverted='true'] {
          order: 2;
        }
        .ct-portrait-wrap[data-inverted='true'] {
          order: 1;
        }
        .ct-hud[data-inverted='true'] {
          order: 3;
        }
        .ct-hero-kicker {
          margin: 0 0 1rem;
          color: var(--ct-teal);
          font-family: var(--ct-body-font);
          font-size: 13px;
          font-weight: 500;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }
        .ct-hero-name {
          margin: 0;
          color: var(--ct-ink);
          font-size: clamp(3.3rem, 8.4vw, 7.56rem);
          line-height: 0.84;
          letter-spacing: -0.01em;
          overflow-wrap: break-word;
          word-break: break-word;
        }
        .ct-hero-name[data-long-name='true'] {
          font-size: clamp(2.65rem, 5.2vw, 5.25rem);
          line-height: 0.9;
        }
        .ct-hero-meta {
          display: grid;
          gap: 0.72rem;
          margin: 2rem 0 0;
          padding: 0;
          list-style: none;
        }
        .ct-meta-line {
          display: flex;
          align-items: flex-start;
          gap: 0.68rem;
          color: var(--ct-ink);
          font-family: var(--ct-body-font);
          font-size: 13px;
          font-weight: 400;
          letter-spacing: 0.05em;
          line-height: 1.55;
          text-transform: uppercase;
        }
        .ct-meta-line svg {
          flex: 0 0 auto;
          margin-top: 0.14rem;
          color: var(--ct-teal);
        }

        /* Portrait + Aura + Orbit */
        .ct-portrait-wrap {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 0;
        }
        .ct-portrait {
          position: relative;
          width: min(100%, 400px);
          aspect-ratio: 0.77;
        }
        .ct-portrait .ct-portrait-image {
          position: relative;
          z-index: 2;
          width: 100%;
          height: 100%;
          overflow: hidden;
          clip-path: polygon(
            10px 0,
            100% 0,
            100% calc(100% - 14px),
            calc(100% - 14px) 100%,
            0 100%,
            0 10px
          );
          filter: drop-shadow(0 28px 40px rgba(11, 16, 38, 0.14));
        }
        .ct-portrait .ct-portrait-image > div {
          width: 100%;
          height: 100%;
        }
        .ct-portrait img {
          object-position: center top;
        }
        @keyframes ctAuraBreathe {
          0%,
          100% {
            transform: scale(0.96) rotate(-10deg);
          }
          50% {
            transform: scale(1.04) rotate(-6deg);
          }
        }
        @keyframes ctAuraOrbit {
          to {
            transform: rotate(360deg);
          }
        }
        .ct-aura {
          position: absolute;
          inset: 5% -12% 3%;
          z-index: 0;
          border: 1px solid color-mix(in srgb, var(--ct-teal) 28%, transparent);
          border-radius: 48% 52% 43% 57%;
          background: radial-gradient(
            circle at 50% 42%,
            color-mix(in srgb, var(--ct-teal) 12%, transparent),
            transparent 70%
          );
          filter: blur(0.6px);
          transition:
            opacity 0.35s ease,
            transform 0.7s cubic-bezier(0.16, 1, 0.3, 1);
          animation: ctAuraBreathe 5.5s ease-in-out infinite;
          pointer-events: none;
        }
        .ct-aura::before,
        .ct-aura::after {
          position: absolute;
          inset: 7%;
          border: 1px solid color-mix(in srgb, var(--ct-teal) 18%, transparent);
          border-radius: 52% 48% 58% 42%;
          content: '';
        }
        .ct-aura::after {
          inset: 14%;
          transform: rotate(22deg);
        }
        .ct-aura[data-enabled='false'] {
          opacity: 0;
          transform: scale(0.9) rotate(0);
          animation: none;
        }
        .ct-aura-orbit {
          position: absolute;
          inset: 2% -17%;
          z-index: 1;
          border: 1px dashed color-mix(in srgb, var(--ct-teal) 28%, transparent);
          border-radius: 50%;
          pointer-events: none;
          animation: ctAuraOrbit 36s linear infinite;
        }
        .ct-aura-orbit::after {
          position: absolute;
          top: 11%;
          right: 11%;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--ct-yellow);
          box-shadow: 0 0 0 3px rgba(255, 212, 59, 0.22);
          content: '';
        }

        /* Corner L-Brackets (2-corner & 4-corner) */
        .ct-corners {
          position: relative;
        }
        .ct-corners::before,
        .ct-corners::after {
          position: absolute;
          top: 0;
          left: 0;
          z-index: 2;
          width: 12px;
          height: 12px;
          border-top: 1px solid currentColor;
          border-left: 1px solid currentColor;
          content: '';
          pointer-events: none;
        }
        .ct-corners::after {
          top: auto;
          right: 0;
          bottom: 0;
          left: auto;
          border-top: 0;
          border-left: 0;
          border-right: 1px solid currentColor;
          border-bottom: 1px solid currentColor;
        }
        .ct-corner-tr,
        .ct-corner-bl {
          position: absolute;
          z-index: 2;
          width: 12px;
          height: 12px;
          pointer-events: none;
        }
        .ct-corner-tr {
          top: 0;
          right: 0;
          border-top: 1px solid currentColor;
          border-right: 1px solid currentColor;
        }
        .ct-corner-bl {
          bottom: 0;
          left: 0;
          border-bottom: 1px solid currentColor;
          border-left: 1px solid currentColor;
        }

        /* HUD Telemetry Panels */
        .ct-hud {
          position: relative;
          z-index: 2;
          display: grid;
          gap: 1.1rem;
          min-width: 0;
        }
        .ct-hud-panel {
          position: relative;
          padding: 1.05rem;
          background: rgba(238, 243, 244, 0.55);
          backdrop-filter: blur(8px);
        }
        .ct-hud-label {
          margin: 0;
          color: var(--ct-teal);
          font-family: var(--ct-body-font);
          font-size: 12px;
          font-weight: 500;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .ct-hud-value {
          margin: 0.45rem 0 0;
          color: var(--ct-ink);
          font-family: var(--ct-heading-font);
          font-size: 1.15rem;
          font-weight: 700;
          line-height: 1.16;
          text-transform: uppercase;
          overflow-wrap: anywhere;
        }
        .ct-hud-detail {
          margin: 0.25rem 0 0;
          color: var(--ct-muted);
          font-size: 13px;
          line-height: 1.45;
        }
        .ct-sparkline {
          display: block;
          width: 100%;
          height: 2rem;
          margin-top: 0.45rem;
          overflow: visible;
        }
        .ct-glance {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0.5rem;
          margin-top: 0.7rem;
        }
        .ct-glance span {
          display: block;
          color: var(--ct-muted);
          font-size: 11px;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }
        .ct-glance strong {
          display: block;
          margin-top: 0.2rem;
          color: var(--ct-ink);
          font-family: var(--ct-heading-font);
          font-size: 1.7rem;
          font-weight: 800;
          line-height: 1;
          font-variant-numeric: tabular-nums;
        }

        /* Hero Bottom Bar */
        .ct-hero-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          margin-top: clamp(1.5rem, 3vw, 2.5rem);
        }
        .ct-aura-toggle {
          display: inline-flex;
          align-items: center;
          gap: 0.8rem;
          border: 0;
          padding: 0.25rem 0;
          background: transparent;
          color: var(--ct-ink);
          cursor: pointer;
          text-align: left;
        }
        .ct-aura-toggle-icon {
          display: grid;
          width: 2.75rem;
          height: 2.75rem;
          place-items: center;
          border: 1px solid var(--ct-ink);
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.45);
          transition:
            background-color 0.22s ease,
            color 0.22s ease,
            border-color 0.22s ease;
        }
        .ct-aura-toggle:hover .ct-aura-toggle-icon {
          background: var(--ct-ink);
          color: #ffffff;
        }
        .ct-aura-toggle span:last-child {
          display: grid;
          gap: 0.08rem;
          font-family: var(--ct-body-font);
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }
        .ct-aura-toggle small {
          color: var(--ct-muted);
          font-size: 12px;
          font-weight: 400;
          letter-spacing: 0;
          text-transform: none;
        }
        .ct-outline-cta {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          gap: 0.65rem;
          border: 1px solid var(--ct-teal);
          padding: 0.92rem 1.25rem;
          color: var(--ct-teal);
          background: rgba(255, 255, 255, 0.35);
          font-family: var(--ct-body-font);
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.07em;
          text-decoration: none;
          text-transform: uppercase;
          clip-path: polygon(
            0 0,
            100% 0,
            100% calc(100% - 10px),
            calc(100% - 10px) 100%,
            0 100%
          );
          transition:
            background-color 0.24s ease,
            color 0.24s ease,
            transform 0.24s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .ct-outline-cta:hover {
          background: var(--ct-teal);
          color: #ffffff;
          transform: translateY(-2px);
        }
        @keyframes ctBurnSheen {
          from {
            left: -40%;
          }
          to {
            left: 115%;
          }
        }
        .ct-sheen-btn {
          position: relative;
          overflow: hidden;
        }
        .ct-sheen-btn::after {
          position: absolute;
          top: 0;
          left: -40%;
          width: 32%;
          height: 100%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.32),
            transparent
          );
          transform: skewX(-18deg);
          pointer-events: none;
          content: '';
        }
        .ct-sheen-btn:hover::after {
          animation: ctBurnSheen 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        /* Shared Sections & Headings */
        .ct-section {
          position: relative;
          isolation: isolate;
          padding: clamp(4.5rem, 8.5vw, 7.5rem) 0;
          border-top: 1px solid var(--ct-rule);
        }
        .ct-section.ct-dark {
          color: #eef3f4;
          background: var(--ct-ink);
          border-top-color: rgba(238, 243, 244, 0.16);
        }
        .ct-section.ct-dark .ct-terrain {
          color: #eef3f4;
        }
        .ct-section[data-selected='true'] {
          outline: 2px solid var(--ct-yellow);
          outline-offset: -2px;
        }
        .ct-section-inner {
          position: relative;
          z-index: 1;
          width: min(100% - 2rem, 1280px);
          margin-inline: auto;
        }
        .ct-section-heading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 2rem;
          margin-bottom: clamp(2.25rem, 4.5vw, 4rem);
        }
        .ct-section-heading h2 {
          max-width: 14ch;
          margin: 0.55rem 0 0;
          font-family: var(--ct-heading-font);
          font-size: clamp(2.9rem, 7.8vw, 7.2rem);
          font-weight: 800;
          letter-spacing: -0.015em;
          line-height: 0.86;
          text-transform: uppercase;
          overflow-wrap: break-word;
        }
        .ct-section-note {
          max-width: 22rem;
          margin: 0;
          padding-bottom: 0.35rem;
          color: var(--ct-muted);
          font-size: 14px;
          line-height: 1.55;
          text-align: right;
        }
        .ct-dark .ct-section-note {
          color: #aeb8d0;
        }

        /* About Dossier Stage (view_02.png) */
        .ct-about-stage {
          padding: clamp(1.5rem, 3.2vw, 2.75rem);
          border: 1px solid var(--ct-rule);
          background: rgba(255, 255, 255, 0.52);
          backdrop-filter: blur(12px);
        }
        .ct-about-grid {
          display: grid;
          grid-template-columns: minmax(260px, 0.88fr) minmax(0, 1.12fr);
          gap: clamp(1.75rem, 4vw, 3.75rem);
          align-items: center;
        }
        .ct-about-grid[data-no-media='true'],
        .ct-about-grid[data-media-pos='top'],
        .ct-about-grid[data-media-pos='bottom'] {
          grid-template-columns: minmax(0, 1fr);
        }
        .ct-about-media-col {
          position: relative;
          min-width: 0;
        }
        .ct-about-media-col[data-order='second'] {
          order: 2;
        }
        .ct-about-copy-col {
          min-width: 0;
        }
        .ct-about-copy-col[data-order='first'] {
          order: 1;
        }
        .ct-about-frame {
          position: relative;
          aspect-ratio: 4 / 3;
          overflow: hidden;
          background: rgba(10, 122, 140, 0.08);
          clip-path: polygon(
            12px 0,
            100% 0,
            100% calc(100% - 12px),
            calc(100% - 12px) 100%,
            0 100%,
            0 12px
          );
        }
        .ct-about-frame > div {
          width: 100%;
          height: 100%;
        }
        .ct-yellow-badge {
          position: absolute;
          top: 0.85rem;
          right: 0.85rem;
          z-index: 3;
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.38rem 0.72rem;
          background: var(--ct-yellow);
          color: var(--ct-ink);
          font-family: var(--ct-body-font);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          clip-path: polygon(
            6px 0,
            100% 0,
            100% calc(100% - 6px),
            calc(100% - 6px) 100%,
            0 100%,
            0 6px
          );
        }
        .ct-about-title {
          margin: 0.45rem 0 0;
          color: var(--ct-ink);
          font-family: var(--ct-heading-font);
          font-size: clamp(2rem, 4.2vw, 3.35rem);
          font-weight: 800;
          letter-spacing: -0.01em;
          line-height: 0.94;
          text-transform: uppercase;
          overflow-wrap: anywhere;
        }
        .ct-about-subtitle {
          margin: 0.4rem 0 0;
          color: var(--ct-teal);
          font-family: var(--ct-heading-font);
          font-size: clamp(1.15rem, 2vw, 1.55rem);
          font-weight: 700;
          letter-spacing: -0.005em;
          text-transform: uppercase;
        }
        .ct-body-copy {
          margin: 1.1rem 0 0;
          color: var(--ct-muted);
          font-family: var(--ct-body-font);
          font-size: 17px;
          line-height: 1.65;
        }
        .ct-inf-goals {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1rem;
          margin-top: 1.25rem;
        }
        .ct-inf-goal-box {
          padding: 0.75rem 0.9rem;
          border-left: 2px solid var(--ct-teal);
          background: rgba(238, 243, 244, 0.72);
        }
        .ct-inf-goal-box span {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          color: var(--ct-teal);
          font-size: 11.5px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .ct-inf-goal-box p {
          margin: 0.35rem 0 0;
          color: var(--ct-ink);
          font-size: 14.5px;
          line-height: 1.55;
        }
        .ct-highlight-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
          gap: 1rem;
          margin-top: 1.35rem;
          padding: 0.95rem 0;
          border-top: 1px solid var(--ct-rule);
          border-bottom: 1px solid var(--ct-rule);
        }
        .ct-highlight-cell {
          min-width: 0;
        }
        .ct-highlight-cell span {
          display: block;
          color: var(--ct-muted);
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .ct-highlight-cell strong {
          display: block;
          margin-top: 0.25rem;
          color: var(--ct-ink);
          font-family: var(--ct-body-font);
          font-size: 15px;
          font-weight: 600;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }
        .ct-contact-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-top: 1.15rem;
        }
        .ct-contact-chip {
          display: inline-flex;
          align-items: center;
          gap: 0.42rem;
          max-width: 100%;
          border: 1px solid var(--ct-rule);
          padding: 0.42rem 0.72rem;
          background: rgba(255, 255, 255, 0.55);
          color: var(--ct-muted);
          font-size: 12px;
          font-weight: 500;
          letter-spacing: 0.04em;
          text-decoration: none;
          overflow-wrap: anywhere;
          transition:
            border-color 0.2s ease,
            color 0.2s ease;
        }
        a.ct-contact-chip:hover {
          border-color: var(--ct-teal);
          color: var(--ct-teal);
        }
        .ct-solid-cta {
          display: inline-flex;
          align-items: center;
          gap: 0.55rem;
          border: 0;
          padding: 0.86rem 1.25rem;
          background: var(--ct-teal);
          color: #ffffff;
          cursor: pointer;
          font-family: var(--ct-body-font);
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.07em;
          text-decoration: none;
          text-transform: uppercase;
          clip-path: polygon(
            0 0,
            100% 0,
            100% calc(100% - 9px),
            calc(100% - 9px) 100%,
            0 100%
          );
          transition:
            transform 0.24s cubic-bezier(0.16, 1, 0.3, 1),
            background-color 0.22s ease;
        }
        .ct-solid-cta:hover {
          background: var(--ct-ink);
          transform: translateY(-2px);
        }

        /* Skills Section */
        .ct-skill-grid {
          display: grid;
          gap: 1.25rem;
        }
        .ct-skill-panel {
          position: relative;
          display: flex;
          flex-direction: column;
          min-width: 0;
          height: 100%;
          padding: 1.4rem 1.35rem 1.5rem;
          border: 1px solid var(--ct-rule);
          border-top: 2px solid var(--ct-ink);
          background: rgba(255, 255, 255, 0.54);
          backdrop-filter: blur(10px);
          transition:
            border-top-color 0.25s ease,
            background-color 0.25s ease;
        }
        .ct-skill-panel:hover {
          border-top-color: var(--ct-teal);
          background: rgba(255, 255, 255, 0.78);
        }
        .ct-skill-panel-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          margin-bottom: 0.9rem;
        }
        .ct-skill-index-badge {
          display: inline-flex;
          align-items: center;
          padding: 0.28rem 0.62rem;
          background: var(--ct-yellow);
          color: var(--ct-ink);
          font-family: var(--ct-body-font);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          clip-path: polygon(
            5px 0,
            100% 0,
            100% calc(100% - 5px),
            calc(100% - 5px) 100%,
            0 100%,
            0 5px
          );
        }
        .ct-skill-panel h3 {
          margin: 0 0 1.1rem;
          color: var(--ct-ink);
          font-family: var(--ct-heading-font);
          font-size: clamp(1.45rem, 2.2vw, 1.95rem);
          font-weight: 800;
          letter-spacing: -0.01em;
          line-height: 1.05;
          text-transform: uppercase;
          overflow-wrap: anywhere;
        }
        .ct-skill-list {
          display: grid;
          gap: 0.78rem;
        }
        .ct-skill-item {
          padding-bottom: 0.68rem;
          border-bottom: 1px solid rgba(11, 16, 38, 0.09);
        }
        .ct-skill-item:last-child {
          padding-bottom: 0;
          border-bottom: 0;
        }
        .ct-skill-row {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 0.65rem;
          color: var(--ct-ink);
          font-size: 15px;
          line-height: 1.48;
        }
        .ct-skill-row-left {
          display: flex;
          align-items: flex-start;
          gap: 0.55rem;
          min-width: 0;
        }
        .ct-skill-row-left svg {
          flex: 0 0 auto;
          margin-top: 0.2rem;
          color: var(--ct-teal);
        }
        .ct-skill-level-num {
          flex: 0 0 auto;
          color: var(--ct-muted);
          font-size: 12px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .ct-skill-meter {
          width: 100%;
          height: 2px;
          margin-top: 0.45rem;
          overflow: hidden;
          background: rgba(11, 16, 38, 0.09);
        }
        .ct-skill-meter-fill {
          width: 100%;
          height: 100%;
          background: var(--ct-teal);
          transform-origin: left center;
        }

        /* Education & Experience Timeline */
        .ct-timeline {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1.25rem;
        }
        .ct-timeline-card {
          min-width: 0;
          height: 100%;
          padding: 1.5rem 1.4rem;
          border: 1px solid var(--ct-rule);
          border-top: 2px solid var(--ct-ink);
          background: rgba(255, 255, 255, 0.52);
          backdrop-filter: blur(8px);
          transition: border-top-color 0.22s ease;
        }
        .ct-timeline-card:hover {
          border-top-color: var(--ct-teal);
        }
        .ct-timeline-period {
          display: inline-block;
          color: var(--ct-teal);
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }
        .ct-timeline-card h3 {
          margin: 0.65rem 0 0.3rem;
          color: var(--ct-ink);
          font-family: var(--ct-heading-font);
          font-size: clamp(1.5rem, 2.7vw, 2.2rem);
          font-weight: 800;
          line-height: 1.04;
          text-transform: uppercase;
          overflow-wrap: anywhere;
        }
        .ct-timeline-org {
          display: block;
          color: var(--ct-muted);
          font-size: 15px;
          font-weight: 500;
        }
        .ct-timeline-card p {
          margin: 0.7rem 0 0;
          color: var(--ct-muted);
          font-size: 15px;
          line-height: 1.6;
        }
        .ct-timeline-list {
          display: grid;
          gap: 0.45rem;
          margin: 0.85rem 0 0;
          padding: 0;
          list-style: none;
        }
        .ct-timeline-list li {
          display: flex;
          align-items: flex-start;
          gap: 0.5rem;
          color: var(--ct-ink);
          font-size: 14.5px;
          line-height: 1.5;
        }
        .ct-timeline-list svg {
          flex: 0 0 auto;
          margin-top: 0.22rem;
          color: var(--ct-teal);
        }

        /* Projects Showcase (view_05.png + view_08.png + Spec §6) */
        .ct-project-filter-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.45rem;
          margin-bottom: clamp(2rem, 3.5vw, 3rem);
          padding: 0.45rem;
          border: 1px solid var(--ct-rule);
          background: rgba(255, 255, 255, 0.5);
          backdrop-filter: blur(10px);
          width: fit-content;
          max-width: 100%;
        }
        .ct-project-filter-btn {
          position: relative;
          z-index: 1;
          padding: 0.48rem 0.9rem;
          border: 0;
          background: transparent;
          color: var(--ct-muted);
          cursor: pointer;
          font-family: var(--ct-body-font);
          font-size: 13px;
          font-weight: 500;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          transition: color 0.2s ease;
        }
        .ct-project-filter-btn[data-active='true'] {
          color: #ffffff;
        }
        .ct-project-filter-pill {
          position: absolute;
          inset: 0;
          z-index: -1;
          background: var(--ct-ink);
          clip-path: polygon(
            6px 0,
            100% 0,
            100% calc(100% - 6px),
            calc(100% - 6px) 100%,
            0 100%,
            0 6px
          );
        }

        /* Alternating Telemetry Feature Spreads (view_08.png) + Gallery Rhythm (view_05.png) */
        .ct-project-stack {
          display: grid;
          gap: clamp(2.5rem, 5vw, 4.5rem);
        }
        .ct-project-spread {
          display: grid;
          grid-template-columns: minmax(280px, 1.02fr) minmax(0, 1fr);
          gap: clamp(1.75rem, 4.5vw, 4rem);
          align-items: center;
          padding-top: clamp(2rem, 4vw, 3rem);
          border-top: 1px solid var(--ct-rule);
        }
        .ct-project-spread:first-child {
          padding-top: 0;
          border-top: 0;
        }
        .ct-project-spread[data-has-media='false'],
        .ct-project-spread[data-media-pos='top'],
        .ct-project-spread[data-media-pos='bottom'] {
          grid-template-columns: minmax(0, 1fr);
        }
        .ct-project-media-col {
          position: relative;
          min-width: 0;
        }
        .ct-project-media-col[data-order='second'] {
          order: 2;
        }
        .ct-project-details-col {
          min-width: 0;
        }
        .ct-project-details-col[data-order='first'] {
          order: 1;
        }
        .ct-project-media-box {
          position: relative;
          aspect-ratio: 16 / 11;
          overflow: hidden;
          background: rgba(10, 122, 140, 0.08);
          clip-path: polygon(
            12px 0,
            100% 0,
            100% calc(100% - 14px),
            calc(100% - 14px) 100%,
            0 100%,
            0 12px
          );
          transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .ct-project-spread:hover .ct-project-media-box {
          transform: translateY(-4px);
        }
        .ct-project-media-box > div,
        .ct-project-media-box img {
          width: 100%;
          height: 100%;
        }
        .ct-project-media-box img {
          object-fit: cover;
        }
        .ct-project-status-pill {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          margin-bottom: 0.75rem;
          padding: 0.34rem 0.78rem;
          border-radius: 9999px;
          background: var(--ct-ink);
          color: #ffffff;
          font-family: var(--ct-body-font);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .ct-project-index {
          position: absolute;
          top: 0;
          right: 0;
          z-index: 3;
          padding: 0.45rem 0.8rem;
          background: var(--ct-yellow);
          color: var(--ct-ink);
          font-family: var(--ct-heading-font);
          font-size: 12.5px;
          font-weight: 800;
          letter-spacing: 0.04em;
        }
        .ct-project-meta {
          margin: 0;
          color: var(--ct-teal);
          font-size: 12.5px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }
        .ct-project-title {
          margin: 0.45rem 0 0;
          color: var(--ct-ink);
          font-family: var(--ct-heading-font);
          font-size: clamp(2.1rem, 4.4vw, 4rem);
          font-weight: 800;
          letter-spacing: -0.015em;
          line-height: 0.92;
          text-transform: uppercase;
          overflow-wrap: anywhere;
        }
        .ct-project-brief {
          margin: 0.55rem 0 0;
          color: var(--ct-teal);
          font-family: var(--ct-body-font);
          font-size: 16px;
          font-weight: 500;
          line-height: 1.5;
        }
        .ct-project-summary {
          margin: 0.85rem 0 0;
          color: var(--ct-muted);
          font-size: 17px;
          line-height: 1.65;
        }
        .ct-project-takeaways {
          display: grid;
          gap: 0.42rem;
          margin: 1rem 0 0;
          padding: 0;
          list-style: none;
        }
        .ct-project-takeaways li {
          display: flex;
          align-items: flex-start;
          gap: 0.55rem;
          color: var(--ct-ink);
          font-size: 15px;
          line-height: 1.5;
        }
        .ct-project-takeaways svg {
          flex: 0 0 auto;
          margin-top: 0.22rem;
          color: var(--ct-teal);
        }
        .ct-project-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.45rem;
          margin-top: 1.1rem;
        }
        .ct-project-tags span {
          border: 1px solid var(--ct-rule);
          padding: 0.34rem 0.65rem;
          background: rgba(255, 255, 255, 0.52);
          color: var(--ct-muted);
          font-size: 11.5px;
          font-weight: 500;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }
        .ct-project-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          margin-top: 1.35rem;
          padding-top: 1rem;
          border-top: 1px solid var(--ct-rule);
        }
        .ct-project-text-links {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 1rem;
        }
        .ct-project-text-link {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding-bottom: 0.15rem;
          border-bottom: 1px solid var(--ct-rule);
          color: var(--ct-muted);
          font-size: 13px;
          font-weight: 500;
          letter-spacing: 0.06em;
          text-decoration: none;
          text-transform: uppercase;
          transition:
            color 0.2s ease,
            border-color 0.2s ease;
        }
        .ct-project-text-link:hover {
          color: var(--ct-teal);
          border-color: var(--ct-teal);
        }

        /* Compact 2-Col Gallery for additional projects (view_05.png) */
        .ct-project-gallery {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: clamp(2rem, 4vw, 3.25rem) 1.75rem;
          margin-top: clamp(2.5rem, 5vw, 4rem);
          padding-top: clamp(2rem, 4vw, 3rem);
          border-top: 1px solid var(--ct-rule);
        }
        .ct-project-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }
        .ct-project-card h3 {
          margin: 0.45rem 0 0;
          color: var(--ct-ink);
          font-family: var(--ct-heading-font);
          font-size: clamp(1.7rem, 3vw, 2.75rem);
          font-weight: 800;
          letter-spacing: -0.015em;
          line-height: 0.96;
          text-transform: uppercase;
          overflow-wrap: anywhere;
        }

        /* Contact & Footer (view_10.png) */
        .ct-contact-layout {
          display: grid;
          grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
          gap: clamp(2.5rem, 7vw, 6.5rem);
          align-items: center;
        }
        .ct-contact-title {
          max-width: 8ch !important;
          margin: 0;
          color: #eef3f4;
          font-family: var(--ct-heading-font);
          font-size: clamp(3.5rem, 9.2vw, 7.6rem) !important;
          font-weight: 800;
          letter-spacing: -0.015em;
          line-height: 0.85;
          text-transform: uppercase;
          overflow-wrap: break-word;
        }
        .ct-contact-copy {
          max-width: 32rem;
          margin: 1.35rem 0 0;
          color: #aeb8d0;
          font-size: 17px;
          line-height: 1.6;
        }
        .ct-reflection-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 1rem;
          margin-top: 3rem;
        }
        .ct-reflection-card {
          padding: 1.15rem 1.2rem;
          border: 1px solid rgba(238, 243, 244, 0.14);
          background: rgba(255, 255, 255, 0.03);
        }
        .ct-reflection-card span {
          color: var(--ct-yellow);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }
        .ct-reflection-card h3 {
          margin: 0.35rem 0 0.4rem;
          color: #eef3f4;
          font-family: var(--ct-heading-font);
          font-size: 1.25rem;
          font-weight: 700;
          text-transform: uppercase;
        }
        .ct-reflection-card p {
          margin: 0;
          color: #aeb8d0;
          font-size: 14.5px;
          line-height: 1.55;
        }
        .ct-social-list {
          display: grid;
          gap: 0.9rem;
        }
        .ct-social-box {
          color: rgba(238, 243, 244, 0.72);
        }
        .ct-social-link {
          display: grid;
          grid-template-columns: minmax(5.75rem, 0.32fr) minmax(0, 1fr) auto;
          align-items: center;
          gap: 1rem;
          min-width: 0;
          padding: 1.2rem 1.35rem;
          border: 1px solid rgba(238, 243, 244, 0.1);
          background: rgba(255, 255, 255, 0.02);
          color: #eef3f4;
          text-decoration: none;
          transition:
            background-color 0.22s ease,
            border-color 0.22s ease;
        }
        .ct-social-link:hover {
          background: rgba(255, 255, 255, 0.06);
          border-color: rgba(255, 212, 59, 0.45);
        }
        .ct-social-link svg {
          transition:
            transform 0.24s cubic-bezier(0.16, 1, 0.3, 1),
            color 0.24s ease;
        }
        .ct-social-link:hover svg {
          transform: translate(2px, -2px);
          color: var(--ct-yellow);
        }
        .ct-social-name {
          color: var(--ct-yellow);
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }
        .ct-social-value {
          min-width: 0;
          font-size: 16px;
          overflow-wrap: anywhere;
        }
        .ct-footer {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          margin-top: clamp(3.5rem, 6vw, 5.5rem);
          padding-top: 1.5rem;
          border-top: 1px solid rgba(238, 243, 244, 0.16);
          color: #8f9bb8;
          font-size: 12.5px;
          letter-spacing: 0.07em;
          text-transform: uppercase;
        }
        .ct-footer strong {
          color: #eef3f4;
          font-family: var(--ct-heading-font);
          font-size: 17px;
          font-weight: 800;
          letter-spacing: 0.01em;
          text-transform: uppercase;
        }

        /* Responsive Tablet & Mobile */
        @media (max-width: 1024px) {
          .ct-hero {
            min-height: auto;
            padding: 3rem 0 2.75rem;
          }
          .ct-hero-grid {
            grid-template-columns: minmax(0, 1fr) minmax(0, 0.86fr);
          }
          .ct-hud {
            grid-column: 1 / -1;
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
          .ct-about-grid,
          .ct-project-spread {
            grid-template-columns: minmax(0, 1fr);
          }
          .ct-about-media-col[data-order='second'],
          .ct-about-copy-col[data-order='first'],
          .ct-project-media-col[data-order='second'],
          .ct-project-details-col[data-order='first'] {
            order: initial;
          }
        }
        @media (max-width: 760px) {
          .ct-nav-wrap {
            top: 0.5rem;
            padding: 0 0.75rem;
          }
          .ct-nav {
            width: 100%;
            justify-content: space-between;
            padding: 0.34rem 0.42rem 0.34rem 0.75rem;
          }
          .ct-nav-desktop {
            display: none;
          }
          .ct-mobile-nav {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            min-height: 40px;
            border: 0;
            border-radius: 9999px;
            padding: 0.5rem 0.9rem;
            background: var(--ct-ink);
            color: #ffffff;
            font-family: var(--ct-body-font);
            font-size: 13px;
            font-weight: 500;
          }
          .ct-mobile-menu {
            position: absolute;
            top: calc(100% + 0.5rem);
            left: 0;
            right: 0;
            display: grid;
            gap: 0.2rem;
            padding: 0.65rem;
            border: 1px solid rgba(255, 255, 255, 0.92);
            border-radius: 1.25rem;
            background: rgba(245, 248, 249, 0.96);
            box-shadow: 0 18px 40px rgba(11, 16, 38, 0.14);
            backdrop-filter: blur(18px);
          }
          .ct-mobile-menu .ct-nav-link {
            justify-content: flex-start;
            width: 100%;
            padding: 0.75rem 0.9rem;
          }
          .ct-hero-grid,
          .ct-hero-grid[data-no-avatar='true'] {
            grid-template-columns: minmax(0, 1fr);
            gap: 1.65rem;
          }
          .ct-hero-copy[data-inverted='true'],
          .ct-portrait-wrap[data-inverted='true'],
          .ct-hud[data-inverted='true'] {
            order: initial;
          }
          .ct-hero-name,
          .ct-hero-name[data-long-name='true'] {
            font-size: clamp(2.85rem, 15vw, 4.75rem);
          }
          .ct-portrait {
            width: min(78vw, 320px);
          }
          .ct-hud {
            grid-template-columns: minmax(0, 1fr);
            gap: 0.75rem;
          }
          .ct-section-heading {
            flex-direction: column;
            align-items: flex-start;
            gap: 0.85rem;
          }
          .ct-section-note {
            text-align: left;
          }
          .ct-section-heading h2 {
            font-size: clamp(2.6rem, 13.5vw, 4.25rem);
          }
          .ct-inf-goals,
          .ct-timeline,
          .ct-project-gallery,
          .ct-contact-layout {
            grid-template-columns: minmax(0, 1fr);
          }
          .ct-social-link {
            grid-template-columns: 5rem minmax(0, 1fr) auto;
            gap: 0.6rem;
            padding: 1rem;
          }
          .ct-footer {
            flex-direction: column;
            align-items: flex-start;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .ct-root *,
          .ct-root *::before,
          .ct-root *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
          .ct-aura,
          .ct-aura-orbit {
            animation: none !important;
          }
        }
      `}</style>

      <BackgroundIllustrationLayer
        config={theme.backgroundIllustration}
        primaryColor={REF03_PALETTE.teal}
      />
      <DecorationLayer
        decorations={hero?.decorations ?? []}
        primaryColor={REF03_PALETTE.teal}
        secondaryColor={REF03_PALETTE.yellow}
      />
      <VisualEffectsLayer
        effects={theme.effects}
        primaryColor={REF03_PALETTE.teal}
        secondaryColor={REF03_PALETTE.yellow}
      />
      <TerrainLines />

      {/* Top Floating Glass Pill Chrome */}
      <div className="ct-nav-wrap">
        <nav className="ct-nav" aria-label="Điều hướng portfolio">
          <button
            type="button"
            className="ct-brand"
            onClick={() =>
              scrollToSection(
                'hero',
                sections.findIndex((s) => s.type === 'hero'),
              )
            }
          >
            {name}
          </button>

          <div className="ct-nav-desktop">
            {navItems.map((item) => {
              const isActive = activeSectionId === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  className="ct-nav-link"
                  data-active={isActive}
                  onClick={() => scrollToSection(item.id, item.index)}
                >
                  {isActive ? (
                    <m.span
                      layoutId="ct-nav-active-pill"
                      className="ct-nav-pill-bg"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 320, damping: 28 }
                      }
                    />
                  ) : null}
                  <span>{item.label}</span>
                </button>
              );
            })}
            {contact ? (
              <button
                type="button"
                className="ct-nav-contact ct-sheen-btn"
                onClick={() =>
                  scrollToSection(
                    firstSectionIds[sections.indexOf(contact)],
                    sections.indexOf(contact),
                  )
                }
              >
                <span>Liên hệ</span>
                <ArrowUpRight size={15} strokeWidth={1.5} />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            className="ct-mobile-nav"
            aria-expanded={menuOpen}
            aria-controls="ct-mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <X size={16} strokeWidth={1.5} />
            ) : (
              <Menu size={16} strokeWidth={1.5} />
            )}
            <span>{menuOpen ? 'Đóng' : 'Mục lục'}</span>
          </button>

          {menuOpen ? (
            <m.div
              id="ct-mobile-menu"
              className="ct-mobile-menu"
              initial={reduceMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.25, ease: CONTOUR_EASE }}
            >
              {navItems.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className="ct-nav-link"
                  data-active={activeSectionId === item.id}
                  onClick={() => scrollToSection(item.id, item.index)}
                >
                  {item.label}
                </button>
              ))}
              {contact ? (
                <button
                  type="button"
                  className="ct-nav-contact justify-center"
                  onClick={() =>
                    scrollToSection(
                      firstSectionIds[sections.indexOf(contact)],
                      sections.indexOf(contact),
                    )
                  }
                >
                  <span>Liên hệ</span>
                  <ArrowUpRight size={15} strokeWidth={1.5} />
                </button>
              ) : null}
            </m.div>
          ) : null}
        </nav>
      </div>

      {/* HERO SECTION */}
      <section
        id="hero"
        data-ct-observed-section="hero"
        data-section-type="hero"
        data-selected={
          editable &&
          activeSectionIndex === sections.findIndex((s) => s.type === 'hero')
        }
        className="ct-hero"
        onClick={(event) =>
          sectionClick(
            event,
            sections.findIndex((s) => s.type === 'hero'),
          )
        }
      >
        <div className="ct-wrap">
          <div
            className="ct-hero-grid"
            data-no-avatar={!showHeroAvatar ? 'true' : 'false'}
          >
            <div
              className="ct-hero-copy"
              data-inverted={heroMediaLeft ? 'true' : 'false'}
            >
              {hero?.headline?.trim() ? (
                <ContourReveal root={scrollContainer} immediate delay={0}>
                  <p className="ct-hero-kicker">{hero.headline.trim()}</p>
                </ContourReveal>
              ) : null}

              <h1
                className="ct-display ct-hero-name"
                data-long-name={isLongHeroName ? 'true' : 'false'}
              >
                {nameWords.map((line, lineIdx) => (
                  <span key={`${line}-${lineIdx}`} className="block overflow-hidden">
                    <m.span
                      className="block"
                      initial={reduceMotion ? false : { opacity: 0, y: 28 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.9,
                        delay: reduceMotion ? 0 : lineIdx * 0.08,
                        ease: CONTOUR_EASE,
                      }}
                    >
                      {line}
                    </m.span>
                  </span>
                ))}
              </h1>

              <ContourReveal root={scrollContainer} immediate delay={0.2}>
                <ul className="ct-hero-meta">
                  {heroMetaEntries.map((entry, idx) => (
                    <li className="ct-meta-line" key={`${entry.icon}-${idx}`}>
                      {entry.icon === 'pin' ? (
                        <MapPin size={15} strokeWidth={1.5} />
                      ) : entry.icon === 'edu' ? (
                        <GraduationCap size={15} strokeWidth={1.5} />
                      ) : (
                        <Code2 size={15} strokeWidth={1.5} />
                      )}
                      <span>{entry.text}</span>
                    </li>
                  ))}
                </ul>
              </ContourReveal>
            </div>

            {showHeroAvatar ? (
              <div
                className="ct-portrait-wrap"
                data-inverted={heroMediaLeft ? 'true' : 'false'}
              >
                <ContourReveal
                  root={scrollContainer}
                  immediate
                  effect="fade"
                  delay={0.05}
                  className="flex w-full justify-center"
                >
                  <div className="ct-portrait">
                    <div
                      aria-hidden="true"
                      className={`ct-aura ${auraEnabled ? 'opacity-100' : 'opacity-0'}`}
                      data-testid="contour-hero-aura"
                      data-enabled={auraEnabled}
                    />
                    <div
                      className="ct-aura-orbit"
                      data-testid="contour-hero-orbit"
                      aria-hidden="true"
                    />
                    <figure className="ct-portrait-image">
                      <AvatarFrame
                        avatar={{
                          ...hero?.avatar,
                          url: avatarUrl,
                          frameStyle: 'clean-card',
                          aspectRatio: '3/4',
                        }}
                        alt={name}
                        fullName={name}
                        primaryColor={REF03_PALETTE.teal}
                        secondaryColor={REF03_PALETTE.ink}
                        surfaceColor={REF03_PALETTE.paper}
                        enableTilt={Boolean(theme.effects?.enableTilt)}
                        enableGlow={Boolean(
                          theme.effects?.enableGlow && auraEnabled,
                        )}
                        className="h-full w-full"
                      />
                    </figure>
                  </div>
                </ContourReveal>
              </div>
            ) : null}

            <div
              className="ct-hud"
              data-inverted={heroMediaLeft ? 'true' : 'false'}
            >
              <ContourReveal
                root={scrollContainer}
                immediate
                direction="left"
                delay={0}
              >
                <CornerFrame>
                  <div className="ct-hud-panel">
                    <p className="ct-hud-label">Hiện tại</p>
                    <p className="ct-hud-value">{role}</p>
                    <p className="ct-hud-detail">
                      {about?.contactInfo?.location || 'Hồ sơ học phần & thực hành'}
                    </p>
                  </div>
                </CornerFrame>
              </ContourReveal>

              <ContourReveal
                root={scrollContainer}
                immediate
                direction="left"
                delay={0.1}
              >
                <CornerFrame>
                  <div className="ct-hud-panel">
                    <p className="ct-hud-label">Bài tập mới nhất</p>
                    <p className="ct-hud-value">
                      {projectItems[0]?.title || 'Sản phẩm tiêu biểu'}
                    </p>
                    <p className="ct-hud-detail">
                      {projectItems[0]?.category || 'Đang cập nhật minh chứng'}
                    </p>
                    <svg
                      className="ct-sparkline"
                      viewBox="0 0 180 34"
                      aria-hidden="true"
                    >
                      <path
                        d="M2 28 C24 22, 42 24, 68 13 C92 4, 118 14, 142 10 C158 7, 170 11, 178 14"
                        fill="none"
                        stroke="var(--ct-ink)"
                        strokeWidth="1.6"
                      />
                    </svg>
                  </div>
                </CornerFrame>
              </ContourReveal>

              <ContourReveal
                root={scrollContainer}
                immediate
                direction="left"
                delay={0.2}
              >
                <CornerFrame>
                  <div className="ct-hud-panel">
                    <p className="ct-hud-label">Tổng quan</p>
                    <div className="ct-glance">
                      <div>
                        <span>Bài tập</span>
                        <strong>{projectCount}</strong>
                      </div>
                      <div>
                        <span>Kỹ năng</span>
                        <strong>{skillCount}</strong>
                      </div>
                      <div>
                        <span>Học vấn</span>
                        <strong>{educationCount}</strong>
                      </div>
                    </div>
                  </div>
                </CornerFrame>
              </ContourReveal>
            </div>
          </div>

          <ContourReveal
            root={scrollContainer}
            immediate
            effect="fade"
            delay={0.35}
            className="ct-hero-bottom"
          >
            <button
              type="button"
              className="ct-aura-toggle"
              aria-pressed={auraEnabled}
              onClick={(event) => {
                event.stopPropagation();
                setAuraEnabled((enabled) => !enabled);
              }}
            >
              <span className="ct-aura-toggle-icon">
                <Sparkles size={16} strokeWidth={1.5} />
              </span>
              <span>
                {auraEnabled ? 'HIDE AURA' : 'SHOW AURA'}
                <small>Hiệu ứng quỹ đạo</small>
              </span>
            </button>

            {primaryHeroHref && !primaryHeroHref.startsWith('#') ? (
              <a
                className="ct-outline-cta ct-sheen-btn"
                href={primaryHeroHref}
                target={primaryHeroHref.startsWith('http') ? '_blank' : undefined}
                rel="noreferrer"
              >
                <span>{primaryHeroCta?.label || 'Xem bài tập'}</span>
                <ArrowUpRight size={15} strokeWidth={1.5} />
              </a>
            ) : (
              <button
                type="button"
                className="ct-outline-cta ct-sheen-btn"
                onClick={(event) => {
                  event.stopPropagation();
                  scrollToSection(
                    primaryHeroTargetId,
                    primaryHeroSectionIndex >= 0
                      ? primaryHeroSectionIndex
                      : undefined,
                  );
                }}
              >
                <span>{primaryHeroCta?.label || 'Xem bài tập'}</span>
                <ArrowUpRight size={15} strokeWidth={1.5} />
              </button>
            )}
          </ContourReveal>
        </div>
      </section>

      {/* MAIN SECTIONS */}
      <main>
        {sections.map((section, index) => {
          if (section.type === 'hero') return null;

          // Requirement 2: Auto-hide Education / Experience cleanly if empty
          if (
            (section.type === 'education' || section.type === 'experience') &&
            !section.items?.length
          ) {
            return null;
          }

          if (section.type === 'skills' && visibleSkillCategories.length === 0) {
            return null;
          }

          const id = firstSectionIds[index];
          const selected = editable && activeSectionIndex === index;
          const sectionStyle: React.CSSProperties = {
            backgroundColor: section.backgroundColor || undefined,
            color: section.textColor || undefined,
            fontFamily: section.bodyFont
              ? getFontStack(section.bodyFont)
              : undefined,
            ['--ct-heading-font' as string]: section.headingFont
              ? getFontStack(section.headingFont)
              : undefined,
          };
          const title = section.title?.trim() || SECTION_LABELS[section.type];
          const commonProps = {
            id,
            key: `${section.type}-${index}`,
            'data-ct-observed-section': id,
            'data-section-type': section.type,
            'data-section-motif': section.motif || 'none',
            'data-selected': selected,
            className: `ct-section ${section.type === 'contact' ? 'ct-dark' : ''} ${editable ? 'cursor-pointer' : ''}`,
            style: sectionStyle,
            onClick: (event: React.MouseEvent<HTMLElement>) =>
              sectionClick(event, index),
          };

          if (section.type === 'about') {
            const showAboutMedia = section.showAvatar !== false;
            const aboutMediaPos =
              section.mediaPosition ??
              (section.layoutInverted ? 'right' : 'left');
            const aboutMediaSecond =
              aboutMediaPos === 'right' || aboutMediaPos === 'bottom';
            const hiddenFields = new Set(section.contactInfo?.hiddenFields ?? []);
            const aboutBadgeText =
              hero?.quickTags?.[0] ||
              profileOwner?.roleTitle ||
              'Hồ sơ sinh viên';

            return (
              <section {...commonProps}>
                <TerrainLines />
                <div className="ct-section-inner">
                  <ContourReveal root={scrollContainer}>
                    <SectionTitle
                      index={index + 1}
                      eyebrow="Hồ sơ cá nhân"
                      title={title}
                      note={
                        profileOwner?.portfolioObjective ||
                        'Giới thiệu định hướng học tập và mục tiêu phát triển cá nhân'
                      }
                    />
                  </ContourReveal>

                  <ContourReveal root={scrollContainer} effect="pop" delay={0.08}>
                    <CornerFrame>
                      <div className="ct-about-stage">
                        <div
                          className="ct-about-grid"
                          data-no-media={!showAboutMedia ? 'true' : 'false'}
                          data-media-pos={aboutMediaPos}
                        >
                          {showAboutMedia ? (
                            <div
                              className="ct-about-media-col"
                              data-order={aboutMediaSecond ? 'second' : 'first'}
                            >
                              <div className="ct-about-frame">
                                <span className="ct-yellow-badge">
                                  <Sparkles size={12} strokeWidth={1.5} />
                                  {aboutBadgeText}
                                </span>
                                <AvatarFrame
                                  avatar={{
                                    ...hero?.avatar,
                                    url: avatarUrl,
                                    frameStyle: 'clean-card',
                                    aspectRatio: '4/3',
                                  }}
                                  alt={name}
                                  fullName={name}
                                  primaryColor={REF03_PALETTE.teal}
                                  secondaryColor={REF03_PALETTE.ink}
                                  surfaceColor={REF03_PALETTE.paper}
                                  enableTilt={Boolean(theme.effects?.enableTilt)}
                                  enableGlow={false}
                                  className="h-full w-full"
                                />
                              </div>
                            </div>
                          ) : null}

                          <div
                            className="ct-about-copy-col"
                            data-order={aboutMediaSecond ? 'first' : 'second'}
                          >
                            <p className="ct-eyebrow">
                              <span>Thông tin & Định hướng</span>
                            </p>
                            <h3 className="ct-about-title">{name}</h3>
                            <p className="ct-about-subtitle">{role}</p>

                            <p className="ct-body-copy">
                              {section.biography || hero?.shortBio}
                            </p>

                            {profileOwner?.learningGoals ||
                            profileOwner?.portfolioObjective ? (
                              <div className="ct-inf-goals">
                                {profileOwner?.learningGoals ? (
                                  <div className="ct-inf-goal-box">
                                    <span>
                                      <BookOpen size={13} strokeWidth={1.5} />
                                      Mục tiêu học tập (INF2501)
                                    </span>
                                    <p>{profileOwner.learningGoals}</p>
                                  </div>
                                ) : null}
                                {profileOwner?.portfolioObjective ? (
                                  <div className="ct-inf-goal-box">
                                    <span>
                                      <Target size={13} strokeWidth={1.5} />
                                      Mục tiêu Portfolio
                                    </span>
                                    <p>{profileOwner.portfolioObjective}</p>
                                  </div>
                                ) : null}
                              </div>
                            ) : null}

                            <div className="ct-highlight-row">
                              {(section.highlights || []).map(
                                (highlight, itemIndex) => (
                                  <div
                                    className="ct-highlight-cell"
                                    key={`${highlight.label}-${itemIndex}`}
                                  >
                                    <span>{highlight.label}</span>
                                    <strong>{highlight.value}</strong>
                                  </div>
                                ),
                              )}
                              {!section.highlights?.length ? (
                                <div className="ct-highlight-cell">
                                  <span>Định hướng</span>
                                  <strong>{role}</strong>
                                </div>
                              ) : null}
                            </div>

                            <div className="ct-contact-chips">
                              {!hiddenFields.has('location') &&
                              section.contactInfo?.location ? (
                                <span className="ct-contact-chip">
                                  <MapPin size={14} strokeWidth={1.5} />
                                  {section.contactInfo.location}
                                </span>
                              ) : null}
                              {!hiddenFields.has('email') &&
                              section.contactInfo?.email ? (
                                <a
                                  className="ct-contact-chip"
                                  href={safeHref(
                                    `mailto:${section.contactInfo.email}`,
                                  )}
                                >
                                  <Mail size={14} strokeWidth={1.5} />
                                  {section.contactInfo.email}
                                </a>
                              ) : null}
                              {!hiddenFields.has('phone') &&
                              section.contactInfo?.phone ? (
                                <a
                                  className="ct-contact-chip"
                                  href={safeHref(
                                    `tel:${section.contactInfo.phone}`,
                                  )}
                                >
                                  <Phone size={14} strokeWidth={1.5} />
                                  {section.contactInfo.phone}
                                </a>
                              ) : null}
                              {!hiddenFields.has('website') &&
                              section.contactInfo?.website ? (
                                <a
                                  className="ct-contact-chip"
                                  href={safeHref(section.contactInfo.website)}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <Globe size={14} strokeWidth={1.5} />
                                  Trang liên kết
                                </a>
                              ) : null}
                              {(section.contactInfo?.customItems ?? []).map(
                                (item) => {
                                  const href = safeHref(item.href);
                                  return href ? (
                                    <a
                                      key={item.id}
                                      className="ct-contact-chip"
                                      href={href}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <Link2 size={14} strokeWidth={1.5} />
                                      {item.label}: {item.value}
                                    </a>
                                  ) : (
                                    <span key={item.id} className="ct-contact-chip">
                                      <Link2 size={14} strokeWidth={1.5} />
                                      {item.label}: {item.value}
                                    </span>
                                  );
                                },
                              )}
                            </div>

                            {projectsSectionIndex >= 0 ? (
                              <div className="mt-6">
                                <button
                                  type="button"
                                  className="ct-solid-cta ct-sheen-btn"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    scrollToSection(
                                      projectsSectionId,
                                      projectsSectionIndex,
                                    );
                                  }}
                                >
                                  <span>Khám phá bài tập</span>
                                  <ArrowUpRight size={15} strokeWidth={1.5} />
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </CornerFrame>
                  </ContourReveal>
                </div>
              </section>
            );
          }

          if (section.type === 'skills') {
            const cols = Math.max(
              1,
              Math.min(
                4,
                section.cardColumns ??
                  (visibleSkillCategories.length >= 3 ? 3 : 2),
              ),
            );
            const gridColsClass =
              cols === 1
                ? 'grid-cols-1'
                : cols === 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : cols === 3
                    ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4';
            const alignClass =
              section.cardAlign === 'center'
                ? 'justify-center text-center'
                : section.cardAlign === 'right'
                  ? 'justify-end text-right'
                  : 'justify-start text-left';

            return (
              <section {...commonProps}>
                <TerrainLines />
                <div className="ct-section-inner">
                  <ContourReveal root={scrollContainer}>
                    <SectionTitle
                      index={index + 1}
                      eyebrow="Năng lực & Kỹ năng"
                      title={title}
                      note="Tổng hợp kỹ năng học thuật, năng lực số và khả năng thực hành"
                    />
                  </ContourReveal>

                  <div className={`ct-skill-grid ${gridColsClass} ${alignClass}`}>
                    {visibleSkillCategories.map(({ category }, categoryIndex) => (
                      <ContourReveal
                        root={scrollContainer}
                        key={`${category.name}-${categoryIndex}`}
                        effect="pop"
                        delay={categoryIndex * 0.08}
                        className="h-full"
                      >
                        <CornerFrame className="h-full">
                          <article
                            className="ct-skill-panel"
                            style={{
                              maxWidth:
                                category.width || section.cardWidth || undefined,
                              minHeight:
                                category.height ||
                                section.cardHeight ||
                                undefined,
                            }}
                          >
                            <div className="ct-skill-panel-head">
                              <span className="ct-eyebrow">
                                Nhóm {String(categoryIndex + 1).padStart(2, '0')}
                              </span>
                              <span className="ct-skill-index-badge">
                                {category.skills.length} kỹ năng
                              </span>
                            </div>

                            <h3>{category.name}</h3>

                            <div className="ct-skill-list">
                              {category.skills.map((skill, skillIndex) => (
                                <div
                                  className="ct-skill-item"
                                  key={`${skill.name}-${skillIndex}`}
                                >
                                  <div className="ct-skill-row">
                                    <div className="ct-skill-row-left">
                                      <Check size={15} strokeWidth={1.5} />
                                      <span>{skill.name}</span>
                                    </div>
                                    {typeof skill.level === 'number' ? (
                                      <span className="ct-skill-level-num">
                                        {skill.level}%
                                      </span>
                                    ) : null}
                                  </div>
                                  {typeof skill.level === 'number' ? (
                                    <SkillTelemetryBar
                                      level={skill.level}
                                      root={scrollContainer}
                                      reduceMotion={reduceMotion}
                                    />
                                  ) : null}
                                </div>
                              ))}
                            </div>
                          </article>
                        </CornerFrame>
                      </ContourReveal>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === 'experience' || section.type === 'education') {
            const isExperience = section.type === 'experience';
            const entries = section.items;
            return (
              <section {...commonProps}>
                <TerrainLines />
                <div className="ct-section-inner">
                  <ContourReveal root={scrollContainer}>
                    <SectionTitle
                      index={index + 1}
                      eyebrow={
                        isExperience ? 'Quá trình thực hành' : 'Nền tảng học vấn'
                      }
                      title={title}
                      note={
                        isExperience
                          ? 'Hoạt động học thuật và dự án đã tham gia'
                          : 'Quá trình đào tạo, học phần và thành tích'
                      }
                    />
                  </ContourReveal>
                  <div className="ct-timeline">
                    {entries.map((item, entryIndex) => (
                      <ContourReveal
                        root={scrollContainer}
                        key={`${item.period}-${entryIndex}`}
                        effect="pop"
                        delay={entryIndex * 0.06}
                        className="h-full"
                      >
                        <CornerFrame className="h-full">
                          <article className="ct-timeline-card">
                            <span className="ct-timeline-period">
                              {item.period}
                            </span>
                            <h3>
                              {isExperience
                                ? (item as ExperienceSection['items'][number])
                                    .role
                                : (item as EducationSection['items'][number])
                                    .degree}
                            </h3>
                            <span className="ct-timeline-org">
                              {isExperience
                                ? (item as ExperienceSection['items'][number])
                                    .organization
                                : (item as EducationSection['items'][number])
                                    .school}
                            </span>
                            {isExperience ? (
                              <>
                                {(item as ExperienceSection['items'][number])
                                  .description ? (
                                  <p>
                                    {
                                      (
                                        item as ExperienceSection['items'][number]
                                      ).description
                                    }
                                  </p>
                                ) : null}
                                {(item as ExperienceSection['items'][number])
                                  .achievements?.length ? (
                                  <ul className="ct-timeline-list">
                                    {(
                                      item as ExperienceSection['items'][number]
                                    ).achievements.map((ach) => (
                                      <li key={ach}>
                                        <ArrowUpRight
                                          size={14}
                                          strokeWidth={1.5}
                                        />
                                        <span>{ach}</span>
                                      </li>
                                    ))}
                                  </ul>
                                ) : null}
                              </>
                            ) : (
                              <>
                                {(item as EducationSection['items'][number])
                                  .gpaOrHonors ? (
                                  <p>
                                    {
                                      (
                                        item as EducationSection['items'][number]
                                      ).gpaOrHonors
                                    }
                                  </p>
                                ) : null}
                                {(item as EducationSection['items'][number])
                                  .details ? (
                                  <p>
                                    {
                                      (
                                        item as EducationSection['items'][number]
                                      ).details
                                    }
                                  </p>
                                ) : null}
                              </>
                            )}
                          </article>
                        </CornerFrame>
                      </ContourReveal>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === 'projects') {
            const leadProjects = filteredProjects.slice(0, 2);
            const galleryProjects = filteredProjects.slice(2);

            return (
              <section {...commonProps}>
                <TerrainLines />
                <div className="ct-section-inner">
                  <ContourReveal root={scrollContainer}>
                    <SectionTitle
                      index={index + 1}
                      eyebrow="Sản phẩm thực hành"
                      title={title}
                      note={
                        section.subtitle ||
                        'Danh mục bài tập, minh chứng quá trình thực hiện và sản phẩm hoàn thiện'
                      }
                    />
                  </ContourReveal>

                  {projectCategories.length > 0 ? (
                    <div
                      className="ct-project-filter-bar"
                      role="tablist"
                      aria-label="Lọc bài tập theo danh mục"
                    >
                      {projectCategories.map((category) => {
                        const isActive = selectedCategory === category;
                        return (
                          <button
                            key={category}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            data-active={isActive}
                            className="ct-project-filter-btn"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedCategory(category);
                            }}
                          >
                            {isActive ? (
                              <m.span
                                layoutId="ct-proj-filter-pill"
                                className="ct-project-filter-pill"
                                transition={
                                  reduceMotion
                                    ? { duration: 0 }
                                    : {
                                        type: 'spring',
                                        stiffness: 320,
                                        damping: 28,
                                      }
                                }
                              />
                            ) : null}
                            <span>{category}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  {/* Lead Alternating Feature Spreads (view_08.png) */}
                  <div className="ct-project-stack">
                    {leadProjects.map((project, projectIndex) => {
                      const media = project.media?.[0];
                      const mediaUrl = safeImageUrl(media?.url);
                      const hasMedia = Boolean(media && mediaUrl);
                      const explicitPos = project.mediaPosition;
                      const defaultInverted =
                        typeof project.layoutInverted === 'boolean'
                          ? project.layoutInverted
                          : projectIndex % 2 === 1;
                      const mediaSecond = explicitPos
                        ? explicitPos === 'right' || explicitPos === 'bottom'
                        : defaultInverted;
                      const docxHref = safeHref(project.docxUrl);
                      const safeLinks = (project.links ?? []).filter((link) =>
                        safeHref(link.url),
                      );
                      const takeaways = (project.keyTakeaways ?? [])
                        .filter(Boolean)
                        .slice(0, 3);

                      return (
                        <ContourReveal
                          key={project.id}
                          root={scrollContainer}
                          effect="coverflow"
                          direction={mediaSecond ? 'right' : 'left'}
                          delay={0.05}
                        >
                          <article
                            className="ct-project-spread"
                            data-project-card="true"
                            data-has-media={hasMedia ? 'true' : 'false'}
                            data-media-pos={explicitPos || 'side'}
                          >
                            {hasMedia && media && mediaUrl ? (
                              <div
                                className="ct-project-media-col"
                                data-order={mediaSecond ? 'second' : 'first'}
                              >
                                {project.chapterTitle ? (
                                  <span className="ct-project-status-pill">
                                    {project.chapterTitle}
                                  </span>
                                ) : null}
                                <div className="ct-project-media-box">
                                  <MediaFrame
                                    media={{ ...media, url: mediaUrl }}
                                    variant="rounded-card"
                                    aspectClass="h-full w-full"
                                    radiusClass="rounded-none"
                                    primaryColor={REF03_PALETTE.teal}
                                    secondaryColor={REF03_PALETTE.ink}
                                    surfaceColor={REF03_PALETTE.paper}
                                    editable={editable}
                                    isGenerating={
                                      generatingProjectId === project.id
                                    }
                                    compactBadge
                                    className="h-full border-0 shadow-none"
                                    onClick={() => openProject(project)}
                                    onRegenerateAiImage={
                                      onRegenerateProjectImage
                                        ? () =>
                                            onRegenerateProjectImage(project.id)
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
                                  <span className="ct-project-index">
                                    {String(projectIndex + 1).padStart(2, '0')}
                                  </span>
                                </div>
                              </div>
                            ) : null}

                            <div
                              className="ct-project-details-col"
                              data-project-content="details"
                              data-order={mediaSecond ? 'first' : 'second'}
                            >
                              <p className="ct-project-meta">
                                {[
                                  project.exerciseNumber ||
                                    `Bài ${String(projectIndex + 1).padStart(2, '0')}`,
                                  project.category || 'Bài tập thực hành',
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                              <h3 className="ct-project-title">
                                {project.title}
                              </h3>
                              {project.assignmentBrief ? (
                                <p className="ct-project-brief">
                                  {project.assignmentBrief}
                                </p>
                              ) : null}
                              <p className="ct-project-summary">
                                {project.summary}
                              </p>

                              {takeaways.length > 0 ? (
                                <ul className="ct-project-takeaways">
                                  {takeaways.map((point, ptIdx) => (
                                    <li key={`${project.id}-pt-${ptIdx}`}>
                                      <Check size={15} strokeWidth={1.5} />
                                      <span>{point}</span>
                                    </li>
                                  ))}
                                </ul>
                              ) : null}

                              {project.tags?.length ? (
                                <div className="ct-project-tags">
                                  {project.tags.slice(0, 4).map((tag) => (
                                    <span key={tag}>{tag}</span>
                                  ))}
                                </div>
                              ) : null}

                              <div className="ct-project-actions">
                                <div className="ct-project-text-links">
                                  {docxHref ? (
                                    <a
                                      className="ct-project-text-link"
                                      href={docxHref}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <FileText size={13} strokeWidth={1.5} />
                                      <span>
                                        {project.docxLinkLabel || 'Tải DOCX'}
                                      </span>
                                    </a>
                                  ) : null}
                                  {safeLinks.slice(0, 2).map((link) => (
                                    <a
                                      key={link.url}
                                      className="ct-project-text-link"
                                      href={safeHref(link.url)}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <span>{link.label || 'Liên kết'}</span>
                                      <ExternalLink
                                        size={12}
                                        strokeWidth={1.5}
                                      />
                                    </a>
                                  ))}
                                </div>

                                <button
                                  type="button"
                                  className="ct-solid-cta ct-sheen-btn"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    openProject(project);
                                  }}
                                >
                                  <span>Xem chi tiết</span>
                                  <ArrowUpRight size={15} strokeWidth={1.5} />
                                </button>
                              </div>
                            </div>
                          </article>
                        </ContourReveal>
                      );
                    })}
                  </div>

                  {/* Additional Projects in 2-Column Gallery (view_05.png) */}
                  {galleryProjects.length > 0 ? (
                    <div className="ct-project-gallery">
                      {galleryProjects.map((project, gIndex) => {
                        const actualIndex = gIndex + leadProjects.length;
                        const media = project.media?.[0];
                        const mediaUrl = safeImageUrl(media?.url);
                        const hasMedia = Boolean(media && mediaUrl);
                        const docxHref = safeHref(project.docxUrl);
                        const safeLinks = (project.links ?? []).filter((link) =>
                          safeHref(link.url),
                        );

                        return (
                          <ContourReveal
                            key={project.id}
                            root={scrollContainer}
                            effect="pop"
                            delay={(gIndex % 2) * 0.08}
                            className={!hasMedia ? 'md:col-span-2 w-full' : ''}
                          >
                            <article
                              className="ct-project-card"
                              data-project-card="true"
                            >
                              {hasMedia && media && mediaUrl ? (
                                <div className="ct-project-media-box mb-4">
                                  <MediaFrame
                                    media={{ ...media, url: mediaUrl }}
                                    variant="rounded-card"
                                    aspectClass="h-full w-full"
                                    radiusClass="rounded-none"
                                    primaryColor={REF03_PALETTE.teal}
                                    secondaryColor={REF03_PALETTE.ink}
                                    surfaceColor={REF03_PALETTE.paper}
                                    editable={editable}
                                    isGenerating={
                                      generatingProjectId === project.id
                                    }
                                    compactBadge
                                    className="h-full border-0 shadow-none"
                                    onClick={() => openProject(project)}
                                    onRegenerateAiImage={
                                      onRegenerateProjectImage
                                        ? () =>
                                            onRegenerateProjectImage(project.id)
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
                                  <span className="ct-project-index">
                                    {String(actualIndex + 1).padStart(2, '0')}
                                  </span>
                                </div>
                              ) : null}

                              <div data-project-content="details">
                                <p className="ct-project-meta">
                                  {[
                                    project.exerciseNumber ||
                                      `Bài ${String(actualIndex + 1).padStart(2, '0')}`,
                                    project.category || 'Bài tập',
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                                <h3>{project.title}</h3>
                                <p className="ct-project-summary">
                                  {project.summary || project.assignmentBrief}
                                </p>
                                {project.tags?.length ? (
                                  <div className="ct-project-tags">
                                    {project.tags.slice(0, 3).map((tag) => (
                                      <span key={tag}>{tag}</span>
                                    ))}
                                  </div>
                                ) : null}

                                <div className="mt-4 flex flex-wrap items-center gap-3">
                                  <button
                                    type="button"
                                    className="ct-solid-cta ct-sheen-btn"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      openProject(project);
                                    }}
                                  >
                                    <span>Xem chi tiết</span>
                                    <ArrowUpRight size={15} strokeWidth={1.5} />
                                  </button>

                                  {docxHref ? (
                                    <a
                                      className="ct-outline-cta"
                                      href={docxHref}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <span>
                                        {project.docxLinkLabel || 'DOCX'}
                                      </span>
                                      <FileText size={14} strokeWidth={1.5} />
                                    </a>
                                  ) : (
                                    safeLinks.slice(0, 1).map((link) => (
                                      <a
                                        key={link.url}
                                        className="ct-outline-cta"
                                        href={safeHref(link.url)}
                                        target="_blank"
                                        rel="noreferrer"
                                      >
                                        <span>{link.label || 'Liên kết'}</span>
                                        <ArrowUpRight
                                          size={14}
                                          strokeWidth={1.5}
                                        />
                                      </a>
                                    ))
                                  )}
                                </div>
                              </div>
                            </article>
                          </ContourReveal>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              </section>
            );
          }

          if (section.type === 'contact') {
            const hiddenFields = new Set(
              about?.contactInfo?.hiddenFields ?? [],
            );
            const email = !hiddenFields.has('email')
              ? about?.contactInfo?.email?.trim()
              : undefined;
            const phone = !hiddenFields.has('phone')
              ? about?.contactInfo?.phone?.trim()
              : undefined;
            const website = !hiddenFields.has('website')
              ? about?.contactInfo?.website?.trim()
              : undefined;
            const socialLinks = about?.contactInfo?.socials ?? [];

            const contactRows = [
              ...(email
                ? [{ label: 'Email', url: `mailto:${email}`, display: email }]
                : []),
              ...(phone
                ? [{ label: 'Điện thoại', url: `tel:${phone}`, display: phone }]
                : []),
              ...(website
                ? [
                    {
                      label: 'Website',
                      url: website,
                      display: website.replace(/^https?:\/\//, ''),
                    },
                  ]
                : []),
              ...socialLinks.map((link) => ({
                label: link.platform,
                url: link.url,
                display: link.url.replace(/^https?:\/\//, ''),
              })),
            ].filter((row) => safeHref(row.url));

            const reflectionCards = section.conclusion?.cards ?? [];
            const courseInfo = section.courseInfo;
            const footerMeta = [
              courseInfo?.studentId ? `MSSV: ${courseInfo.studentId}` : null,
              courseInfo?.studentClass ? `Lớp: ${courseInfo.studentClass}` : null,
              courseInfo?.instructorName
                ? `GVHD: ${courseInfo.instructorName}`
                : null,
              [courseInfo?.courseCode, courseInfo?.courseName]
                .filter(Boolean)
                .join(' · ') || null,
              courseInfo?.institution || null,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <section {...commonProps}>
                <TerrainLines dark />
                <div className="ct-section-inner">
                  <ContourReveal root={scrollContainer}>
                    <div className="ct-contact-layout">
                      <div>
                        <p className="ct-eyebrow" style={{ color: '#FFD43B' }}>
                          <span>{String(index + 1).padStart(2, '0')}</span>
                          <span aria-hidden="true" className="ct-eyebrow-line" />
                          <span>Kết nối</span>
                        </p>
                        <h2 className="ct-contact-title mt-3">
                          {section.thankYouTitle ||
                            section.thankYouMessage ||
                            title}
                        </h2>
                        <p className="ct-contact-copy">
                          {section.thankYouSubtitle ||
                            section.subtitle ||
                            'Cảm ơn bạn đã xem qua hồ sơ học tập và các bài tập thực hành.'}
                        </p>
                      </div>

                      <div className="ct-social-list">
                        {contactRows.map((row, rowIndex) => (
                          <CornerFrame
                            key={`${row.url}-${rowIndex}`}
                            allFour
                            className="ct-social-box"
                          >
                            <a
                              className="ct-social-link"
                              href={safeHref(row.url)}
                              target={
                                row.url.startsWith('mailto:') ||
                                row.url.startsWith('tel:')
                                  ? undefined
                                  : '_blank'
                              }
                              rel="noreferrer"
                            >
                              <span className="ct-social-name">{row.label}</span>
                              <span className="ct-social-value">
                                {row.display}
                              </span>
                              <ArrowUpRight size={18} strokeWidth={1.5} />
                            </a>
                          </CornerFrame>
                        ))}
                        {!contactRows.length ? (
                          <CornerFrame allFour className="ct-social-box">
                            <a className="ct-social-link" href="#hero">
                              <span className="ct-social-name">Hồ sơ</span>
                              <span className="ct-social-value">
                                Quay lại phần mở đầu
                              </span>
                              <ArrowUpRight size={18} strokeWidth={1.5} />
                            </a>
                          </CornerFrame>
                        ) : null}
                      </div>
                    </div>
                  </ContourReveal>

                  {reflectionCards.length > 0 ? (
                    <ContourReveal root={scrollContainer} delay={0.1}>
                      <div className="ct-reflection-grid">
                        {reflectionCards.map((card) => (
                          <article
                            key={card.id}
                            className="ct-reflection-card"
                            data-conclusion-card-id={card.id}
                          >
                            <span>{card.number}</span>
                            <h3>{card.title}</h3>
                            <p>{card.body}</p>
                          </article>
                        ))}
                      </div>
                    </ContourReveal>
                  ) : null}

                  <footer className="ct-footer">
                    <strong>{courseInfo?.studentName || name}</strong>
                    <span>{footerMeta || role}</span>
                  </footer>
                </div>
              </section>
            );
          }

          return null;
        })}
      </main>

      {selectedProject ? (
        <AssignmentDetailModal
          project={selectedProject}
          allProjects={projectItems}
          currentIndex={openProjectIndex}
          onNavigateProject={(nextProject) => setSelectedProject(nextProject)}
          theme={theme}
          onClose={() => setSelectedProject(null)}
        />
      ) : null}
    </div>
  );
}

export const ContourTelemetryTemplate: React.FC<ArchetypeTemplateProps> = (
  props,
) => (
  <MotionPreferenceProvider>
    <ContourTelemetryContent {...props} />
  </MotionPreferenceProvider>
);
