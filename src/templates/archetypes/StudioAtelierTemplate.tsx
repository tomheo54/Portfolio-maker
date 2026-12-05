'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  ExternalLink,
  FileText,
  GraduationCap,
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
  HeroSection,
  PortfolioSection,
  ProjectItem,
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

const BILINGUAL_NAV_META: Record<
  PortfolioSection['type'],
  { kanji: string; label: string; eyebrow: string }
> = {
  hero: { kanji: '序', label: 'Intro', eyebrow: '00 / 序 • MỞ ĐẦU' },
  about: { kanji: '私', label: 'About', eyebrow: '01 / 私 • GIỚI THIỆU' },
  experience: { kanji: '略歴', label: 'Bio', eyebrow: '02 / 略歴 • KINH NGHIỆM' },
  education: { kanji: '学', label: 'Study', eyebrow: '03 / 学 • HỌC VẤN' },
  projects: { kanji: '案件', label: 'Projects', eyebrow: '04 / 案件 • DỰ ÁN TIÊU BIỂU' },
  skills: { kanji: '技能', label: 'Skills', eyebrow: '05 / 技能 • KỸ NĂNG' },
  contact: { kanji: '連絡', label: 'Contact', eyebrow: '06 / 連絡 • LIÊN HỆ' },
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

function mixAlpha(color: string, percent: number, fallback = '#F5EFE6'): string {
  const safe = color?.trim() || fallback;
  return `color-mix(in srgb, ${safe} ${percent}%, transparent)`;
}

export function StudioAtelierTemplate({
  document: doc,
  editable = false,
  activeSectionIndex = null,
  onSelectSection,
}: ArchetypeTemplateProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [modalProjects, setModalProjects] = useState<ProjectItem[]>([]);
  const [selectedProjectIndex, setSelectedProjectIndex] = useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('Tất cả');
  const [visibleSectionIdx, setVisibleSectionIdx] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const { theme, sections, profileOwner } = doc;
  const tokens = getThemeTokens(theme);

  const ink = theme.backgroundColor || '#0B0908';
  const surface = theme.surfaceColor || '#161210';
  const shu = theme.primaryColor || '#C2311F';
  const gold = theme.secondaryColor || '#C9A456';
  const bone = theme.textColor || '#F5EFE6';
  const lineLight = mixAlpha(bone, 14);

  const heroSec = sections.find((s): s is HeroSection => s.type === 'hero');
  const aboutSec = sections.find((s): s is AboutSection => s.type === 'about');

  const email = aboutSec?.contactInfo?.email?.trim();
  const safeEmailHref = email ? sanitizeHref(`mailto:${email}`) : undefined;
  const socials = aboutSec?.contactInfo?.socials ?? [];

  const displayName =
    heroSec?.fullName || profileOwner?.fullName || doc.seo?.title || 'Studio Atelier';
  const dynamicRole =
    heroSec?.roleTitle || profileOwner?.roleTitle || 'Creative Atelier';

  const headingFontStack = getFontStack(theme.headingFont || 'Playfair Display');
  const bodyFontStack = getFontStack(theme.bodyFont || 'Plus Jakarta Sans');
  const topTocActive = !editable && theme.tableOfContents?.placement === 'top';

  // Track visible section for active vermilion masthead bar
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const els = Array.from(
      root.querySelectorAll<HTMLElement>('[data-sa-section-idx]')
    );
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const raw = entry.target.getAttribute('data-sa-section-idx');
            const parsed = raw ? Number.parseInt(raw, 10) : NaN;
            if (!Number.isNaN(parsed)) {
              setVisibleSectionIdx(parsed);
            }
          }
        }
      },
      { threshold: 0.28 }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections.length]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const navItems = useMemo(() => {
    const seen = new Set<PortfolioSection['type']>();
    const items: Array<{
      idx: number;
      type: PortfolioSection['type'];
      anchorId: string;
      kanji: string;
      label: string;
    }> = [];
    sections.forEach((sec, idx) => {
      if (seen.has(sec.type)) return;
      seen.add(sec.type);
      const meta = BILINGUAL_NAV_META[sec.type];
      items.push({
        idx,
        type: sec.type,
        anchorId: sec.type,
        kanji: meta.kanji,
        label: meta.label,
      });
    });
    return items;
  }, [sections]);

  const currentNavIdx =
    editable && typeof activeSectionIndex === 'number' && activeSectionIndex >= 0
      ? activeSectionIndex
      : visibleSectionIdx;

  const jumpToSection = (anchorId: string, idx: number) => {
    setMobileMenuOpen(false);
    if (editable && onSelectSection) {
      onSelectSection(idx);
    }
    const el = window.document.getElementById(anchorId);
    if (el) {
      const rect = el.getBoundingClientRect();
      const targetY = window.scrollY + rect.top - (topTocActive ? 88 : 76);
      window.scrollTo({
        top: Math.max(0, targetY),
        behavior: 'smooth',
      });
    }
  };

  const openProjectModal = (projects: ProjectItem[], proj: ProjectItem) => {
    const idx = projects.findIndex((p) => p.id === proj.id);
    setModalProjects(projects);
    setSelectedProjectIndex(idx >= 0 ? idx : 0);
    setSelectedProject(proj);
  };

  const seenSectionTypes = new Set<PortfolioSection['type']>();

  const rootClasses = [
    'theme-studio-atelier relative min-h-screen w-full overflow-x-clip antialiased',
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
        backgroundColor: ink,
        color: bone,
        fontFamily: bodyFontStack,
        ['--font-heading' as string]: headingFontStack,
        ...tokens.cssVariables,
      }}
    >
      <style>{`
        @keyframes saTwinkle {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.55; transform: scale(0.92); }
        }
        .sa-twinkle { animation: saTwinkle 4.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .sa-twinkle { animation: none !important; }
        }
      `}</style>

      {/* Contained Background & Visual Effects Layers (never fixed inset-0) */}
      <BackgroundIllustrationLayer
        config={theme.backgroundIllustration}
        primaryColor={gold}
      />
      <VisualEffectsLayer
        effects={theme.effects}
        primaryColor={shu}
        secondaryColor={gold}
      />

      {/* Contained Film Grain Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 opacity-[0.09]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 1.4 -0.2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: '180px 180px',
        }}
      />

      {/* Contained Radial Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'radial-gradient(120% 90% at 50% 45%, transparent 55%, rgba(0,0,0,0.52) 100%)',
        }}
      />

      {/* Bilingual Stacked Kanji + Label Masthead */}
      <header
        className={`${
          topTocActive ? 'relative lg:pt-14' : 'sticky top-0'
        } z-30 border-b backdrop-blur-md`}
        style={{
          backgroundColor: `color-mix(in srgb, ${ink} 88%, transparent)`,
          borderColor: lineLight,
        }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-[#F5EFE6] shadow-lg"
              style={{
                background: `radial-gradient(circle at 40% 35%, ${shu}, #8E1F13)`,
                boxShadow: `0 0 0 1px ${mixAlpha(gold, 55)}, 0 0 24px ${mixAlpha(shu, 45)}`,
              }}
            >
              集
            </span>
            <div className="min-w-0">
              <p
                className="truncate text-sm font-bold tracking-wide sm:text-base"
                style={{ fontFamily: headingFontStack }}
              >
                {displayName}
              </p>
              <p
                className="truncate text-[10px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: gold }}
              >
                {dynamicRole}
              </p>
            </div>
          </div>

          {/* Desktop Bilingual Stacked Nav */}
          <nav
            aria-label="Điều hướng Studio Atelier"
            className="hidden items-center gap-6 sm:flex"
          >
            {navItems
              .filter((item) => item.type !== 'hero')
              .map((item) => {
                const isActive = currentNavIdx === item.idx;
                return (
                  <a
                    key={`sa-nav-${item.type}`}
                    href={`#${item.anchorId}`}
                    onClick={(e) => {
                      e.preventDefault();
                      jumpToSection(item.anchorId, item.idx);
                    }}
                    aria-current={isActive ? 'location' : undefined}
                    className="group relative flex cursor-pointer flex-col items-center pb-1.5 text-center transition-opacity hover:opacity-100"
                    style={{ opacity: isActive ? 1 : 0.72 }}
                  >
                    <span
                      className="text-[10px] font-bold leading-none tracking-widest"
                      style={{ color: isActive ? shu : gold }}
                    >
                      {item.kanji}
                    </span>
                    <span className="mt-1 text-[11px] font-semibold tracking-wider">
                      {item.label}
                    </span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                        style={{ backgroundColor: shu }}
                      />
                    )}
                  </a>
                );
              })}
          </nav>

          {/* < sm Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border sm:hidden"
            style={{
              borderColor: mixAlpha(gold, 40),
              backgroundColor: surface,
              color: bone,
            }}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer (< sm) */}
        {mobileMenuOpen && (
          <div
            className="border-t px-4 py-3 sm:hidden"
            style={{ backgroundColor: surface, borderColor: lineLight }}
          >
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const isActive = currentNavIdx === item.idx;
                return (
                  <a
                    key={`sa-mnav-${item.type}`}
                    href={`#${item.anchorId}`}
                    onClick={(e) => {
                      e.preventDefault();
                      jumpToSection(item.anchorId, item.idx);
                    }}
                    className="flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-semibold"
                    style={{
                      borderColor: isActive ? shu : lineLight,
                      backgroundColor: isActive ? mixAlpha(shu, 18) : 'transparent',
                    }}
                  >
                    <span>
                      <span className="mr-1.5 font-bold" style={{ color: gold }}>
                        {item.kanji}
                      </span>
                      {item.label}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Dynamic User-Ordered Sections */}
      <main className="relative z-20 mx-auto max-w-6xl px-4 sm:px-6">
        {sections.map((section, idx) => {
          const isFirstOfType = !seenSectionTypes.has(section.type);
          seenSectionTypes.add(section.type);

          const meta = BILINGUAL_NAV_META[section.type];
          const customBg = section.backgroundColor;
          const resolvedText =
            section.textColor ||
            (customBg ? (isDarkColor(customBg) ? '#F5EFE6' : '#18181B') : bone);
          const resolvedSurface = section.surfaceColor || surface;
          const resolvedLine = mixAlpha(resolvedText, 16);

          const secBodyFont = getFontStack(
            section.bodyFont ?? theme.bodyFont ?? 'Plus Jakarta Sans'
          );
          const secHeadingFont = getFontStack(
            section.headingFont ?? theme.headingFont ?? 'Playfair Display'
          );

          const isSelected = editable && activeSectionIndex === idx;

          const sectionStyle: React.CSSProperties = {
            backgroundColor: customBg || undefined,
            color: resolvedText,
            borderColor: resolvedLine,
            fontFamily: secBodyFont,
            ['--font-heading' as string]: secHeadingFont,
            ['--primary' as string]: section.accentColor ?? shu,
            ['--section-heading-color' as string]: section.headingColor,
            ['--section-text-color' as string]: section.textColor,
            ['--section-surface-color' as string]: section.surfaceColor,
          };

          const wrapperClass = [
            'relative overflow-hidden border-b py-14 sm:py-20 transition-all duration-200',
            editable
              ? 'cursor-pointer hover:ring-2 hover:ring-inset hover:ring-[#C9A456]/45'
              : '',
            isSelected ? 'ring-2 ring-inset ring-[#C9A456]' : '',
          ]
            .filter(Boolean)
            .join(' ');

          const renderSectionTags = () =>
            section.tags && section.tags.length > 0 ? (
              <div className="relative z-10 mt-8 flex flex-wrap gap-2">
                {section.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border px-3 py-1 text-[11px] font-semibold"
                    style={{
                      borderColor: mixAlpha(gold, 40),
                      color: gold,
                      backgroundColor: mixAlpha(gold, 10),
                    }}
                  >
                    #{tag.replace(/^#+/, '')}
                  </span>
                ))}
              </div>
            ) : null;

          const renderInner = () => {
            switch (section.type) {
              case 'hero': {
                const heroAvatar = sanitizeImageUrl(
                  section.avatar?.url || profileOwner?.avatarUrl
                );
                return (
                  <div className="relative">
                    {/* Inline SVG Full Moon Glow + Lacquer Torii Portal Backdrop */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
                    >
                      <svg
                        viewBox="0 0 1200 720"
                        preserveAspectRatio="xMidYMid slice"
                        className="h-full w-full"
                      >
                        <defs>
                          <radialGradient id={`saFullMoonGlow-${idx}`} cx="68%" cy="42%" r="36%">
                            <stop offset="0%" stopColor={bone} stopOpacity="0.22" />
                            <stop offset="38%" stopColor={gold} stopOpacity="0.12" />
                            <stop offset="100%" stopColor={ink} stopOpacity="0" />
                          </radialGradient>
                        </defs>
                        {/* Full Moon Halo & Disc */}
                        <rect width="1200" height="720" fill={`url(#saFullMoonGlow-${idx})`} />
                        <circle
                          cx="820"
                          cy="300"
                          r="165"
                          fill="none"
                          stroke={gold}
                          strokeOpacity="0.18"
                          strokeWidth="1.2"
                        />
                        <circle
                          cx="820"
                          cy="300"
                          r="138"
                          fill={bone}
                          fillOpacity="0.04"
                        />
                        {/* Lacquer Torii Architectural Portal Silhouette */}
                        <g opacity="0.22" stroke={shu} strokeWidth="3" fill="none">
                          {/* Kasagi (top curved lintel) */}
                          <path d="M 520 140 Q 820 170 1120 140" strokeWidth="7" strokeLinecap="round" />
                          {/* Shim木 / Nuki (secondary tie beam) */}
                          <line x1="575" y1="210" x2="1065" y2="210" strokeWidth="4" />
                          {/* Hashira (left & right pillars) */}
                          <line x1="650" y1="158" x2="640" y2="660" strokeWidth="5" />
                          <line x1="990" y1="158" x2="1000" y2="660" strokeWidth="5" />
                          {/* Gakuzuka (central tablet strut) */}
                          <rect x="804" y="158" width="32" height="52" stroke={gold} strokeWidth="2" />
                        </g>
                      </svg>
                    </div>

                    {/* Corner Atelier Ribbons (Desktop) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none relative z-10 mb-8 hidden items-center justify-between border-y py-2 font-mono text-[10px] uppercase tracking-[0.26em] md:flex"
                      style={{ borderColor: resolvedLine, color: gold }}
                    >
                      <span>ATELIER · {section.roleTitle || dynamicRole}</span>
                      <span>EDITION · ARCHIVE</span>
                    </div>

                    <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12">
                      <div className="space-y-6 lg:col-span-8">
                        <div className="flex items-center gap-2.5">
                          <Sparkles className="sa-twinkle h-4 w-4 shrink-0" style={{ color: gold }} />
                          <p
                            className="text-xs font-semibold uppercase tracking-[0.24em]"
                            style={{ color: gold }}
                          >
                            {section.roleTitle || dynamicRole}
                          </p>
                        </div>

                        <h1
                          className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl"
                          style={{ fontFamily: secHeadingFont }}
                        >
                          {section.headline}
                        </h1>

                        {section.shortBio && (
                          <p className="max-w-xl font-serif text-base italic leading-relaxed opacity-90 sm:text-lg">
                            {section.shortBio}
                          </p>
                        )}

                        {section.quickTags && section.quickTags.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {section.quickTags.map((tag, tIdx) => (
                              <span
                                key={tIdx}
                                className="rounded-full border px-3 py-1 text-[11px] font-medium"
                                style={{
                                  borderColor: mixAlpha(gold, 38),
                                  backgroundColor: mixAlpha(surface, 75),
                                }}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          <a
                            href="#projects"
                            onClick={(e) => {
                              e.preventDefault();
                              const pIdx = sections.findIndex((s) => s.type === 'projects');
                              jumpToSection('projects', pIdx >= 0 ? pIdx : 0);
                            }}
                            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#F5EFE6] transition-transform hover:-translate-y-0.5"
                            style={{
                              background: `radial-gradient(circle at 40% 35%, ${shu}, #8E1F13)`,
                              boxShadow: `0 0 0 1px ${mixAlpha(gold, 45)}, 0 12px 30px ${mixAlpha(shu, 35)}`,
                            }}
                          >
                            {section.ctaButtons?.[0]?.label || 'Xem tác phẩm'}
                            <ArrowUpRight className="h-4 w-4" />
                          </a>
                          {safeEmailHref && (
                            <a
                              href={safeEmailHref}
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] transition-colors hover:bg-white/5"
                              style={{ borderColor: mixAlpha(gold, 45), color: gold }}
                            >
                              <Mail className="h-3.5 w-3.5" />
                              Liên hệ
                            </a>
                          )}
                        </div>
                      </div>

                      {heroAvatar && (
                        <div className="flex justify-center lg:col-span-4 lg:justify-end">
                          <div
                            className="relative overflow-hidden rounded-full border p-2"
                            style={{
                              borderColor: mixAlpha(gold, 55),
                              boxShadow: `0 0 60px -10px ${mixAlpha(gold, 25)}`,
                              backgroundColor: mixAlpha(ink, 60),
                            }}
                          >
                            <img
                              src={heroAvatar}
                              alt={section.fullName || displayName}
                              className="h-56 w-56 rounded-full object-cover sm:h-72 sm:w-72"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              case 'about': {
                const learningGoals =
                  section.learningGoals || profileOwner?.learningGoals;
                const portfolioObjective =
                  section.portfolioObjective || profileOwner?.portfolioObjective;

                return (
                  <div className="grid gap-10 lg:grid-cols-12">
                    <div className="lg:col-span-4">
                      <p
                        className="text-sm font-semibold tracking-[0.2em]"
                        style={{ color: shu }}
                      >
                        {meta.eyebrow}
                      </p>
                      <h2
                        className="mt-2 text-3xl font-bold sm:text-4xl"
                        style={{ fontFamily: secHeadingFont }}
                      >
                        {section.title}
                      </h2>
                      {(section.contactInfo?.location ||
                        section.contactInfo?.phone ||
                        section.educationSchool) && (
                        <div className="mt-5 space-y-2 text-xs opacity-80">
                          {section.educationSchool && (
                            <p className="flex items-center gap-2">
                              <GraduationCap className="h-3.5 w-3.5 shrink-0" style={{ color: gold }} />
                              <span>
                                {section.educationSchool}
                                {section.educationDegree ? ` · ${section.educationDegree}` : ''}
                              </span>
                            </p>
                          )}
                          {section.contactInfo?.location && (
                            <p className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: gold }} />
                              <span>{section.contactInfo.location}</span>
                            </p>
                          )}
                          {section.contactInfo?.phone && (
                            <p className="flex items-center gap-2">
                              <Phone className="h-3.5 w-3.5 shrink-0" style={{ color: gold }} />
                              <span>{section.contactInfo.phone}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-6 lg:col-span-8">
                      <p className="whitespace-pre-line text-base leading-relaxed opacity-90">
                        {section.biography}
                      </p>

                      {(section.highlights || []).length > 0 && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {section.highlights.map((hl, hIdx) => (
                            <div
                              key={hIdx}
                              data-about-frame="true"
                              className="rounded-xl border p-4 text-sm"
                              style={{
                                backgroundColor: resolvedSurface,
                                borderColor: resolvedLine,
                              }}
                            >
                              <span
                                className="mr-2 font-mono text-xs tabular-nums"
                                style={{ color: gold }}
                              >
                                {String(hIdx + 1).padStart(2, '0')}
                              </span>
                              <span className="font-semibold">{hl.value}</span>
                              {hl.label && (
                                <span className="ml-1 opacity-75">• {hl.label}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {(learningGoals || portfolioObjective) && (
                        <div className="grid gap-4 sm:grid-cols-2">
                          {learningGoals && (
                            <div
                              data-about-frame="true"
                              className="rounded-xl border p-5"
                              style={{
                                backgroundColor: resolvedSurface,
                                borderColor: resolvedLine,
                              }}
                            >
                              <div
                                className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
                                style={{ color: gold }}
                              >
                                <Target className="h-3.5 w-3.5" />
                                <span>
                                  {section.cardTitles?.learningGoals || 'Mục tiêu học tập'}
                                </span>
                              </div>
                              <p className="text-sm leading-relaxed opacity-85">
                                {learningGoals}
                              </p>
                            </div>
                          )}
                          {portfolioObjective && (
                            <div
                              data-about-frame="true"
                              className="rounded-xl border p-5"
                              style={{
                                backgroundColor: resolvedSurface,
                                borderColor: resolvedLine,
                              }}
                            >
                              <div
                                className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
                                style={{ color: gold }}
                              >
                                <Compass className="h-3.5 w-3.5" />
                                <span>
                                  {section.cardTitles?.portfolioObjective ||
                                    'Mục tiêu Portfolio'}
                                </span>
                              </div>
                              <p className="text-sm leading-relaxed opacity-85">
                                {portfolioObjective}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              case 'projects': {
                const uniqueCategories = Array.from(
                  new Set(
                    section.projects
                      .map((p) => p.category?.trim())
                      .filter((c): c is string => Boolean(c))
                  )
                );
                const hasFilter = uniqueCategories.length > 1;
                const filteredProjects =
                  !hasFilter || activeCategory === 'Tất cả'
                    ? section.projects
                    : section.projects.filter(
                        (p) => p.category?.trim() === activeCategory
                      );

                const featuredProject = filteredProjects[0] ?? null;
                const otherProjects = filteredProjects.slice(1);

                const renderProjectBadges = (proj: ProjectItem) => (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {proj.docxUrl && (
                      <span
                        className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium"
                        style={{ borderColor: mixAlpha(gold, 40), color: gold }}
                      >
                        <FileText className="h-3 w-3" />
                        DOCX
                      </span>
                    )}
                    {proj.videoUrl && (
                      <span
                        className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium"
                        style={{ borderColor: mixAlpha(shu, 55), color: resolvedText }}
                      >
                        <PlayCircle className="h-3 w-3" />
                        Video
                      </span>
                    )}
                    {proj.tags.slice(0, 3).map((tag, tIdx) => (
                      <span
                        key={tIdx}
                        className="rounded-md border px-2.5 py-1 text-[11px] opacity-80"
                        style={{ borderColor: resolvedLine }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                );

                const renderProjectMetrics = (proj: ProjectItem) =>
                  proj.metrics && proj.metrics.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {proj.metrics.slice(0, 2).map((m, mIdx) => (
                        <span
                          key={mIdx}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs"
                          style={{
                            borderColor: mixAlpha(gold, 28),
                            backgroundColor: mixAlpha(gold, 8),
                          }}
                        >
                          <strong style={{ color: gold }}>{m.value}</strong>
                          <span className="opacity-75">{m.label}</span>
                        </span>
                      ))}
                    </div>
                  ) : null;

                return (
                  <div>
                    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p
                          className="text-sm font-semibold tracking-[0.2em]"
                          style={{ color: shu }}
                        >
                          {meta.eyebrow}
                        </p>
                        <h2
                          className="mt-2 text-3xl font-bold sm:text-4xl"
                          style={{ fontFamily: secHeadingFont }}
                        >
                          {section.title}
                        </h2>
                      </div>
                      <span className="font-mono text-xs tabular-nums" style={{ color: gold }}>
                        [{filteredProjects.length} WORKS]
                      </span>
                    </div>

                    {/* Interactive Category Filter Pills */}
                    {hasFilter && (
                      <div
                        role="tablist"
                        aria-label="Lọc dự án theo danh mục"
                        className="mb-8 flex flex-wrap gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {['Tất cả', ...uniqueCategories].map((cat) => {
                          const isCatActive = activeCategory === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              role="tab"
                              aria-selected={isCatActive}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveCategory(cat);
                              }}
                              className="min-h-[38px] cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wider transition-colors"
                              style={
                                isCatActive
                                  ? {
                                      backgroundColor: shu,
                                      borderColor: gold,
                                      color: '#F5EFE6',
                                    }
                                  : {
                                      backgroundColor: resolvedSurface,
                                      borderColor: resolvedLine,
                                      color: resolvedText,
                                    }
                              }
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="space-y-8">
                      {featuredProject && (() => {
                        const featuredCoverUrl = sanitizeImageUrl(featuredProject.media?.[0]?.url);
                        return (
                        <article
                          data-project-card="true"
                          data-project-id={featuredProject.id}
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            openProjectModal(section.projects, featuredProject);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              openProjectModal(section.projects, featuredProject);
                            }
                          }}
                          className="group grid cursor-pointer overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-1 lg:grid-cols-12"
                          style={{
                            backgroundColor: resolvedSurface,
                            borderColor: mixAlpha(gold, 34),
                            boxShadow: `0 20px 50px -25px ${mixAlpha(shu, 35)}`,
                          }}
                        >
                          {featuredCoverUrl && (
                            <div className="aspect-[16/10] overflow-hidden bg-black lg:col-span-7 lg:aspect-auto lg:min-h-[340px]">
                              <img
                                src={featuredCoverUrl}
                                alt={featuredProject.title}
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                          )}
                          <div
                            className={`flex flex-col justify-between p-6 sm:p-8 ${
                              featuredCoverUrl
                                ? 'lg:col-span-5'
                                : 'lg:col-span-12'
                            }`}
                          >
                            <div className="space-y-3">
                              <div
                                className="flex items-center justify-between gap-2 font-mono text-xs"
                                style={{ color: gold }}
                              >
                                <span className="truncate">
                                  案件 01 • {featuredProject.category || 'FEATURED'}
                                </span>
                                <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                              </div>
                              <h3
                                className="text-2xl font-bold"
                                style={{ fontFamily: secHeadingFont }}
                              >
                                {featuredProject.title}
                              </h3>
                              <p className="text-sm leading-relaxed opacity-80">
                                {featuredProject.summary}
                              </p>
                              {renderProjectMetrics(featuredProject)}
                            </div>
                            {renderProjectBadges(featuredProject)}
                          </div>
                        </article>
                        );
                      })()}

                      {otherProjects.length > 0 && (
                        <div className="grid gap-7 md:grid-cols-2">
                          {otherProjects.map((proj, pIdx) => {
                            const coverUrl = sanitizeImageUrl(proj.media?.[0]?.url);
                            return (
                              <article
                                key={proj.id}
                                data-project-card="true"
                                data-project-id={proj.id}
                                role="button"
                                tabIndex={0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openProjectModal(section.projects, proj);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    openProjectModal(section.projects, proj);
                                  }
                                }}
                                className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-1"
                                style={{
                                  backgroundColor: resolvedSurface,
                                  borderColor: resolvedLine,
                                }}
                              >
                                <div>
                                  {coverUrl && (
                                    <div
                                      className="aspect-[16/10] w-full overflow-hidden border-b bg-black"
                                      style={{ borderColor: resolvedLine }}
                                    >
                                      <img
                                        src={coverUrl}
                                        alt={proj.title}
                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                      />
                                    </div>
                                  )}
                                  <div className="space-y-3 p-6">
                                    <div
                                      className="flex items-center justify-between gap-2 font-mono text-xs"
                                      style={{ color: gold }}
                                    >
                                      <span className="truncate">
                                        案件 {String(pIdx + 2).padStart(2, '0')}
                                        {proj.category ? ` • ${proj.category}` : ''}
                                      </span>
                                      <ArrowUpRight className="h-4 w-4 shrink-0" />
                                    </div>
                                    <h3
                                      className="text-xl font-bold"
                                      style={{ fontFamily: secHeadingFont }}
                                    >
                                      {proj.title}
                                    </h3>
                                    <p className="line-clamp-2 text-sm opacity-80">
                                      {proj.summary}
                                    </p>
                                    {renderProjectMetrics(proj)}
                                  </div>
                                </div>
                                <div className="px-6 pb-6">
                                  {renderProjectBadges(proj)}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              case 'skills': {
                const visibleCategories = getVisibleSkillCategories(section);
                return (
                  <div className="space-y-8">
                    <div>
                      <p
                        className="text-sm font-semibold tracking-[0.2em]"
                        style={{ color: shu }}
                      >
                        {meta.eyebrow}
                      </p>
                      <h2
                        className="mt-2 text-3xl font-bold sm:text-4xl"
                        style={{ fontFamily: secHeadingFont }}
                      >
                        {section.title}
                      </h2>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {visibleCategories.map(({ category: cat, index: cIdx }) => (
                        <div
                          key={cIdx}
                          className="surface-block rounded-2xl border p-6"
                          style={{
                            backgroundColor: resolvedSurface,
                            borderColor: resolvedLine,
                          }}
                        >
                          <h3
                            className="mb-4 text-xs font-bold uppercase tracking-wider"
                            style={{ color: gold }}
                          >
                            {cat.name}
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {cat.skills.map((item, iIdx) => (
                              <span
                                key={iIdx}
                                className="rounded-full border px-3 py-1 text-xs font-medium"
                                style={{
                                  borderColor: resolvedLine,
                                  backgroundColor: mixAlpha(ink, 45),
                                }}
                              >
                                {item.name}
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
                  <div className="space-y-6">
                    <div>
                      <p
                        className="text-sm font-semibold tracking-[0.2em]"
                        style={{ color: shu }}
                      >
                        {meta.eyebrow}
                      </p>
                      <h2
                        className="mt-2 text-3xl font-bold sm:text-4xl"
                        style={{ fontFamily: secHeadingFont }}
                      >
                        {section.title}
                      </h2>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {section.items.map((item, eIdx) => (
                        <div
                          key={item.id || eIdx}
                          className="surface-block rounded-2xl border p-5"
                          style={{
                            backgroundColor: resolvedSurface,
                            borderColor: resolvedLine,
                          }}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="text-base font-bold">{item.role}</h3>
                            <span className="font-mono text-xs" style={{ color: gold }}>
                              {item.period}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-medium opacity-75">
                            {item.organization}
                          </p>
                          {item.description && (
                            <p className="mt-3 text-sm leading-relaxed opacity-85">
                              {item.description}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              case 'education': {
                return (
                  <div className="space-y-6">
                    <div>
                      <p
                        className="text-sm font-semibold tracking-[0.2em]"
                        style={{ color: shu }}
                      >
                        {meta.eyebrow}
                      </p>
                      <h2
                        className="mt-2 text-3xl font-bold sm:text-4xl"
                        style={{ fontFamily: secHeadingFont }}
                      >
                        {section.title}
                      </h2>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {section.items.map((item, edIdx) => (
                        <div
                          key={edIdx}
                          className="surface-block rounded-2xl border p-5"
                          style={{
                            backgroundColor: resolvedSurface,
                            borderColor: resolvedLine,
                          }}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="text-base font-bold">{item.degree}</h3>
                            <span className="font-mono text-xs" style={{ color: gold }}>
                              {item.period}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-medium opacity-75">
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
                  <div className="space-y-10">
                    {showConclusion && (
                      <div
                        id={isFirstOfType ? 'conclusion' : undefined}
                        className="rounded-2xl border p-6 sm:p-8"
                        style={{
                          backgroundColor: resolvedSurface,
                          borderColor: mixAlpha(gold, 30),
                        }}
                      >
                        <div className="mb-6 flex items-end justify-between gap-4">
                          <div>
                            <p
                              className="text-xs font-bold uppercase tracking-[0.2em]"
                              style={{ color: gold }}
                            >
                              {conclusionConfig.eyebrow}
                            </p>
                            <h3
                              className="mt-2 text-2xl font-bold sm:text-3xl"
                              style={{ fontFamily: secHeadingFont }}
                            >
                              {conclusionConfig.title}
                            </h3>
                          </div>
                          <BookOpen className="h-5 w-5 shrink-0" style={{ color: gold }} />
                        </div>

                        {conclusionConfig.cards.length > 0 && (
                          <div className="grid gap-4 md:grid-cols-3">
                            {conclusionConfig.cards.map((card) => (
                              <div
                                key={card.id}
                                className="rounded-xl border p-4"
                                style={{ borderColor: resolvedLine }}
                              >
                                <span className="font-mono text-xs" style={{ color: gold }}>
                                  {card.number}
                                </span>
                                <h4 className="mt-1 text-sm font-bold">{card.title}</h4>
                                {card.body && (
                                  <p className="mt-2 text-xs leading-relaxed opacity-85">
                                    {card.body}
                                  </p>
                                )}
                                {card.bullets.length > 0 && (
                                  <ul className="mt-2 space-y-1 text-xs opacity-85">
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
                            className="mt-5 border-t pt-4 text-xs opacity-80"
                            style={{ borderColor: resolvedLine }}
                          >
                            {conclusionConfig.closingNote}
                          </p>
                        )}
                      </div>
                    )}

                    <div
                      id={!showConclusion && isFirstOfType ? 'conclusion' : undefined}
                      className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-2">
                        <p
                          className="text-sm font-semibold tracking-[0.2em]"
                          style={{ color: shu }}
                        >
                          {meta.eyebrow}
                        </p>
                        <h2
                          className="text-2xl font-bold sm:text-3xl"
                          style={{ fontFamily: secHeadingFont }}
                        >
                          {section.title || 'Liên hệ hợp tác'}
                        </h2>
                        {section.subtitle && (
                          <p className="max-w-lg text-sm opacity-80">{section.subtitle}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-3">
                        {safeEmailHref && email && (
                          <a
                            href={safeEmailHref}
                            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#F5EFE6]"
                            style={{
                              background: `radial-gradient(circle at 40% 35%, ${shu}, #8E1F13)`,
                            }}
                          >
                            <Mail className="h-3.5 w-3.5" />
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
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-white/5"
                              style={{ borderColor: mixAlpha(gold, 45), color: gold }}
                            >
                              {link.platform}
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          );
                        })}
                      </div>
                    </div>

                    {reflection &&
                      (reflection.experienceAndFeeling ||
                        reflection.knowledgeAndSkills ||
                        reflection.keyTakeawaysAndChallenges) && (
                        <div className="grid gap-4 sm:grid-cols-3">
                          {reflection.experienceAndFeeling && (
                            <div
                              className="rounded-xl border p-4 text-xs leading-relaxed"
                              style={{ backgroundColor: resolvedSurface, borderColor: resolvedLine }}
                            >
                              <p className="mb-1 font-bold uppercase tracking-wider" style={{ color: gold }}>
                                Trải nghiệm
                              </p>
                              <p className="opacity-85">{reflection.experienceAndFeeling}</p>
                            </div>
                          )}
                          {reflection.knowledgeAndSkills && (
                            <div
                              className="rounded-xl border p-4 text-xs leading-relaxed"
                              style={{ backgroundColor: resolvedSurface, borderColor: resolvedLine }}
                            >
                              <p className="mb-1 font-bold uppercase tracking-wider" style={{ color: gold }}>
                                Kiến thức &amp; Kỹ năng
                              </p>
                              <p className="opacity-85">{reflection.knowledgeAndSkills}</p>
                            </div>
                          )}
                          {reflection.keyTakeawaysAndChallenges && (
                            <div
                              className="rounded-xl border p-4 text-xs leading-relaxed"
                              style={{ backgroundColor: resolvedSurface, borderColor: resolvedLine }}
                            >
                              <p className="mb-1 font-bold uppercase tracking-wider" style={{ color: gold }}>
                                Tâm đắc &amp; Thách thức
                              </p>
                              <p className="opacity-85">
                                {reflection.keyTakeawaysAndChallenges}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                    {courseInfo && (
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 border-t pt-5 text-xs opacity-75"
                        style={{ borderColor: resolvedLine }}
                      >
                        <span className="font-semibold" style={{ color: gold }}>
                          {courseInfo.studentName || displayName}
                        </span>
                        <span>
                          {[courseInfo.courseCode, courseInfo.courseName, courseInfo.institution]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>
                );
              }
            }
          };

          return (
            <section
              key={`${section.type}-${idx}`}
              id={isFirstOfType ? section.type : `sa-sec-${idx}`}
              data-sa-section-idx={idx}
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
                  primaryColor={section.accentColor ?? gold}
                  opacity={0.18}
                  className="absolute inset-0"
                />
              )}
              <div className="relative z-10">{renderInner()}</div>
              {renderSectionTags()}
            </section>
          );
        })}
      </main>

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
