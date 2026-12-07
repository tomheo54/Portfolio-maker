'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Code2,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  Menu,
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
import { AvatarFrame } from '@/components/visual-primitives/AvatarFrame';
import { BackgroundIllustrationLayer } from '@/components/visual-primitives/BackgroundIllustrationLayer';
import { DecorationLayer } from '@/components/visual-primitives/DecorationLayer';
import { MediaFrame } from '@/components/visual-primitives/MediaFrame';
import { VisualEffectsLayer } from '@/components/visual-primitives/VisualEffectsLayer';
import { MotionPreferenceProvider } from '@/components/motion/MotionPreferenceProvider';
import {
  ContourReveal,
  useNearestScrollContainer,
} from '@/components/motion/ContourTelemetryMotion';
import { AssignmentDetailModal } from '@/templates/blocks/AssignmentDetailModal';
import { getVisibleSkillCategories } from '@/templates/blocks/skills-visibility';
import { getFontStack } from './archetypeStyles';
import type { ArchetypeTemplateProps } from './TemplateShell';

const SECTION_LABELS: Record<PortfolioSection['type'], string> = {
  hero: 'Overview',
  about: 'About',
  skills: 'Skills',
  experience: 'Experience',
  education: 'Education',
  projects: 'Projects',
  contact: 'Contact',
};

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
        opacity={dark ? 0.16 : 0.1}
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

function CornerFrame({ children }: { children: React.ReactNode }) {
  return <div className="ct-corners">{children}</div>;
}

function SectionTitle({
  index,
  eyebrow,
  title,
}: {
  index: number;
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="ct-section-heading">
      <p className="ct-eyebrow">
        <span>{String(index).padStart(2, '0')}</span>
        <span aria-hidden="true" className="ct-eyebrow-line" />
        {eyebrow}
      </p>
      <h2>{title}</h2>
    </div>
  );
}

export const ContourTelemetryTemplate: React.FC<ArchetypeTemplateProps> = ({
  document: doc,
  editable = false,
  activeSectionIndex = null,
  onSelectSection,
  onRegenerateProjectImage,
  onSwitchProjectImageSource,
  generatingProjectId,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollContainer = useNearestScrollContainer(rootRef);
  const [activeSectionId, setActiveSectionId] = useState('hero');
  const [menuOpen, setMenuOpen] = useState(false);
  const [auraEnabled, setAuraEnabled] = useState(true);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  const { theme, sections, profileOwner } = doc;
  const hero = sections.find((section): section is HeroSection => section.type === 'hero');
  const about = sections.find((section): section is AboutSection => section.type === 'about');
  const skills = sections.find((section): section is SkillsSection => section.type === 'skills');
  const education = sections.find((section): section is EducationSection => section.type === 'education');
  const projects = sections.find((section): section is ProjectsSection => section.type === 'projects');
  const contact = sections.find((section): section is ContactSection => section.type === 'contact');

  const name = hero?.fullName || profileOwner?.fullName || doc.seo?.title || 'Portfolio';
  const role = hero?.roleTitle || profileOwner?.roleTitle || 'Portfolio cá nhân';
  const avatarUrl = safeImageUrl(hero?.avatar?.url || profileOwner?.avatarUrl);
  const projectItems = projects?.projects ?? [];
  const visibleSkillCategories = useMemo(() => {
    const categories = skills ? getVisibleSkillCategories(skills) : [];
    return editable
      ? categories
      : categories.filter(
          ({ category }) =>
            !/(\btools?\b|công cụ)/i.test(category.name),
        );
  }, [editable, skills]);
  const projectCount = projectItems.length;
  const primaryHeroCta = hero?.ctaButtons?.[0];
  const projectsSectionIndex = projects ? sections.indexOf(projects) : -1;
  const skillCount = visibleSkillCategories.reduce(
    (count, { category }) => count + (category.skills?.length ?? 0),
    0,
  );
  const headingFont = 'var(--font-bricolage), system-ui, sans-serif';
  const bodyFont = 'var(--font-onest), var(--font-body), system-ui, sans-serif';
  const palette = {
    paper: theme.backgroundColor || '#EEF3F4',
    ink: theme.textColor || '#0B1026',
    muted: '#4B5575',
    teal: theme.primaryColor || '#0A7A8C',
    yellow: theme.secondaryColor || '#FFD43B',
    rule: 'rgba(11, 16, 38, 0.15)',
    dark: '#0B1026',
  };
  const rootStyle = {
    '--ct-paper': palette.paper,
    '--ct-ink': palette.ink,
    '--ct-muted': palette.muted,
    '--ct-teal': palette.teal,
    '--ct-yellow': palette.yellow,
    '--ct-rule': palette.rule,
    '--ct-dark': palette.dark,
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
  const projectsSectionId = projectsSectionIndex >= 0
    ? firstSectionIds[projectsSectionIndex]
    : 'projects';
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
  const primaryHeroTargetId = primaryHeroSectionIndex >= 0
    ? firstSectionIds[primaryHeroSectionIndex]
    : projectsSectionId;

  const navItems = useMemo(() => {
    const seen = new Set<string>();
    return sections.flatMap((section, index) => {
      if (section.type === 'hero') return [];
      const label =
        section.type === 'experience' || section.type === 'education'
          ? 'Achievements'
          : SECTION_LABELS[section.type];
      if (seen.has(label)) return [];
      seen.add(label);
      return [{ id: firstSectionIds[index], label, index }];
    });
  }, [firstSectionIds, sections]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const nodes = Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>('[data-ct-observed-section]') ?? [],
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
      { root: scrollContainer, threshold: [0.15, 0.35, 0.6], rootMargin: '-12% 0px -35% 0px' },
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
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    if (scrollContainer) {
      const top =
        scrollContainer.scrollTop +
        target.getBoundingClientRect().top -
        scrollContainer.getBoundingClientRect().top -
        24;
      scrollContainer.scrollTo({ top, behavior });
    } else {
      window.scrollTo({
        top: window.scrollY + target.getBoundingClientRect().top - 24,
        behavior,
      });
    }
  };

  const openProject = (project: ProjectItem) => setSelectedProject(project);
  const openProjectIndex = selectedProject
    ? Math.max(0, projectItems.findIndex((project) => project.id === selectedProject.id))
    : 0;

  const sectionClick = (event: React.MouseEvent, index: number) => {
    if (!editable) return;
    event.stopPropagation();
    onSelectSection?.(index);
  };

  return (
    <MotionPreferenceProvider>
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
        <style>{`
          .ct-root { color: var(--ct-ink); background: var(--ct-paper); font-family: var(--ct-body-font); }
          .ct-root * { box-sizing: border-box; }
          .ct-terrain { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; color: var(--ct-ink); pointer-events: none; }
          .ct-wrap { width: min(100% - 2rem, 1280px); margin-inline: auto; }
          .ct-display { font-family: var(--ct-heading-font); font-weight: 800; letter-spacing: -.065em; line-height: .88; text-transform: uppercase; }
          .ct-eyebrow { display: flex; align-items: center; gap: .75rem; color: var(--ct-teal); font-size: .72rem; font-weight: 700; letter-spacing: .14em; line-height: 1.4; text-transform: uppercase; }
          .ct-eyebrow-line { display: inline-block; width: 2rem; height: 1px; background: currentColor; }
          .ct-nav-wrap { position: sticky; top: 1rem; z-index: 40; display: flex; justify-content: center; padding: 1rem 1rem 0; }
          .ct-nav { display: flex; align-items: center; gap: .2rem; max-width: 100%; padding: .42rem; border: 1px solid rgba(255,255,255,.82); border-radius: 999px; background: rgba(255,255,255,.74); box-shadow: 0 12px 34px rgba(11,16,38,.08), inset 0 1px rgba(255,255,255,.9); backdrop-filter: blur(18px); }
          .ct-brand { max-width: min(28vw, 14rem); overflow: hidden; padding: .7rem .95rem; color: var(--ct-ink); font-family: var(--ct-heading-font); font-size: .85rem; font-weight: 800; letter-spacing: -.035em; text-overflow: ellipsis; text-transform: uppercase; white-space: nowrap; }
          .ct-nav-link { border-radius: 999px; padding: .72rem .88rem; color: var(--ct-ink); font-size: .88rem; text-decoration: none; transition: background-color .22s ease, color .22s ease; white-space: nowrap; }
          .ct-nav-link:hover, .ct-nav-link[data-active="true"] { background: rgba(11,16,38,.07); }
          .ct-nav-contact { display: inline-flex; align-items: center; gap: .4rem; border-radius: 999px; padding: .72rem 1rem; background: var(--ct-dark); color: #fff; font-size: .88rem; font-weight: 600; text-decoration: none; transition: transform .24s cubic-bezier(.16,1,.3,1), background-color .2s ease; white-space: nowrap; }
          .ct-nav-contact:hover { transform: translateY(-2px); background: var(--ct-teal); }
          .ct-mobile-nav { display: none; }
          .ct-hero { position: relative; min-height: min(920px, calc(100svh - 1rem)); display: grid; align-items: center; padding: 5rem 0 4rem; }
          @keyframes ctAuraBreathe { 0%, 100% { transform: scale(.96); } 50% { transform: scale(1.04); } }
          @keyframes ctAuraOrbit { to { transform: rotate(360deg); } }
          .ct-hero-grid { display: grid; grid-template-columns: minmax(0,1.08fr) minmax(230px,.88fr) minmax(210px,.72fr); align-items: center; gap: clamp(1.25rem,3vw,3.8rem); }
          .ct-hero-copy { position: relative; z-index: 2; padding-block: 2.5rem; }
          .ct-hero-kicker { margin-bottom: 1.2rem; color: var(--ct-teal); font-size: .75rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
          .ct-hero-name { max-width: 8ch; margin: 0; font-size: clamp(4.4rem, 8.6vw, 8.4rem); overflow-wrap: anywhere; }
          .ct-hero-meta { display: grid; gap: .8rem; margin-top: 2.1rem; }
          .ct-meta-line { display: flex; align-items: flex-start; gap: .7rem; color: var(--ct-ink); font-size: .86rem; letter-spacing: .035em; line-height: 1.55; text-transform: uppercase; }
          .ct-meta-line svg { flex: 0 0 auto; margin-top: .13rem; color: var(--ct-teal); }
          .ct-portrait-wrap { position: relative; align-self: end; display: flex; justify-content: center; min-width: 0; }
          .ct-portrait { position: relative; width: min(100%, 410px); aspect-ratio: .77; }
          .ct-portrait .ct-portrait-image { position: absolute; inset: 0; overflow: hidden; clip-path: polygon(8px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 8px); }
          .ct-portrait .ct-portrait-image > div { width: 100%; height: 100%; }
          .ct-portrait img { object-position: center top; }
          .ct-aura { position: absolute; inset: 6% -12% 3%; border: 1px solid color-mix(in srgb, var(--ct-teal) 26%, transparent); border-radius: 48% 52% 43% 57%; filter: blur(1px); transform: rotate(-12deg); transition: opacity .35s ease, transform .7s cubic-bezier(.16,1,.3,1); animation: ctAuraBreathe 5s ease-in-out infinite; }
          .ct-aura::before, .ct-aura::after { position: absolute; inset: 6%; border: 1px solid color-mix(in srgb, var(--ct-teal) 16%, transparent); border-radius: 52% 48% 58% 42%; content: ""; }
          .ct-aura::after { inset: 12%; transform: rotate(22deg); }
          .ct-aura[data-enabled="false"] { opacity: 0; transform: scale(.9) rotate(0); animation: none; }
          .ct-aura-orbit { position: absolute; inset: 2% -18%; border: 1px dashed color-mix(in srgb, var(--ct-teal) 26%, transparent); border-radius: 50%; pointer-events: none; animation: ctAuraOrbit 36s cubic-bezier(.16,1,.3,1) infinite; }
          .ct-aura-orbit::after { position: absolute; top: 10%; right: 12%; width: 7px; height: 7px; border-radius: 50%; background: var(--ct-yellow); content: ""; }
          .ct-hud { position: relative; display: grid; gap: 1.25rem; align-self: center; padding-top: 1.5rem; }
          .ct-hud-panel { position: relative; padding: 1.1rem 1rem; }
          .ct-corners { position: relative; }
          .ct-corners::before, .ct-corners::after { position: absolute; top: 0; left: 0; width: 13px; height: 13px; border-top: 1px solid currentColor; border-left: 1px solid currentColor; content: ""; }
          .ct-corners::after { top: auto; bottom: 0; left: auto; right: 0; border: 0; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; }
          .ct-hud-label { color: var(--ct-teal); font-size: .68rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
          .ct-hud-value { margin-top: .55rem; font-family: var(--ct-heading-font); font-size: 1.2rem; font-weight: 600; line-height: 1.18; text-transform: uppercase; }
          .ct-hud-detail { margin-top: .3rem; color: var(--ct-muted); font-size: .82rem; line-height: 1.5; }
          .ct-sparkline { display: block; width: 100%; height: 2rem; margin-top: .3rem; overflow: visible; }
          .ct-glance { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: .5rem; margin-top: .8rem; }
          .ct-glance strong { display: block; margin-top: .25rem; font-family: var(--ct-heading-font); font-size: 1.65rem; line-height: 1; }
          .ct-glance span { color: var(--ct-muted); font-size: .62rem; letter-spacing: .07em; text-transform: uppercase; }
          .ct-hero-bottom { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 2rem; }
          .ct-aura-toggle { display: inline-flex; align-items: center; gap: .8rem; border: 0; padding: .35rem; background: transparent; color: var(--ct-ink); cursor: pointer; text-align: left; }
          .ct-aura-toggle-icon { display: grid; width: 2.7rem; height: 2.7rem; place-items: center; border: 1px solid var(--ct-ink); border-radius: 50%; }
          .ct-aura-toggle span:last-child { display: grid; gap: .1rem; font-size: .78rem; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; }
          .ct-aura-toggle small { color: var(--ct-muted); font-size: .7rem; font-weight: 400; letter-spacing: 0; text-transform: none; }
          .ct-outline-cta { display: inline-flex; align-items: center; gap: .7rem; border: 1px solid var(--ct-teal); padding: .95rem 1.1rem; color: var(--ct-teal); font-size: .78rem; font-weight: 700; letter-spacing: .08em; text-decoration: none; text-transform: uppercase; clip-path: polygon(0 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%); transition: background-color .2s ease, color .2s ease; }
          .ct-outline-cta:hover { background: var(--ct-teal); color: white; }
          .ct-section { position: relative; isolation: isolate; padding: clamp(5rem,10vw,9rem) 0; }
          .ct-section.ct-dark { color: #EEF3F4; background: var(--ct-dark); }
          .ct-section.ct-dark .ct-terrain { color: #EEF3F4; }
          .ct-section[data-selected="true"] { outline: 2px solid var(--ct-yellow); outline-offset: -2px; }
          .ct-section-inner { position: relative; z-index: 1; width: min(100% - 2rem, 1280px); margin-inline: auto; }
          .ct-section-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 2rem; margin-bottom: clamp(2.5rem,6vw,5rem); }
          .ct-section-heading h2 { max-width: 10ch; margin: .55rem 0 0; font-family: var(--ct-heading-font); font-size: clamp(3.2rem,8vw,7.4rem); font-weight: 800; letter-spacing: -.065em; line-height: .88; text-transform: uppercase; overflow-wrap: anywhere; }
          .ct-section-note { max-width: 22rem; padding-bottom: .4rem; color: var(--ct-muted); font-size: .95rem; line-height: 1.7; }
          .ct-dark .ct-section-note { color: #AEB8D0; }
          .ct-about-grid { display: grid; grid-template-columns: minmax(0,1.05fr) minmax(260px,.8fr); gap: clamp(2rem,7vw,7rem); align-items: start; }
          .ct-body-copy { color: var(--ct-muted); font-size: clamp(1rem,1.45vw,1.25rem); line-height: 1.8; }
          .ct-highlight-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); border-top: 1px solid var(--ct-rule); }
          .ct-highlight { min-width: 0; padding: 1.2rem .8rem 1.2rem 0; border-bottom: 1px solid var(--ct-rule); }
          .ct-highlight:nth-child(odd) { border-right: 1px solid var(--ct-rule); }
          .ct-highlight:nth-child(even) { padding-left: 1rem; }
          .ct-highlight strong { display: block; font-family: var(--ct-heading-font); font-size: clamp(1.1rem,2vw,1.6rem); line-height: 1.2; overflow-wrap: anywhere; }
          .ct-highlight span { display: block; margin-top: .45rem; color: var(--ct-muted); font-size: .7rem; letter-spacing: .1em; text-transform: uppercase; }
          .ct-contact-chips { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1.5rem; }
          .ct-contact-chip { display: inline-flex; align-items: center; gap: .45rem; max-width: 100%; border: 1px solid var(--ct-rule); padding: .6rem .75rem; color: var(--ct-ink); font-size: .76rem; overflow-wrap: anywhere; }
          .ct-skill-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 1.1rem; }
          .ct-skill-panel { min-width: 0; border-top: 1px solid var(--ct-rule); padding: 1.2rem 0 1.4rem; }
          .ct-skill-panel h3 { margin: 0 0 1rem; font-family: var(--ct-heading-font); font-size: clamp(1.3rem,2vw,1.8rem); line-height: 1.12; }
          .ct-skill-list { display: grid; gap: .55rem; }
          .ct-skill-item { display: flex; align-items: flex-start; gap: .65rem; color: var(--ct-muted); font-size: .9rem; line-height: 1.5; }
          .ct-skill-item svg { flex: 0 0 auto; margin-top: .15rem; color: var(--ct-teal); }
          .ct-timeline { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 1rem; }
          .ct-timeline-card { position: relative; min-width: 0; border-top: 1px solid var(--ct-rule); padding: 1.25rem 1rem 1.5rem 0; }
          .ct-timeline-period { color: var(--ct-teal); font-size: .7rem; font-weight: 700; letter-spacing: .13em; text-transform: uppercase; }
          .ct-timeline-card h3 { margin: .7rem 0 .25rem; font-family: var(--ct-heading-font); font-size: clamp(1.6rem,3vw,2.4rem); line-height: 1.04; overflow-wrap: anywhere; }
          .ct-timeline-org { color: var(--ct-muted); font-size: .83rem; font-weight: 600; }
          .ct-timeline-card p { color: var(--ct-muted); font-size: .88rem; line-height: 1.65; }
          .ct-timeline-card ul { display: grid; gap: .45rem; padding: 0; color: var(--ct-muted); font-size: .82rem; line-height: 1.55; list-style: none; }
          .ct-timeline-card li { display: flex; gap: .5rem; }
          .ct-timeline-card li::before { color: var(--ct-teal); content: "↗"; }
          .ct-project-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: clamp(2rem,4vw,4rem) 1.5rem; perspective: 1200px; }
          .ct-project { min-width: 0; }
          .ct-project-media { position: relative; aspect-ratio: 1.3; overflow: hidden; background: rgba(10,122,140,.08); clip-path: polygon(10px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 10px); }
          .ct-project-media > div, .ct-project-media img { width: 100%; height: 100%; }
          .ct-project-media img { object-fit: cover; }
          .ct-project-placeholder { display: grid; height: 100%; place-items: center; background: linear-gradient(135deg, color-mix(in srgb, var(--ct-teal) 18%, var(--ct-paper)), var(--ct-paper)); color: var(--ct-teal); }
          .ct-project-index { position: absolute; right: 0; top: 0; padding: .6rem .9rem; background: var(--ct-yellow); color: var(--ct-dark); font-family: var(--ct-heading-font); font-size: .8rem; font-weight: 800; }
          .ct-project-meta { margin-top: 1rem; color: var(--ct-teal); font-size: .68rem; font-weight: 700; letter-spacing: .13em; text-transform: uppercase; }
          .ct-project h3 { margin: .45rem 0; font-family: var(--ct-heading-font); font-size: clamp(1.8rem,3.4vw,3rem); font-weight: 800; letter-spacing: -.045em; line-height: .98; text-transform: uppercase; overflow-wrap: anywhere; }
          .ct-project-summary { color: var(--ct-muted); font-size: .9rem; line-height: 1.7; }
          .ct-project-tags { display: flex; flex-wrap: wrap; gap: .45rem; margin-top: .9rem; }
          .ct-project-tags span { border: 1px solid var(--ct-rule); padding: .35rem .5rem; color: var(--ct-muted); font-size: .65rem; letter-spacing: .06em; text-transform: uppercase; overflow-wrap: anywhere; }
          .ct-project-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .8rem; margin-top: 1rem; }
          .ct-project-button { display: inline-flex; align-items: center; gap: .5rem; border: 0; padding: .72rem .9rem; background: var(--ct-teal); color: #fff; cursor: pointer; font-size: .72rem; font-weight: 700; letter-spacing: .07em; text-decoration: none; text-transform: uppercase; clip-path: polygon(0 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%); transition: transform .24s cubic-bezier(.16,1,.3,1); }
          .ct-project-button:hover { transform: translateY(-2px); }
          .ct-project-link { color: var(--ct-muted); font-size: .74rem; font-weight: 600; text-decoration: none; text-transform: uppercase; }
          .ct-project-link:hover { color: var(--ct-teal); }
          .ct-contact-layout { display: grid; grid-template-columns: minmax(0,.8fr) minmax(0,1.2fr); gap: clamp(2rem,8vw,8rem); align-items: start; }
          .ct-contact-title { max-width: 7ch !important; color: #EEF3F4; font-size: clamp(4rem,10vw,9rem) !important; }
          .ct-contact-copy { max-width: 32rem; margin-top: 1.2rem; color: #AEB8D0; line-height: 1.7; }
          .ct-social-list { display: grid; }
          .ct-social-link { display: grid; grid-template-columns: minmax(6rem,.35fr) minmax(0,1fr) auto; align-items: center; gap: 1rem; min-width: 0; border-block-end: 1px solid rgba(238,243,244,.18); padding: 1.1rem .5rem; color: #EEF3F4; text-decoration: none; transition: background-color .2s ease, padding .25s cubic-bezier(.16,1,.3,1); }
          .ct-social-link:first-child { border-top: 1px solid rgba(238,243,244,.18); }
          .ct-social-link:hover { padding-inline: 1rem; background: rgba(255,255,255,.04); }
          .ct-social-name { color: var(--ct-yellow); font-size: .7rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
          .ct-social-value { min-width: 0; font-size: clamp(.85rem,1.6vw,1.1rem); overflow-wrap: anywhere; }
          .ct-footer { display: flex; justify-content: space-between; gap: 1rem; margin-top: 5rem; border-top: 1px solid rgba(238,243,244,.22); padding-top: 1.2rem; color: #AEB8D0; font-size: .75rem; letter-spacing: .04em; }
          .ct-footer strong { color: #EEF3F4; font-family: var(--ct-heading-font); font-size: 1rem; font-weight: 800; text-transform: uppercase; }
          @media (max-width: 980px) {
            .ct-hero { min-height: auto; padding: 4rem 0 3rem; }
            .ct-hero-grid { grid-template-columns: minmax(0,1fr) minmax(0,.82fr); }
            .ct-hud { grid-column: 1 / -1; grid-template-columns: repeat(3,minmax(0,1fr)); padding-top: 0; }
            .ct-hud-panel { min-width: 0; }
            .ct-hero-name { font-size: clamp(4.2rem, 10vw, 7rem); }
          }
          @media (max-width: 700px) {
            .ct-wrap, .ct-section-inner { width: min(100% - 2rem, 1280px); }
            .ct-nav-wrap { top: .5rem; justify-content: stretch; padding: .5rem .75rem 0; }
            .ct-nav { width: 100%; justify-content: space-between; padding: .3rem; }
            .ct-nav-desktop { display: none; }
            .ct-mobile-nav { display: inline-flex; align-items: center; gap: .6rem; border: 0; border-radius: 999px; padding: .6rem .8rem; background: var(--ct-dark); color: white; font: inherit; }
            .ct-mobile-menu { position: absolute; top: calc(100% + .5rem); left: .75rem; right: .75rem; display: grid; gap: .25rem; border: 1px solid rgba(255,255,255,.9); border-radius: 1.25rem; padding: .65rem; background: rgba(255,255,255,.96); box-shadow: 0 18px 40px rgba(11,16,38,.12); backdrop-filter: blur(18px); }
            .ct-mobile-menu .ct-nav-link { display: block; padding: .8rem 1rem; }
            .ct-hero { padding: 3rem 0 4rem; }
            .ct-hero-grid { grid-template-columns: minmax(0,1fr); gap: 1.5rem; }
            .ct-hero-copy { padding: 2rem 0 0; }
            .ct-hero-name { max-width: 9ch; font-size: clamp(4.2rem, 18vw, 6.4rem); }
            .ct-hero-meta { gap: .55rem; margin-top: 1.35rem; }
            .ct-portrait-wrap { justify-content: center; }
            .ct-portrait { width: min(75vw, 330px); }
            .ct-hud { grid-template-columns: minmax(0,1fr); gap: .5rem; }
            .ct-hud-panel { padding: .9rem .8rem; }
            .ct-hud-panel:nth-child(2) { display: none; }
            .ct-hero-bottom { align-items: flex-start; margin-top: 1.2rem; }
            .ct-outline-cta { padding: .8rem .7rem; font-size: .68rem; }
            .ct-section { padding: 4.5rem 0; }
            .ct-section-heading { display: block; margin-bottom: 2rem; }
            .ct-section-heading h2 { font-size: clamp(3rem,15vw,5rem); }
            .ct-section-note { margin-top: 1rem; }
            .ct-about-grid, .ct-contact-layout { grid-template-columns: minmax(0,1fr); gap: 2rem; }
            .ct-skill-grid, .ct-timeline, .ct-project-grid { grid-template-columns: minmax(0,1fr); }
            .ct-project-media { aspect-ratio: 1.12; }
            .ct-contact-title { font-size: clamp(4rem,18vw,6.8rem) !important; }
            .ct-social-link { grid-template-columns: 5.2rem minmax(0,1fr) auto; gap: .55rem; padding-inline: 0; }
            .ct-footer { display: grid; margin-top: 3rem; }
          }
          @media (prefers-reduced-motion: reduce) {
            .ct-root *, .ct-root *::before, .ct-root *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
            .ct-aura, .ct-aura-orbit { animation: none !important; }
          }
        `}</style>

        <BackgroundIllustrationLayer
          config={theme.backgroundIllustration}
          primaryColor={palette.teal}
        />
        <DecorationLayer
          decorations={hero?.decorations ?? []}
          primaryColor={palette.teal}
          secondaryColor={palette.yellow}
        />
        <VisualEffectsLayer
          effects={theme.effects}
          primaryColor={palette.teal}
          secondaryColor={palette.yellow}
        />
        <TerrainLines />
        <div className="ct-nav-wrap">
          <nav className="ct-nav" aria-label="Portfolio sections">
            <button
              type="button"
              className="ct-brand"
              onClick={() => scrollToSection('hero', sections.findIndex((s) => s.type === 'hero'))}
            >
              {name}
            </button>
            <div className="ct-nav-desktop flex items-center gap-0.5">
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
              {contact && (
                <button
                  type="button"
                  className="ct-nav-contact"
                  onClick={() => scrollToSection(firstSectionIds[sections.indexOf(contact)], sections.indexOf(contact))}
                >
                  Contact <ArrowUpRight size={15} strokeWidth={1.5} />
                </button>
              )}
            </div>
            <button
              type="button"
              className="ct-mobile-nav"
              aria-expanded={menuOpen}
              aria-controls="ct-mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={17} /> : <Menu size={17} />}
              <span>{menuOpen ? 'Đóng' : 'Mục lục'}</span>
            </button>
            {menuOpen && (
              <div id="ct-mobile-menu" className="ct-mobile-menu">
                {navItems.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className="ct-nav-link text-left"
                    data-active={activeSectionId === item.id}
                    onClick={() => scrollToSection(item.id, item.index)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </nav>
        </div>

        <section
          id="hero"
          data-ct-observed-section="hero"
          data-section-type="hero"
          data-selected={editable && activeSectionIndex === sections.findIndex((s) => s.type === 'hero')}
          className="ct-hero"
          onClick={(event) => sectionClick(event, sections.findIndex((s) => s.type === 'hero'))}
        >
          <div className="ct-wrap">
            <div className="ct-hero-grid">
              <ContourReveal root={scrollContainer} className="ct-hero-copy">
                <p className="ct-hero-kicker">{hero?.headline || 'Portfolio / 2026'}</p>
                <h1 className="ct-display ct-hero-name">{name}</h1>
                <div className="ct-hero-meta">
                  {about?.contactInfo?.location && (
                    <p className="ct-meta-line">
                      <MapPin size={16} strokeWidth={1.5} />
                      {about.contactInfo.location}
                    </p>
                  )}
                  <p className="ct-meta-line">
                    <GraduationCap size={16} strokeWidth={1.5} />
                    {role}
                  </p>
                  {hero?.quickTags?.slice(0, 3).map((tag) => (
                    <p className="ct-meta-line" key={tag}>
                      <Code2 size={15} strokeWidth={1.5} />
                      {tag}
                    </p>
                  ))}
                </div>
              </ContourReveal>

              <ContourReveal root={scrollContainer} delay={0.12} className="ct-portrait-wrap">
                <div className="ct-portrait">
                  <div
                    aria-hidden="true"
                    className={`ct-aura ${auraEnabled ? 'opacity-100' : 'opacity-0'}`}
                    data-testid="contour-hero-aura"
                    data-enabled={auraEnabled}
                  />
                  <div className="ct-aura-orbit" data-testid="contour-hero-orbit" aria-hidden="true" />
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
                      primaryColor={palette.teal}
                      secondaryColor={palette.ink}
                      surfaceColor={palette.paper}
                      enableTilt={Boolean(theme.effects?.enableTilt)}
                      enableGlow={Boolean(theme.effects?.enableGlow && auraEnabled)}
                      className="h-full w-full"
                    />
                  </figure>
                </div>
              </ContourReveal>

              <ContourReveal root={scrollContainer} delay={0.2} direction="left" className="ct-hud">
                <CornerFrame>
                  <div className="ct-hud-panel">
                    <p className="ct-hud-label">Hiện tại</p>
                    <p className="ct-hud-value">{role}</p>
                    <p className="ct-hud-detail">{about?.contactInfo?.location || 'Sẵn sàng kết nối'}</p>
                  </div>
                </CornerFrame>
                <CornerFrame>
                  <div className="ct-hud-panel">
                    <p className="ct-hud-label">Điểm nhấn</p>
                    <p className="ct-hud-value">{projectItems[0]?.title || 'Dự án tiêu biểu'}</p>
                    <p className="ct-hud-detail">{projectItems[0]?.category || 'Sản phẩm & trải nghiệm'}</p>
                    <svg className="ct-sparkline" viewBox="0 0 180 34" aria-hidden="true">
                      <path d="M2 28 28 22 52 24 78 12 103 17 127 7 151 11 178 3" fill="none" stroke="var(--ct-ink)" strokeWidth="1.5" />
                    </svg>
                  </div>
                </CornerFrame>
                <CornerFrame>
                  <div className="ct-hud-panel">
                    <p className="ct-hud-label">Tổng quan</p>
                    <div className="ct-glance">
                      <div><span>Dự án</span><strong>{projectCount}</strong></div>
                      <div><span>Kỹ năng</span><strong>{skillCount}</strong></div>
                      <div><span>Học vấn</span><strong>{education?.items?.length ?? 0}</strong></div>
                    </div>
                  </div>
                </CornerFrame>
              </ContourReveal>
            </div>

            <ContourReveal root={scrollContainer} delay={0.28} className="ct-hero-bottom">
              <button
                type="button"
                className="ct-aura-toggle"
                aria-pressed={auraEnabled}
                onClick={(event) => {
                  event.stopPropagation();
                  setAuraEnabled((enabled) => !enabled);
                }}
              >
                <span className="ct-aura-toggle-icon"><Sparkles size={17} strokeWidth={1.5} /></span>
                <span>{auraEnabled ? 'HIDE AURA' : 'SHOW AURA'}<small>Toggle aura</small></span>
              </button>
              {primaryHeroHref && !primaryHeroHref.startsWith('#') ? (
                <a className="ct-outline-cta" href={primaryHeroHref} target={primaryHeroHref.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                  {primaryHeroCta?.label || 'Xem dự án'} <ArrowUpRight size={16} strokeWidth={1.5} />
                </a>
              ) : (
                <button type="button" className="ct-outline-cta" onClick={() => scrollToSection(primaryHeroTargetId, primaryHeroSectionIndex >= 0 ? primaryHeroSectionIndex : undefined)}>
                  {primaryHeroCta?.label || 'Xem dự án'} <ArrowUpRight size={16} strokeWidth={1.5} />
                </button>
              )}
            </ContourReveal>
          </div>
        </section>

        <main>
          {sections.map((section, index) => {
            if (section.type === 'hero') return null;
            const id = firstSectionIds[index];
            const selected = editable && activeSectionIndex === index;
            const sectionStyle: React.CSSProperties = {
              backgroundColor: section.backgroundColor || undefined,
              color: section.textColor || undefined,
              fontFamily: section.bodyFont ? getFontStack(section.bodyFont) : undefined,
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
              onClick: (event: React.MouseEvent<HTMLElement>) => sectionClick(event, index),
            };

            if (section.type === 'about') {
              return (
                <section {...commonProps}>
                  <TerrainLines dark={false} />
                  <div className="ct-section-inner">
                    <ContourReveal root={scrollContainer}>
                      <SectionTitle index={index + 1} eyebrow="Profile" title={title} />
                    </ContourReveal>
                    <div className="ct-about-grid">
                      <ContourReveal root={scrollContainer} delay={0.08}>
                        <p className="ct-body-copy">{section.biography || hero?.shortBio}</p>
                        <div className="ct-contact-chips">
                          {section.contactInfo?.location && <span className="ct-contact-chip"><MapPin size={14} />{section.contactInfo.location}</span>}
                          {section.contactInfo?.email && <a className="ct-contact-chip" href={safeHref(`mailto:${section.contactInfo.email}`)}><Mail size={14} />{section.contactInfo.email}</a>}
                          {section.contactInfo?.website && <a className="ct-contact-chip" href={safeHref(section.contactInfo.website)} target="_blank" rel="noreferrer"><ExternalLink size={14} />Website</a>}
                        </div>
                      </ContourReveal>
                      <ContourReveal root={scrollContainer} delay={0.14} direction="left">
                        <div className="ct-highlight-grid">
                          {(section.highlights || []).map((highlight, itemIndex) => (
                            <div className="ct-highlight" key={`${highlight.label}-${itemIndex}`}>
                              <strong>{highlight.value}</strong>
                              <span>{highlight.label}</span>
                            </div>
                          ))}
                          {!section.highlights?.length && (
                            <div className="ct-highlight"><strong>{role}</strong><span>Định hướng</span></div>
                          )}
                        </div>
                      </ContourReveal>
                    </div>
                  </div>
                </section>
              );
            }

            if (section.type === 'skills') {
              return (
                <section {...commonProps}>
                  <TerrainLines />
                  <div className="ct-section-inner">
                    <ContourReveal root={scrollContainer}>
                      <SectionTitle index={index + 1} eyebrow="Capabilities" title={title} />
                    </ContourReveal>
                    <div className="ct-skill-grid">
                      {visibleSkillCategories.map(({ category }, categoryIndex) => (
                        <ContourReveal root={scrollContainer} key={`${category.name}-${categoryIndex}`} delay={categoryIndex * 0.06}>
                          <article className="ct-skill-panel">
                            <p className="ct-eyebrow">Area / {String(categoryIndex + 1).padStart(2, '0')}</p>
                            <h3>{category.name}</h3>
                            <div className="ct-skill-list">
                              {category.skills.map((skill, skillIndex) => (
                                <div className="ct-skill-item" key={`${skill.name}-${skillIndex}`}>
                                  <Check size={15} strokeWidth={1.5} />
                                  <span>{skill.name}</span>
                                </div>
                              ))}
                            </div>
                          </article>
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
                        eyebrow={isExperience ? 'Experience' : 'Education'}
                        title={title}
                      />
                    </ContourReveal>
                    <div className="ct-timeline">
                      {entries.map((item, entryIndex) => (
                        <ContourReveal root={scrollContainer} key={`${item.period}-${entryIndex}`} delay={entryIndex * 0.06}>
                          <article className="ct-timeline-card">
                            <span className="ct-timeline-period">{item.period}</span>
                            <h3>{isExperience ? (item as ExperienceSection['items'][number]).role : (item as EducationSection['items'][number]).degree}</h3>
                            <span className="ct-timeline-org">
                              {isExperience
                                ? (item as ExperienceSection['items'][number]).organization
                                : (item as EducationSection['items'][number]).school}
                            </span>
                            {isExperience ? (
                              <>
                                {(item as ExperienceSection['items'][number]).description && <p>{(item as ExperienceSection['items'][number]).description}</p>}
                                {!!(item as ExperienceSection['items'][number]).achievements?.length && (
                                  <ul>{(item as ExperienceSection['items'][number]).achievements?.map((achievement) => <li key={achievement}>{achievement}</li>)}</ul>
                                )}
                              </>
                            ) : (
                              <>
                                {(item as EducationSection['items'][number]).gpaOrHonors && <p>{(item as EducationSection['items'][number]).gpaOrHonors}</p>}
                                {(item as EducationSection['items'][number]).details && <p>{(item as EducationSection['items'][number]).details}</p>}
                              </>
                            )}
                          </article>
                        </ContourReveal>
                      ))}
                    </div>
                  </div>
                </section>
              );
            }

            if (section.type === 'projects') {
              return (
                <section {...commonProps}>
                  <TerrainLines />
                  <div className="ct-section-inner">
                    <ContourReveal root={scrollContainer}>
                      <SectionTitle index={index + 1} eyebrow="Selected work" title={title} />
                      {section.subtitle && <p className="ct-section-note mb-10">{section.subtitle}</p>}
                    </ContourReveal>
                    <div className="ct-project-grid">
                      {section.projects.map((project, projectIndex) => {
                        const media = project.media?.[0];
                        const mediaUrl = safeImageUrl(media?.url);
                        return (
                          <ContourReveal
                            root={scrollContainer}
                            key={project.id}
                            delay={(projectIndex % 2) * 0.08}
                            effect="coverflow"
                            once={false}
                            direction={projectIndex % 2 === 0 ? 'left' : 'right'}
                          >
                            <article className="ct-project">
                              <div className="ct-project-media">
                                {media && mediaUrl ? (
                                  <MediaFrame
                                    media={{ ...media, url: mediaUrl }}
                                    variant="rounded-card"
                                    aspectClass="h-full w-full"
                                    radiusClass="rounded-none"
                                    primaryColor={palette.teal}
                                    secondaryColor={palette.ink}
                                    surfaceColor={palette.paper}
                                    editable={editable}
                                    isGenerating={generatingProjectId === project.id}
                                    compactBadge
                                    className="h-full border-0 shadow-none"
                                    onClick={() => openProject(project)}
                                    onRegenerateAiImage={
                                      onRegenerateProjectImage
                                        ? () => onRegenerateProjectImage(project.id)
                                        : undefined
                                    }
                                    onSwitchToDocx={
                                      onSwitchProjectImageSource
                                        ? () => onSwitchProjectImageSource(project.id, 'docx')
                                        : undefined
                                    }
                                  />
                                ) : (
                                  <button
                                    type="button"
                                    className="ct-project-placeholder w-full border-0"
                                    aria-label={`Xem chi tiết ${project.title}`}
                                    onClick={() => openProject(project)}
                                  >
                                    <Code2 size={42} strokeWidth={1} />
                                  </button>
                                )}
                                <span className="ct-project-index">{String(projectIndex + 1).padStart(2, '0')}</span>
                              </div>
                              <p className="ct-project-meta">{project.category || 'Project'} · {project.tags?.[0] || 'Selected work'}</p>
                              <h3>{project.title}</h3>
                              <p className="ct-project-summary">{project.summary || project.assignmentBrief}</p>
                              {!!project.tags?.length && (
                                <div className="ct-project-tags">
                                  {project.tags.slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}
                                </div>
                              )}
                              <div className="ct-project-actions">
                                <button type="button" className="ct-project-button" onClick={() => openProject(project)}>
                                  Xem chi tiết <ArrowUpRight size={15} strokeWidth={1.5} />
                                </button>
                                {project.links?.filter((link) => safeHref(link.url)).slice(0, 1).map((link) => (
                                  <a className="ct-project-link" href={safeHref(link.url)} target="_blank" rel="noreferrer" key={link.url}>
                                    {link.label || 'Mở dự án'} <ExternalLink size={13} className="inline" />
                                  </a>
                                ))}
                              </div>
                            </article>
                          </ContourReveal>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            }

            if (section.type === 'contact') {
              const socialLinks = about?.contactInfo?.socials ?? [];
              const email = about?.contactInfo?.email;
              const links = [
                ...(email ? [{ label: 'Email', url: `mailto:${email}` }] : []),
                ...socialLinks,
              ].filter((link) => safeHref(link.url));
              return (
                <section {...commonProps}>
                  <TerrainLines dark />
                  <div className="ct-section-inner">
                    <ContourReveal root={scrollContainer}>
                      <div className="ct-contact-layout">
                        <div>
                          <p className="ct-eyebrow"><span>{String(index + 1).padStart(2, '0')}</span><span aria-hidden="true" className="ct-eyebrow-line" />Get in touch</p>
                          <h2 className="ct-display ct-contact-title mt-3">{section.thankYouMessage || title}</h2>
                          <p className="ct-contact-copy">{section.subtitle || 'Cảm ơn bạn đã ghé thăm portfolio. Hãy kết nối để cùng trao đổi về những ý tưởng mới.'}</p>
                        </div>
                        <div className="ct-social-list">
                          {links.map((link, linkIndex) => (
                            <a className="ct-social-link" href={safeHref(link.url)} target={link.url?.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer" key={`${link.url}-${linkIndex}`}>
                              <span className="ct-social-name">{'label' in link ? link.label : link.platform}</span>
                              <span className="ct-social-value">{link.url?.replace(/^https?:\/\//, '')}</span>
                              <ArrowUpRight size={18} strokeWidth={1.5} />
                            </a>
                          ))}
                          {!links.length && (
                            <a className="ct-social-link" href={safeHref(hero?.ctaButtons?.find((button) => safeHref(button.href))?.href) || '#hero'}>
                              <span className="ct-social-name">Kết nối</span>
                              <span className="ct-social-value">{hero?.ctaButtons?.[0]?.label || 'Liên hệ với tôi'}</span>
                              <ArrowUpRight size={18} strokeWidth={1.5} />
                            </a>
                          )}
                        </div>
                      </div>
                    </ContourReveal>
                    <footer className="ct-footer">
                      <strong>{name}</strong>
                      <span>
                        {[section.courseInfo?.courseCode, section.courseInfo?.institution]
                          .filter(Boolean)
                          .join(' · ') || role}
                      </span>
                    </footer>
                  </div>
                </section>
              );
            }

            return null;
          })}
        </main>

        {selectedProject && (
          <AssignmentDetailModal
            project={selectedProject}
            allProjects={projectItems}
            currentIndex={openProjectIndex}
            onNavigateProject={(nextProject) => setSelectedProject(nextProject)}
            theme={theme}
            onClose={() => setSelectedProject(null)}
          />
        )}
      </div>
    </MotionPreferenceProvider>
  );
};
