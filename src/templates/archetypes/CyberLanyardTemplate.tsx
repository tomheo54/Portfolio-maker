'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  Award,
  BookOpen,
  Compass,
  Cpu,
  ExternalLink,
  FileText,
  Globe,
  Layers,
  Link2,
  Mail,
  MapPin,
  Menu,
  Phone,
  PlayCircle,
  RefreshCw,
  RotateCw,
  Send,
  Sparkles,
  Target,
  Terminal,
  X,
  CheckCircle2,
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
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { getVisibleSkillCategories } from '@/templates/blocks/skills-visibility';
import { DEFAULT_CONCLUSION_CONFIG } from '@/templates/blocks/conclusion-defaults';
import { getFontStack, getThemeTokens } from './archetypeStyles';
import type { ArchetypeTemplateProps } from './TemplateShell';
import { TemplateInlineEdit } from './TemplateInlineEdit';

const SECTION_DEFAULT_LABELS: Record<PortfolioSection['type'], string> = {
  hero: 'Trang chủ',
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
  if (
    /^(https?:\/\/|mailto:|tel:|#)/i.test(value) ||
    (value.startsWith('/') && !value.startsWith('//'))
  ) {
    return value;
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    return undefined;
  }
  return `https://${value}`;
}

function sanitizeImgSrc(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  if (
    /^https?:\/\//i.test(value) ||
    (value.startsWith('/') && !value.startsWith('//'))
  ) {
    return value;
  }
  if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml|avif);/i.test(value)) {
    return value;
  }
  return undefined;
}

function getSectionNavLabel(section: PortfolioSection): string {
  if ('title' in section && section.title.trim()) {
    return section.title.trim();
  }
  return SECTION_DEFAULT_LABELS[section.type];
}

function getInitials(name?: string): string {
  const clean = (name || 'CD').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ID';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function resolveCardDimension(raw?: string): string | undefined {
  if (!raw || raw === 'auto') return undefined;
  if (raw === 'full' || raw === '100%') return '100%';
  if (raw === '3/4' || raw === '75%') return '75%';
  if (raw === '2/3' || raw === '66%') return '66.666%';
  if (raw === '1/2' || raw === '50%') return '50%';
  if (raw === '1/3' || raw === '33%') return '33.333%';
  if (/^\d+(\.\d+)?(px|rem|em|%)$/i.test(raw.trim())) return raw.trim();
  return undefined;
}

function splitHeadlineTwoTone(text: string): { first: string; rest: string } {
  const clean = text.trim();
  if (!clean) return { first: 'Creative', rest: 'Portfolio' };
  const words = clean.split(/\s+/);
  if (words.length <= 1) return { first: clean, rest: '' };
  const splitPoint = Math.max(1, Math.ceil(words.length / 2));
  return {
    first: words.slice(0, splitPoint).join(' '),
    rest: words.slice(splitPoint).join(' '),
  };
}

export const CyberLanyardTemplate: React.FC<ArchetypeTemplateProps> = ({
  document: doc,
  editable = false,
  activeSectionIndex = null,
  onSelectSection,
  onRegenerateProjectImage,
  onSwitchProjectImageSource,
  generatingProjectId = null,
}) => {
  const { theme, sections, profileOwner } = doc;
  const tokens = getThemeTokens(theme);

  // Signature Obsidian & Ice Cobalt palette (respecting user theme overrides)
  const bg = theme.backgroundColor || '#03060C';
  const surface = theme.surfaceColor || '#0B1222';
  const primary = theme.primaryColor || '#69A5FF';
  const secondary = theme.secondaryColor || '#2563EB';
  const text = theme.textColor || '#F3F7FF';

  const isDarkBg = isDarkColor(bg);
  const isDarkSurface = isDarkColor(surface);
  const onPrimary = isDarkColor(primary) ? '#F3F7FF' : '#03060C';

  const borderSubtle = isDarkBg
    ? 'rgba(243, 247, 255, 0.13)'
    : 'rgba(11, 18, 34, 0.14)';
  const borderCobalt = `color-mix(in srgb, ${primary} 32%, transparent)`;
  const glassSurface = isDarkSurface
    ? `color-mix(in srgb, ${surface} 84%, transparent)`
    : `color-mix(in srgb, ${surface} 92%, transparent)`;
  const dockBg = isDarkBg
    ? 'rgba(11, 18, 34, 0.82)'
    : 'rgba(255, 255, 255, 0.86)';
  const mutedText = isDarkSurface ? 'rgba(243, 247, 255, 0.74)' : 'rgba(15, 23, 42, 0.72)';

  const headingFont = getFontStack(theme.headingFont || 'Plus Jakarta Sans');
  const bodyFont = getFontStack(theme.bodyFont || 'Be Vietnam Pro');

  // Interactive States
  const [tiltEnabled, setTiltEnabled] = useState<boolean>(
    theme.effects?.enableTilt ?? true,
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [passFlipped, setPassFlipped] = useState(false);
  const [tiltCoords, setTiltCoords] = useState({ rx: 0, ry: 0, gx: 50, gy: 35 });
  const [activeCapabilityIdx, setActiveCapabilityIdx] = useState(0);
  const [selectedProjectIndex, setSelectedProjectIndex] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [modalState, setModalState] = useState<{
    projects: ProjectItem[];
    index: number;
    navigationLoop: boolean;
  } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const updateSection = usePortfolioStore((state) => state.updateSection);
  const updateProject = usePortfolioStore((state) => state.updateProject);

  const updateAboutContact = (
    field: 'email' | 'phone' | 'location' | 'website',
    value: string,
  ) => {
    const aboutIndex = sections.findIndex((section) => section.type === 'about');
    const aboutSection = sections[aboutIndex];
    if (!aboutSection || aboutSection.type !== 'about') return;
    updateSection(aboutIndex, {
      ...aboutSection,
      contactInfo: { ...aboutSection.contactInfo, [field]: value },
    });
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (typeof theme.effects?.enableTilt === 'boolean') {
      setTiltEnabled(theme.effects.enableTilt);
    }
  }, [theme.effects?.enableTilt]);

  const effectiveTilt = tiltEnabled && !prefersReducedMotion;

  // Derived document slices (preserving dynamic sections order while collecting shared metadata)
  const heroSec = sections.find((s): s is HeroSection => s.type === 'hero');
  const aboutSec = sections.find((s): s is AboutSection => s.type === 'about');
  const skillsSec = sections.find((s): s is SkillsSection => s.type === 'skills');
  const projSec = sections.find((s): s is ProjectsSection => s.type === 'projects');

  const ownerName =
    heroSec?.fullName || profileOwner?.fullName || doc.seo.title || 'Studio Pass';
  const ownerRole =
    heroSec?.roleTitle || profileOwner?.roleTitle || 'Digital Product & AI Builder';
  const ownerEmail = aboutSec?.contactInfo?.email;
  const ownerSocials = (aboutSec?.contactInfo?.socials ?? []).filter(
    (social) => !social.platform.trim().toLowerCase().includes('canva'),
  );
  const rawAvatar =
    heroSec?.avatar?.url ||
    profileOwner?.avatarUrl ||
    projSec?.projects?.[0]?.media?.[0]?.url;
  const safeAvatarUrl = sanitizeImgSrc(rawAvatar);

  const firstOccurrenceByType = useMemo(() => {
    const map = new Map<PortfolioSection['type'], number>();
    sections.forEach((sec, idx) => {
      if (!map.has(sec.type)) {
        map.set(sec.type, idx);
      }
    });
    return map;
  }, [sections]);

  const topSkillsFlat = useMemo(() => {
    if (!skillsSec) return [];
    return getVisibleSkillCategories(skillsSec)
      .flatMap(({ category }) => category.skills)
      .slice(0, 5);
  }, [skillsSec]);

  const hasTopPublicToc =
    !editable && theme.tableOfContents?.placement === 'top';

  const handleDockNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    idx: number,
    secType: PortfolioSection['type'],
  ) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (editable && onSelectSection) {
      onSelectSection(idx);
    }
    const target =
      window.document.querySelector<HTMLElement>(`[data-section-index="${idx}"]`) ??
      window.document.getElementById(secType);
    if (target) {
      const offset = hasTopPublicToc ? 120 : 88;
      const top = Math.max(
        0,
        target.getBoundingClientRect().top + window.scrollY - offset,
      );
      window.scrollTo({
        top,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!effectiveTilt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 18;
    const rx = (0.5 - py) * 14;
    setTiltCoords({
      rx: Number(rx.toFixed(2)),
      ry: Number(ry.toFixed(2)),
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  };

  const resetCardTilt = () => {
    setTiltCoords({ rx: 0, ry: 0, gx: 50, gy: 35 });
  };

  const rootStyle: React.CSSProperties = {
    backgroundColor: bg,
    color: text,
    fontFamily: bodyFont,
    ['--font-heading' as string]: headingFont,
    ['--primary' as string]: primary,
    ['--secondary' as string]: secondary,
    ['--bg' as string]: bg,
    ['--surface' as string]: surface,
    ['--text' as string]: text,
    ...tokens.cssVariables,
  };

  const renderSection = (section: PortfolioSection, idx: number) => {
    const isActive = editable && activeSectionIndex === idx;
    const isFirstOfType = firstOccurrenceByType.get(section.type) === idx;
    const sectionAccent = section.accentColor || primary;
    const sectionHeadingFont = getFontStack(
      section.headingFont ?? theme.headingFont ?? 'Plus Jakarta Sans',
    );
    const sectionBodyFont = getFontStack(
      section.bodyFont ?? theme.bodyFont ?? 'Be Vietnam Pro',
    );

    const sectionStyle: React.CSSProperties = {
      backgroundColor: section.backgroundColor || undefined,
      borderColor: borderSubtle,
      color: section.textColor || undefined,
      fontFamily: sectionBodyFont,
      ['--font-heading' as string]: sectionHeadingFont,
      ['--section-heading-color' as string]: section.headingColor,
      ['--section-text-color' as string]: section.textColor,
      ['--section-surface-color' as string]: section.surfaceColor,
    };

    const sectionIndexFor = (type: PortfolioSection['type']) =>
      sections.findIndex((item) => item.type === type);
    const inlineEdit = (
      value: string,
      save: (nextValue: string) => void,
      label: string,
      as: React.ElementType = 'span',
      multiline = false,
      placeholder?: string,
    ) => (
      <TemplateInlineEdit
        value={value}
        editable={editable}
        ariaLabel={`Chỉnh sửa ${label}`}
        as={as}
        multiline={multiline}
        placeholder={placeholder}
        onActivate={() => onSelectSection?.(idx)}
        onSave={save}
      />
    );

    const renderInner = () => {
      switch (section.type) {
        case 'hero': {
          const displayTitle = section.headline || section.fullName || ownerName;
          const primaryCta = section.ctaButtons?.[0];
          const secondaryCta = section.ctaButtons?.[1];
          const primaryCtaHref =
            sanitizeHref(primaryCta?.href) ||
            (projSec ? '#projects' : '#about');
          const secondaryCtaHref =
            sanitizeHref(secondaryCta?.href) ||
            (ownerEmail ? `mailto:${ownerEmail}` : '#contact');

          const heroHighlights = (aboutSec?.highlights ?? []).slice(0, 3);
          const heroPassSkills =
            topSkillsFlat.length > 0
              ? topSkillsFlat.slice(0, 4).map((s) => s.name)
              : section.quickTags.slice(0, 4);

          return (
            <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pb-24 lg:pt-16">
              <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
                {/* Left Column: Two-Tone Display + Bio + CTAs + FIND ME */}
                <div className="min-w-0 space-y-6 lg:col-span-7">
                  {section.showPortfolioLabel !== false && (
                    <div
                      className="inline-flex max-w-full items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em]"
                      style={{
                        borderColor: borderCobalt,
                        backgroundColor: `color-mix(in srgb, ${surface} 80%, transparent)`,
                        color: primary,
                      }}
                    >
                      <span
                        className="cl-pulse-dot h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: primary }}
                      />
                      <span className="truncate">
                        {section.portfolioLabel || 'CYBER STUDIO · LIVE PASS'}
                      </span>
                    </div>
                  )}

                  <h1
                    className="font-bold tracking-tight"
                    style={{
                      fontFamily: sectionHeadingFont,
                      fontSize: 'clamp(2.2rem, 5.2vw, 4.35rem)',
                      lineHeight: 1.07,
                    }}
                  >
                    {inlineEdit(displayTitle, (value) => updateSection(idx, { ...section, headline: value }), 'tiêu đề portfolio', 'span', false, 'Nhập tiêu đề portfolio')}
                  </h1>

                  <div className="flex flex-wrap items-center gap-2 text-base font-semibold sm:text-lg">
                    <span
                      className="font-mono text-xs uppercase tracking-[0.2em]"
                      style={{ color: primary }}
                    >
                      {'//'}
                    </span>
                    <p className="inline-flex items-center gap-1.5" style={{ color: text }}>
                      <span>{inlineEdit(section.roleTitle || ownerRole, (value) => updateSection(idx, { ...section, roleTitle: value }), 'vai trò', 'span', false, 'Vai trò')}</span>
                      <span
                        aria-hidden="true"
                        className="cl-cursor inline-block h-5 w-[2.5px] rounded-full"
                        style={{ backgroundColor: primary }}
                      />
                    </p>
                  </div>

                  {(section.shortBio || editable) && (
                    <p
                      className="max-w-xl text-sm leading-relaxed sm:text-base"
                      style={{ color: mutedText }}
                    >
                      {inlineEdit(section.shortBio || '', (value) => updateSection(idx, { ...section, shortBio: value }), 'mô tả ngắn', 'span', true, 'Nhập mô tả ngắn')}
                    </p>
                  )}

                  {section.quickTags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {section.quickTags.slice(0, 5).map((tag, tIdx) => (
                        <span
                          key={`${tag}-${tIdx}`}
                          className="rounded-lg border px-3 py-1 text-xs font-medium"
                          style={{
                            borderColor: borderSubtle,
                            backgroundColor: `color-mix(in srgb, ${surface} 70%, transparent)`,
                            color: text,
                          }}
                        >
                          #{inlineEdit(tag.replace(/^#+/, ''), (value) => updateSection(idx, {
                            ...section,
                            quickTags: section.quickTags.map((item, itemIndex) =>
                              itemIndex === tIdx ? value.replace(/^#+/, '') : item,
                            ),
                          }), 'nhãn giới thiệu', 'span', false, 'Nhãn')}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* CTA Buttons */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href={primaryCtaHref}
                      onClick={(e) => {
                        if (primaryCtaHref.startsWith('#')) {
                          e.preventDefault();
                          const target = window.document.getElementById(
                            primaryCtaHref.slice(1),
                          );
                          target?.scrollIntoView({
                            behavior: prefersReducedMotion ? 'auto' : 'smooth',
                          });
                        }
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] transition-transform duration-200 hover:-translate-y-0.5"
                      style={{
                        background: `linear-gradient(135deg, ${primary}, ${secondary})`,
                        color: onPrimary,
                        boxShadow: `0 10px 30px -8px color-mix(in srgb, ${primary} 65%, transparent)`,
                      }}
                    >
                      <span>{primaryCta?.label || 'Khám phá'}</span>
                      <ArrowDown className="h-4 w-4" />
                    </a>

                    <a
                      href={secondaryCtaHref}
                      onClick={(e) => {
                        if (secondaryCtaHref.startsWith('#')) {
                          e.preventDefault();
                          const target = window.document.getElementById(
                            secondaryCtaHref.slice(1),
                          );
                          target?.scrollIntoView({
                            behavior: prefersReducedMotion ? 'auto' : 'smooth',
                          });
                        }
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] backdrop-blur-md transition-colors hover:bg-white/10"
                      style={{
                        borderColor: borderSubtle,
                        backgroundColor: glassSurface,
                        color: text,
                      }}
                    >
                      <span>{secondaryCta?.label || 'Liên hệ'}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  </div>

                  {/* FIND ME Social Row */}
                  {(editable || ownerSocials.length > 0 || ownerEmail) && (
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <span
                        className="font-mono text-[10px] font-bold uppercase tracking-[0.26em]"
                        style={{ color: mutedText }}
                      >
                        FIND ME
                      </span>
                      <span
                        className="h-px w-6"
                        style={{ backgroundColor: borderSubtle }}
                        aria-hidden="true"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        {(editable || ownerEmail) && (
                          editable ? (
                            <span
                              className="inline-flex h-11 min-w-[220px] max-w-full items-center justify-center gap-2 rounded-full border px-5 backdrop-blur-md"
                              style={{
                                borderColor: borderCobalt,
                                backgroundColor: glassSurface,
                                color: primary,
                              }}
                            >
                              <Mail className="h-4 w-4 shrink-0" />
                              {inlineEdit(ownerEmail || '', (value) => updateAboutContact('email', value), 'email', 'span', false, 'Nhập email')}
                            </span>
                          ) : (
                            <a
                              href={`mailto:${ownerEmail}`}
                              aria-label={`Email ${ownerEmail}`}
                              title={ownerEmail}
                              className="inline-flex h-11 min-w-[220px] max-w-full items-center justify-center gap-2 rounded-full border px-5 backdrop-blur-md transition-all hover:-translate-y-0.5"
                              style={{
                                borderColor: borderCobalt,
                                backgroundColor: glassSurface,
                                color: primary,
                              }}
                            >
                              <Mail className="h-4 w-4 shrink-0" />
                              <span className="truncate text-xs font-semibold">{ownerEmail}</span>
                            </a>
                          )
                        )}
                        {ownerSocials.map((soc, sIdx) => {
                          const href = sanitizeHref(soc.url);
                          if (!href) return null;
                          return (
                            <a
                              key={`${soc.platform}-${sIdx}`}
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={soc.platform}
                              title={soc.platform}
                              className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold backdrop-blur-md transition-all hover:-translate-y-0.5"
                              style={{
                                borderColor: borderSubtle,
                                backgroundColor: glassSurface,
                                color: text,
                              }}
                            >
                              <Globe className="h-3.5 w-3.5" style={{ color: primary }} />
                              <span className="max-w-[96px] truncate">{soc.platform}</span>
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column: Interactive Hanging 3D Lanyard / Studio ID Pass Card */}
                <div className="flex flex-col items-center justify-center lg:col-span-5">
                  <div className="relative flex w-full max-w-[320px] flex-col items-center sm:max-w-[340px]">
                    {/* Woven Lanyard Strap */}
                    <div
                      aria-hidden="true"
                      className="relative flex flex-col items-center"
                    >
                      {/* Anchor Pin */}
                      <div
                        className="h-2.5 w-16 rounded-full border"
                        style={{
                          borderColor: borderCobalt,
                          backgroundColor: surface,
                        }}
                      />
                      {/* Strap Ribbon */}
                      <div
                        className="relative flex h-12 w-10 items-center justify-center overflow-hidden border-x"
                        style={{
                          borderColor: borderCobalt,
                          backgroundImage: `repeating-linear-gradient(135deg, ${surface} 0px, ${surface} 5px, color-mix(in srgb, ${secondary} 38%, ${surface}) 5px, color-mix(in srgb, ${secondary} 38%, ${surface}) 10px)`,
                        }}
                      >
                        <span
                          className="font-mono text-[8px] font-bold uppercase tracking-[0.22em] opacity-80"
                          style={{ color: primary }}
                        >
                          ID
                        </span>
                      </div>
                      {/* Metallic Ring Clasp */}
                      <div
                        className="-mt-1 h-4 w-4 rounded-full border-2 shadow-md"
                        style={{
                          borderColor: '#CBD5E1',
                          background: 'linear-gradient(135deg, #F8FAFC, #64748B)',
                        }}
                      />
                      <div
                        className="-mt-1 h-3 w-8 rounded-t-md border border-b-0 shadow-sm"
                        style={{
                          borderColor: 'rgba(226, 232, 240, 0.55)',
                          background: 'linear-gradient(180deg, #94A3B8, #334155)',
                        }}
                      />
                    </div>

                    {/* 3D Tilt Stage */}
                    <div
                      onPointerMove={handleCardPointerMove}
                      onPointerLeave={resetCardTilt}
                      className="w-full"
                      style={{ perspective: '1100px' }}
                    >
                      <div
                        className="relative w-full transition-transform duration-200 ease-out"
                        style={{
                          transform: effectiveTilt
                            ? `rotateX(${tiltCoords.rx}deg) rotateY(${tiltCoords.ry}deg)`
                            : 'none',
                          transformStyle: 'preserve-3d',
                        }}
                      >
                        {/* Ambient Cobalt Glow Behind Pass */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -inset-3 -z-10 rounded-[30px] opacity-55 blur-2xl"
                          style={{
                            background: `radial-gradient(circle at 50% 40%, color-mix(in srgb, ${primary} 38%, transparent), transparent 70%)`,
                          }}
                        />

                        {/* Studio ID Pass Card Body */}
                        <div
                          className="relative overflow-hidden rounded-[24px] border p-4 shadow-2xl backdrop-blur-xl"
                          style={{
                            borderColor: borderCobalt,
                            backgroundColor: isDarkSurface
                              ? 'rgba(11, 18, 34, 0.92)'
                              : surface,
                            boxShadow: `0 24px 56px -14px rgba(2, 6, 23, 0.85), inset 0 1px 0 rgba(255,255,255,0.12)`,
                          }}
                        >
                          {/* Specular Pointer Glare */}
                          {effectiveTilt && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
                              style={{
                                background: `radial-gradient(circle at ${tiltCoords.gx}% ${tiltCoords.gy}%, rgba(147, 197, 253, 0.16), transparent 55%)`,
                              }}
                            />
                          )}

                          {/* Top Punched Lanyard Slot */}
                          <div className="mb-3 flex items-center justify-center">
                            <div
                              aria-hidden="true"
                              className="h-2.5 w-14 rounded-full border"
                              style={{
                                borderColor: borderSubtle,
                                backgroundColor: bg,
                              }}
                            />
                          </div>

                          {/* Card Face Content (Front / Back Toggle) */}
                          {!passFlipped ? (
                            <div className="relative z-10 space-y-3.5">
                              {/* Top Status Strip */}
                              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em]">
                                <span
                                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1"
                                  style={{
                                    borderColor: 'rgba(52, 211, 153, 0.35)',
                                    backgroundColor: 'rgba(16, 185, 129, 0.12)',
                                    color: '#34D399',
                                  }}
                                >
                                  <span className="cl-pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                  LIVE PASS
                                </span>
                                <span className="font-mono" style={{ color: mutedText }}>
                                  NO. 01 // ID
                                </span>
                              </div>

                              {/* Portrait / Featured Media + Vertical Side Strip */}
                              <div className="flex items-stretch gap-2.5">
                                <div
                                  className="relative aspect-[4/4.2] flex-1 overflow-hidden rounded-2xl border"
                                  style={{
                                    borderColor: borderSubtle,
                                    backgroundColor: bg,
                                  }}
                                >
                                  {safeAvatarUrl ? (
                                    <img
                                      src={safeAvatarUrl}
                                      alt={ownerName}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div
                                      className="flex h-full w-full flex-col items-center justify-center gap-2"
                                      style={{
                                        background: `radial-gradient(circle at 30% 30%, color-mix(in srgb, ${primary} 28%, ${surface}), ${bg})`,
                                      }}
                                    >
                                      <span
                                        className="text-4xl font-extrabold tracking-tight"
                                        style={{
                                          color: primary,
                                          fontFamily: sectionHeadingFont,
                                        }}
                                      >
                                        {getInitials(ownerName)}
                                      </span>
                                      <span
                                        className="font-mono text-[10px] uppercase tracking-[0.22em]"
                                        style={{ color: mutedText }}
                                      >
                                        VERIFIED
                                      </span>
                                    </div>
                                  )}
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 to-transparent"
                                  />
                                </div>

                                {/* Vertical Side Strip */}
                                <div
                                  aria-hidden="true"
                                  className="flex w-7 shrink-0 items-center justify-center rounded-xl border py-2"
                                  style={{
                                    borderColor: borderSubtle,
                                    backgroundColor: `color-mix(in srgb, ${primary} 8%, transparent)`,
                                  }}
                                >
                                  <span
                                    className="font-mono text-[9px] font-bold uppercase tracking-[0.24em]"
                                    style={{
                                      writingMode: 'vertical-rl',
                                      transform: 'rotate(180deg)',
                                      color: primary,
                                    }}
                                  >
                                    STUDIO · PASS
                                  </span>
                                </div>
                              </div>

                              {/* Identity Footer */}
                              <div
                                className="rounded-2xl border p-3"
                                style={{
                                  borderColor: borderSubtle,
                                  backgroundColor: `color-mix(in srgb, ${bg} 65%, transparent)`,
                                }}
                              >
                                <p
                                  className="truncate text-base font-bold"
                                  style={{
                                    fontFamily: sectionHeadingFont,
                                    color: text,
                                  }}
                                >
                                  {ownerName}
                                </p>
                                <p
                                  className="mt-0.5 truncate text-xs font-medium"
                                  style={{ color: primary }}
                                >
                                  {section.roleTitle || ownerRole}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="relative z-10 space-y-3.5">
                              {/* Back Header */}
                              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em]">
                                <span style={{ color: primary }}>
                                  CREDENTIAL // BACK
                                </span>
                                <span className="font-mono" style={{ color: mutedText }}>
                                  SPEC-02
                                </span>
                              </div>

                              {/* Quick Bio */}
                              <div
                                className="rounded-2xl border p-3"
                                style={{
                                  borderColor: borderSubtle,
                                  backgroundColor: `color-mix(in srgb, ${bg} 65%, transparent)`,
                                }}
                              >
                                <p
                                  className="text-[10px] font-bold uppercase tracking-[0.18em]"
                                  style={{ color: primary }}
                                >
                                  HỒ SƠ NHANH
                                </p>
                                <p
                                  className="mt-1.5 line-clamp-3 text-xs leading-relaxed"
                                  style={{ color: text }}
                                >
                                  {section.shortBio ||
                                    aboutSec?.biography ||
                                    'Xây dựng giải pháp số sáng tạo, kết hợp tư duy hệ thống và trải nghiệm người dùng.'}
                                </p>
                              </div>

                              {/* Highlights */}
                              {heroHighlights.length > 0 && (
                                <div className="space-y-1.5">
                                  {heroHighlights.map((hl, hIdx) => (
                                    <div
                                      key={hIdx}
                                      className="flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs"
                                      style={{
                                        borderColor: borderSubtle,
                                        backgroundColor: `color-mix(in srgb, ${surface} 75%, transparent)`,
                                      }}
                                    >
                                      <span
                                        className="truncate font-semibold"
                                        style={{ color: text }}
                                      >
                                        {hl.value}
                                      </span>
                                      {hl.label && (
                                        <span
                                          className="shrink-0 text-[10px] uppercase tracking-wider"
                                          style={{ color: primary }}
                                        >
                                          {hl.label}
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Top Skills */}
                              {heroPassSkills.length > 0 && (
                                <div>
                                  <p
                                    className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em]"
                                    style={{ color: mutedText }}
                                  >
                                    TOP SKILLS
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {heroPassSkills.map((sk, sIdx) => (
                                      <span
                                        key={sIdx}
                                        className="rounded-md border px-2 py-0.5 text-[11px] font-medium"
                                        style={{
                                          borderColor: borderCobalt,
                                          backgroundColor: `color-mix(in srgb, ${primary} 12%, transparent)`,
                                          color: primary,
                                        }}
                                      >
                                        {sk}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Click / Tap-to-Flip Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPassFlipped((prev) => !prev);
                            }}
                            aria-pressed={passFlipped}
                            className="relative z-20 mt-3.5 flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-white/10"
                            style={{
                              borderColor: borderCobalt,
                              backgroundColor: `color-mix(in srgb, ${primary} 10%, transparent)`,
                              color: text,
                            }}
                          >
                            <span className="inline-flex items-center gap-2">
                              <RotateCw
                                className="h-3.5 w-3.5"
                                style={{ color: primary }}
                              />
                              <span>
                                {passFlipped
                                  ? 'Xem mặt trước thẻ'
                                  : 'Lật xem thông tin thẻ'}
                              </span>
                            </span>
                            <span
                              className="font-mono text-[10px] uppercase tracking-wider"
                              style={{ color: primary }}
                            >
                              {passFlipped ? 'FRONT ↻' : 'FLIP ↻'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        }

        case 'about': {
          const defaultCapabilities = [
            {
              num: '01',
              title: 'Tư duy hệ thống',
              label: 'Kiến trúc & Chiến lược',
              detail: 'Phân tích bài toán đa chiều và xây dựng giải pháp tối ưu.',
            },
            {
              num: '02',
              title: 'Sáng tạo đa phương tiện',
              label: 'Thiết kế & Nội dung số',
              detail: 'Kết hợp thẩm mỹ thị giác hiện đại và trải nghiệm tương tác.',
            },
            {
              num: '03',
              title: 'Ứng dụng công nghệ AI',
              label: 'Tự động hóa & Hiệu suất',
              detail: 'Khai thác công cụ AI có kiểm chứng để tăng tốc quy trình thực thi.',
            },
          ];
          const hasCustomHighlights = Boolean(
            section.highlights && section.highlights.length > 0,
          );
          const capabilities = hasCustomHighlights
            ? section.highlights.map((hl, i) => ({
                num: String(i + 1).padStart(2, '0'),
                title: hl.value,
                label: hl.label || 'Năng lực trọng tâm',
                detail: `${hl.value}${hl.label ? ` — ${hl.label}` : ''}`,
              }))
            : defaultCapabilities;

          const updateCapabilityField = (
            targetIdx: number,
            field: 'label' | 'value',
            nextValue: string,
          ) => {
            const baseHighlights = hasCustomHighlights
              ? section.highlights
              : defaultCapabilities.map((item) => ({
                  label: item.label,
                  value: item.title,
                }));
            const nextHighlights = baseHighlights.map((item, itemIdx) =>
              itemIdx === targetIdx ? { ...item, [field]: nextValue } : item,
            );
            updateSection(idx, { ...section, highlights: nextHighlights });
          };

          const safeCapIdx =
            activeCapabilityIdx >= 0 && activeCapabilityIdx < capabilities.length
              ? activeCapabilityIdx
              : 0;
          const activeCap = capabilities[safeCapIdx];
          const hidden = new Set(section.contactInfo.hiddenFields ?? []);
          const learningGoals =
            section.learningGoals || profileOwner?.learningGoals;
          const portfolioObjective =
            section.portfolioObjective || profileOwner?.portfolioObjective;

          const aboutAvatarUrl =
            sanitizeImgSrc(
              heroSec?.avatar?.url || profileOwner?.avatarUrl,
            ) || safeAvatarUrl;

          const contactEntries: Array<{
            id: string;
            label: string;
            value: string;
            href?: string;
            icon: React.ReactNode;
            save: (value: string) => void;
          }> = [];
          if (!hidden.has('email') && (editable || section.contactInfo.email)) {
            contactEntries.push({
              id: 'email',
              label: 'Email',
              value: section.contactInfo.email || '',
              href: section.contactInfo.email
                ? `mailto:${section.contactInfo.email}`
                : undefined,
              icon: <Mail className="h-3.5 w-3.5" style={{ color: primary }} />,
              save: (value) => updateSection(idx, {
                ...section,
                contactInfo: { ...section.contactInfo, email: value },
              }),
            });
          }
          if (!hidden.has('phone') && (editable || section.contactInfo.phone)) {
            contactEntries.push({
              id: 'phone',
              label: 'Điện thoại',
              value: section.contactInfo.phone || '',
              href: section.contactInfo.phone
                ? `tel:${section.contactInfo.phone.replace(/\s+/g, '')}`
                : undefined,
              icon: <Phone className="h-3.5 w-3.5" style={{ color: primary }} />,
              save: (value) => updateSection(idx, {
                ...section,
                contactInfo: { ...section.contactInfo, phone: value },
              }),
            });
          }
          if (!hidden.has('location') && (editable || section.contactInfo.location)) {
            contactEntries.push({
              id: 'location',
              label: 'Địa điểm',
              value: section.contactInfo.location || '',
              icon: <MapPin className="h-3.5 w-3.5" style={{ color: primary }} />,
              save: (value) => updateSection(idx, {
                ...section,
                contactInfo: { ...section.contactInfo, location: value },
              }),
            });
          }
          if (!hidden.has('website') && (editable || section.contactInfo.website)) {
            contactEntries.push({
              id: 'website',
              label: 'Website',
              value: section.contactInfo.website || '',
              href: section.contactInfo.website
                ? sanitizeHref(section.contactInfo.website)
                : undefined,
              icon: <Globe className="h-3.5 w-3.5" style={{ color: primary }} />,
              save: (value) => updateSection(idx, {
                ...section,
                contactInfo: { ...section.contactInfo, website: value },
              }),
            });
          }
          (section.contactInfo.customItems ?? []).forEach((ci) => {
            contactEntries.push({
              id: ci.id,
              label: ci.label,
              value: ci.value,
              href: sanitizeHref(ci.href),
              icon: <Link2 className="h-3.5 w-3.5" style={{ color: primary }} />,
              save: (value) => updateSection(idx, {
                ...section,
                contactInfo: {
                  ...section.contactInfo,
                  customItems: section.contactInfo.customItems?.map((item) =>
                    item.id === ci.id ? { ...item, value } : item,
                  ),
                },
              }),
            });
          });

          return (
            <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
              {/* Oversized Centered ABOUT Header */}
              <div className="relative mb-12 text-center">
                <p
                  aria-hidden="true"
                  className="pointer-events-none select-none font-black uppercase tracking-[0.18em] opacity-[0.06]"
                  style={{
                    fontFamily: sectionHeadingFont,
                    fontSize: 'clamp(3.25rem, 11vw, 7.5rem)',
                    lineHeight: 0.9,
                  }}
                >
                  ABOUT
                </p>
                <div className="relative -mt-6 sm:-mt-10">
                  <p
                    className="font-mono text-xs font-bold uppercase tracking-[0.24em]"
                    style={{ color: primary }}
                  >
                    01 // SÁNG TẠO × CÔNG NGHỆ
                  </p>
                  <h2
                    className="mt-2 text-3xl font-bold sm:text-5xl"
                    style={{ fontFamily: sectionHeadingFont }}
                  >
                    {inlineEdit(section.title || '', (value) => updateSection(idx, { ...section, title: value }), 'tiêu đề giới thiệu', 'span', false, 'Về bản thân')}
                  </h2>
                </div>
              </div>

              {/* 3-Column Showcase */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
                {/* Left: Intro + Learning Goals / Objective + Contact + CTA */}
                <div
                  data-about-frame="true"
                  className="flex flex-col justify-between gap-5 rounded-3xl border p-6 backdrop-blur-xl lg:col-span-4"
                  style={{
                    backgroundColor: glassSurface,
                    borderColor: borderSubtle,
                  }}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.18em]">
                      <span style={{ color: primary }}>TIỂU SỬ</span>
                      <span className="font-mono" style={{ color: mutedText }}>
                        PROFILE // 01
                      </span>
                    </div>
                    <p
                      className="whitespace-pre-line text-sm leading-relaxed"
                      style={{ color: text }}
                    >
                      {inlineEdit(section.biography || '', (value) => updateSection(idx, { ...section, biography: value }), 'nội dung giới thiệu', 'span', true, 'Nhập nội dung giới thiệu')}
                    </p>

                    {learningGoals && (
                      <div
                        className="rounded-2xl border p-3.5"
                        style={{
                          borderColor: borderCobalt,
                          backgroundColor: `color-mix(in srgb, ${primary} 8%, transparent)`,
                        }}
                      >
                        <p
                          className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em]"
                          style={{ color: primary }}
                        >
                          <Target className="h-3.5 w-3.5" />
                          <span>
                            {section.cardTitles?.learningGoals || 'Mục tiêu học tập'}
                          </span>
                        </p>
                        <p
                          className="mt-1.5 text-xs leading-relaxed"
                          style={{ color: mutedText }}
                        >
                          {learningGoals}
                        </p>
                      </div>
                    )}

                    {portfolioObjective && (
                      <div
                        className="rounded-2xl border p-3.5"
                        style={{
                          borderColor: borderSubtle,
                          backgroundColor: `color-mix(in srgb, ${bg} 55%, transparent)`,
                        }}
                      >
                        <p
                          className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em]"
                          style={{ color: primary }}
                        >
                          <Compass className="h-3.5 w-3.5" />
                          <span>
                            {section.cardTitles?.portfolioObjective ||
                              'Định hướng Portfolio'}
                          </span>
                        </p>
                        <p
                          className="mt-1.5 text-xs leading-relaxed"
                          style={{ color: mutedText }}
                        >
                          {portfolioObjective}
                        </p>
                      </div>
                    )}

                    {contactEntries.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {(editable ? contactEntries : contactEntries.slice(0, 4)).map((entry) => (
                          <div
                            key={entry.id}
                            className="flex items-center gap-2.5 text-xs"
                          >
                            <span className="shrink-0">{entry.icon}</span>
                            <div className="min-w-0 flex-1">
                              {editable ? (
                                inlineEdit(
                                  entry.value,
                                  entry.save,
                                  entry.label,
                                  'span',
                                  false,
                                  `Nhập ${entry.label.toLowerCase()}`,
                                )
                              ) : entry.href ? (
                                <a
                                  href={entry.href}
                                  target={
                                    entry.href.startsWith('http')
                                      ? '_blank'
                                      : undefined
                                  }
                                  rel={
                                    entry.href.startsWith('http')
                                      ? 'noopener noreferrer'
                                      : undefined
                                  }
                                  className="block truncate underline decoration-white/25 underline-offset-4 hover:opacity-80"
                                >
                                  {entry.value}
                                </a>
                              ) : (
                                <span className="block truncate">{entry.value}</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <a
                    href={projSec ? '#projects' : '#contact'}
                    onClick={(e) => {
                      e.preventDefault();
                      const targetId = projSec ? 'projects' : 'contact';
                      window.document
                        .getElementById(targetId)
                        ?.scrollIntoView({
                          behavior: prefersReducedMotion ? 'auto' : 'smooth',
                        });
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold uppercase tracking-[0.16em] transition-colors hover:bg-white/10"
                    style={{
                      borderColor: borderCobalt,
                      backgroundColor: `color-mix(in srgb, ${primary} 12%, transparent)`,
                      color: primary,
                    }}
                  >
                    <span>Xem dự án tiêu biểu</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>

                {/* Center: Framed Portrait */}
                <div
                  data-about-frame="true"
                  className="relative flex flex-col justify-between overflow-hidden rounded-3xl border p-4 backdrop-blur-xl lg:col-span-4"
                  style={{
                    backgroundColor: glassSurface,
                    borderColor: borderCobalt,
                    boxShadow: `0 20px 50px -20px color-mix(in srgb, ${primary} 30%, transparent)`,
                  }}
                >
                  <div className="mb-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em]">
                    <span style={{ color: primary }}>PORTRAIT // FRAME</span>
                    <span className="font-mono" style={{ color: mutedText }}>
                      VERIFIED
                    </span>
                  </div>

                  <div
                    className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border"
                    style={{ borderColor: borderSubtle, backgroundColor: bg }}
                  >
                    {aboutAvatarUrl ? (
                      <img
                        src={aboutAvatarUrl}
                        alt={ownerName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full flex-col items-center justify-center gap-3"
                        style={{
                          background: `radial-gradient(circle at 50% 35%, color-mix(in srgb, ${primary} 26%, ${surface}), ${bg})`,
                        }}
                      >
                        <span
                          className="text-5xl font-black"
                          style={{ color: primary, fontFamily: sectionHeadingFont }}
                        >
                          {getInitials(ownerName)}
                        </span>
                        <span
                          className="font-mono text-xs uppercase tracking-[0.22em]"
                          style={{ color: mutedText }}
                        >
                          {ownerRole}
                        </span>
                      </div>
                    )}
                  </div>

                  {(() => {
                    const cleanSchool = (section.educationSchool ?? '').replace(/[\s\u00A0\u200B-\u200D\u3164\uFEFF]+/g, ' ').trim();
                    const cleanDegree = (section.educationDegree ?? '').replace(/[\s\u00A0\u200B-\u200D\u3164\uFEFF]+/g, ' ').trim();
                    const cleanPeriod = (section.educationPeriod ?? '').replace(/[\s\u00A0\u200B-\u200D\u3164\uFEFF]+/g, ' ').trim();
                    if (!editable && !cleanSchool && !cleanDegree && !cleanPeriod) {
                      return null;
                    }
                    return (
                      <div
                        className="mt-3 rounded-2xl border p-3 text-xs"
                        style={{
                          borderColor: borderSubtle,
                          backgroundColor: `color-mix(in srgb, ${bg} 65%, transparent)`,
                        }}
                      >
                        {(editable || cleanSchool) && (
                          <p className="font-bold" style={{ color: text }}>
                            {inlineEdit(
                              cleanSchool,
                              (value) => updateSection(idx, { ...section, educationSchool: value }),
                              'trường học',
                              'span',
                              false,
                              'Nhập tên trường',
                            )}
                          </p>
                        )}
                        {(editable || cleanDegree || cleanPeriod) && (
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px]" style={{ color: mutedText }}>
                            {(editable || cleanDegree) &&
                              inlineEdit(
                                cleanDegree,
                                (value) => updateSection(idx, { ...section, educationDegree: value }),
                                'ngành học',
                                'span',
                                false,
                                'Nhập ngành học',
                              )}
                            {(editable || (cleanDegree && cleanPeriod)) && (
                              <span aria-hidden="true">·</span>
                            )}
                            {(editable || cleanPeriod) &&
                              inlineEdit(
                                cleanPeriod,
                                (value) => updateSection(idx, { ...section, educationPeriod: value }),
                                'niên khóa',
                                'span',
                                false,
                                'Niên khóa',
                              )}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Right: Interactive Numbered Capability Selector 01, 02, 03 */}
                <div
                  data-about-frame="true"
                  className="flex flex-col justify-between gap-4 rounded-3xl border p-6 backdrop-blur-xl lg:col-span-4"
                  style={{
                    backgroundColor: glassSurface,
                    borderColor: borderSubtle,
                  }}
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.18em]">
                      <span style={{ color: primary }}>NĂNG LỰC CỐT LÕI</span>
                      <span className="font-mono" style={{ color: mutedText }}>
                        SELECT 01–{String(capabilities.length).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="space-y-2.5" role="tablist" aria-label="Chọn năng lực nổi bật">
                      {capabilities.map((cap, cIdx) => {
                        const isSelected = safeCapIdx === cIdx;
                        const rowStyle = {
                          borderColor: isSelected ? primary : borderSubtle,
                          backgroundColor: isSelected
                            ? `color-mix(in srgb, ${primary} 14%, ${surface})`
                            : `color-mix(in srgb, ${bg} 55%, transparent)`,
                          boxShadow: isSelected
                            ? `0 0 24px -8px color-mix(in srgb, ${primary} 48%, transparent)`
                            : 'none',
                        };
                        const rowContent = (
                          <>
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold tabular-nums"
                              style={{
                                backgroundColor: isSelected
                                  ? primary
                                  : `color-mix(in srgb, ${primary} 14%, transparent)`,
                                color: isSelected ? onPrimary : primary,
                              }}
                            >
                              {cap.num}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p
                                className={`${editable ? 'break-words' : 'truncate'} text-sm font-bold`}
                                style={{ color: text }}
                              >
                                <TemplateInlineEdit
                                  value={cap.title}
                                  editable={editable}
                                  ariaLabel={`Chỉnh sửa tên năng lực ${cap.num}`}
                                  placeholder="Nhập tên năng lực"
                                  onActivate={() => {
                                    onSelectSection?.(idx);
                                    setActiveCapabilityIdx(cIdx);
                                  }}
                                  onSave={(value) => updateCapabilityField(cIdx, 'value', value)}
                                />
                              </p>
                              <p
                                className={`${editable ? 'break-words' : 'truncate'} text-[11px]`}
                                style={{ color: mutedText }}
                              >
                                <TemplateInlineEdit
                                  value={cap.label}
                                  editable={editable}
                                  ariaLabel={`Chỉnh sửa mô tả năng lực ${cap.num}`}
                                  placeholder="Nhập mô tả ngắn"
                                  onActivate={() => {
                                    onSelectSection?.(idx);
                                    setActiveCapabilityIdx(cIdx);
                                  }}
                                  onSave={(value) => updateCapabilityField(cIdx, 'label', value)}
                                />
                              </p>
                            </div>
                          </>
                        );

                        if (editable) {
                          return (
                            <div
                              key={`${cap.num}-${cIdx}`}
                              role="tab"
                              tabIndex={0}
                              aria-selected={isSelected}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveCapabilityIdx(cIdx);
                                onSelectSection?.(idx);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setActiveCapabilityIdx(cIdx);
                                  onSelectSection?.(idx);
                                }
                              }}
                              className="flex min-h-[52px] w-full cursor-pointer items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition-all duration-200"
                              style={rowStyle}
                            >
                              {rowContent}
                            </div>
                          );
                        }

                        return (
                          <button
                            key={`${cap.num}-${cIdx}`}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveCapabilityIdx(cIdx);
                            }}
                            className="flex min-h-[52px] w-full items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition-all duration-200"
                            style={rowStyle}
                          >
                            {rowContent}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Capability Detail Panel */}
                  {activeCap && (
                    <div
                      role="tabpanel"
                      className="rounded-2xl border p-4"
                      style={{
                        borderColor: borderCobalt,
                        backgroundColor: `color-mix(in srgb, ${primary} 8%, ${bg})`,
                      }}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
                        <span style={{ color: primary }}>
                          ACTIVE // {activeCap.num}
                        </span>
                        <Sparkles className="h-3.5 w-3.5" style={{ color: primary }} />
                      </div>
                      <p
                        className="mt-2 text-sm font-bold"
                        style={{ color: text }}
                      >
                        {inlineEdit(
                          activeCap.title,
                          (value) => updateCapabilityField(safeCapIdx, 'value', value),
                          `tiêu đề năng lực ${activeCap.num}`,
                          'span',
                          false,
                          'Nhập tên năng lực',
                        )}
                      </p>
                      <p
                        className="mt-1 text-xs leading-relaxed"
                        style={{ color: mutedText }}
                      >
                        {editable
                          ? inlineEdit(
                              activeCap.label,
                              (value) => updateCapabilityField(safeCapIdx, 'label', value),
                              `mô tả chi tiết năng lực ${activeCap.num}`,
                              'span',
                              true,
                              'Nhập mô tả năng lực',
                            )
                          : activeCap.detail}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        }

        case 'projects': {
          const visibleProjects = section.projects;
          const selectedProjectPosition =
            visibleProjects.length > 0
              ? Math.min(selectedProjectIndex + 1, visibleProjects.length)
              : 0;

          return (
            <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
              <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p
                    className="font-mono text-xs font-bold uppercase tracking-[0.24em]"
                    style={{ color: primary }}
                  >
                    02 // DỰ ÁN & BÀI TẬP
                  </p>
                  <h2
                    className="mt-2 text-3xl font-bold sm:text-5xl"
                    style={{ fontFamily: sectionHeadingFont }}
                  >
                    {inlineEdit(section.title || '', (value) => updateSection(idx, { ...section, title: value }), 'tiêu đề dự án', 'span', false, 'Dự án tiêu biểu')}
                  </h2>
                  {(section.subtitle || editable) && (
                    <p
                      className="mt-2 max-w-2xl text-sm leading-relaxed"
                      style={{ color: mutedText }}
                    >
                      {inlineEdit(section.subtitle || '', (value) => updateSection(idx, { ...section, subtitle: value }), 'mô tả dự án', 'span', true, 'Mô tả dự án')}
                    </p>
                  )}
                </div>
                <span
                  className="rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.18em] tabular-nums"
                  style={{
                    borderColor: borderCobalt,
                    backgroundColor: glassSurface,
                    color: primary,
                  }}
                >
                  {selectedProjectPosition} / {section.projects.length} BÀI TẬP
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {visibleProjects.map((proj, pIdx) => {
                  const coverUrl = sanitizeImgSrc(proj.media?.[0]?.url);
                  const originalIdx = section.projects.findIndex(
                    (item) => item.id === proj.id,
                  );
                  const resolvedIdx = originalIdx >= 0 ? originalIdx : pIdx;
                  const isSelected = selectedProjectIndex === resolvedIdx;
                  const isGenerating = generatingProjectId === proj.id;

                  return (
                    <article
                      key={proj.id}
                      id={`project-item-${resolvedIdx}`}
                      data-project-card="true"
                      data-project-id={proj.id}
                      data-selected-project={isSelected}
                      onClick={() => setSelectedProjectIndex(resolvedIdx)}
                      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[28px] border backdrop-blur-xl transition-all duration-300 hover:-translate-y-1"
                      style={{
                        backgroundColor: glassSurface,
                        borderColor: isSelected ? primary : borderSubtle,
                        boxShadow: isSelected
                          ? `0 16px 38px -18px rgba(2, 6, 23, 0.85), 0 0 0 1px ${borderCobalt}`
                          : '0 16px 38px -18px rgba(2, 6, 23, 0.85)',
                      }}
                    >
                      <button
                        type="button"
                        className="absolute inset-0 z-0 cursor-pointer"
                        aria-label={editable ? `Chọn bài ${resolvedIdx + 1}: ${proj.title}` : `Mở bài tập ${resolvedIdx + 1}: ${proj.title}`}
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedProjectIndex(resolvedIdx);
                          if (!editable) {
                            setModalState({
                              projects: section.projects,
                              index: resolvedIdx,
                              navigationLoop: true,
                            });
                          }
                        }}
                      />
                      <div className="relative z-10 pointer-events-none flex items-center justify-between gap-2 border-b px-5 py-3 text-[11px] font-bold uppercase tracking-[0.18em]" style={{ borderColor: borderSubtle, backgroundColor: `color-mix(in srgb, ${primary} 8%, transparent)` }}>
                        <span className="inline-flex min-w-0 items-center gap-2 truncate" style={{ color: primary }}>
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: primary }} />
                          <span className="truncate font-mono">PRJ-{String(resolvedIdx + 1).padStart(2, '0')} // {proj.category || 'CASE STUDY'}</span>
                        </span>
                        <span className="font-mono tabular-nums" style={{ color: mutedText }}>{resolvedIdx + 1} / {section.projects.length}</span>
                      </div>
                      {coverUrl ? (
                        <div className="pointer-events-none relative aspect-[16/8] max-h-[520px] w-full overflow-hidden border-b sm:aspect-[16/7]" style={{ borderColor: borderSubtle, backgroundColor: bg }}>
                          <img src={coverUrl} alt={proj.title} className="h-full w-full object-cover" />
                        </div>
                      ) : null}
                      <div className={`relative z-10 ${editable ? 'pointer-events-auto' : 'pointer-events-none'} grid flex-1 gap-7 px-6 py-8 sm:px-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(240px,.65fr)] lg:items-center lg:gap-10 lg:px-10 lg:py-10`}>
                        <div className="min-w-0 space-y-4">
                          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em]" style={{ color: primary }}>BÀI TẬP {String(resolvedIdx + 1).padStart(2, '0')}</p>
                          <h3 className="text-2xl font-bold leading-tight sm:text-4xl" style={{ fontFamily: sectionHeadingFont }}>
                            {inlineEdit(proj.title, (value) => updateProject(proj.id, { title: value }), 'tên dự án', 'span', false, 'Tên dự án')}
                          </h3>
                          {((proj.summary || proj.assignmentBrief) || editable) && (
                            <p className="max-w-3xl text-sm leading-relaxed sm:text-base" style={{ color: mutedText }}>
                              {inlineEdit(proj.summary || proj.assignmentBrief || '', (value) => updateProject(proj.id, { summary: value }), 'mô tả dự án', 'span', true, 'Nhập mô tả dự án')}
                            </p>
                          )}
                          {proj.tags.length > 0 && <div className="flex flex-wrap gap-2">{proj.tags.map((tag, tagIndex) => <span key={`${tag}-${tagIndex}`} className="rounded-full border px-3 py-1 text-xs" style={{ borderColor: borderSubtle, color: mutedText }}>#{inlineEdit(tag.replace(/^#+/, ''), (value) => updateProject(proj.id, {
                            tags: proj.tags.map((entry, entryIndex) =>
                              entryIndex === tagIndex ? value.replace(/^#+/, '') : entry,
                            ),
                          }), 'nhãn dự án', 'span', false, 'Nhãn')}</span>)}</div>}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          {proj.metrics.slice(0, 4).map((metric, metricIndex) => (
                            <div key={`${metric.label}-${metricIndex}`} className="min-h-24 rounded-2xl border p-4" style={{ borderColor: borderSubtle, backgroundColor: `color-mix(in srgb, ${bg} 50%, transparent)` }}>
                              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: mutedText }}>
                                {inlineEdit(metric.label, (value) => updateProject(proj.id, {
                                  metrics: proj.metrics.map((entry, entryIndex) =>
                                    entryIndex === metricIndex ? { ...entry, label: value } : entry,
                                  ),
                                }), 'nhãn chỉ số dự án', 'span', false, 'Nhãn')}
                              </p>
                              <p className="mt-2 text-sm font-bold leading-snug sm:text-base" style={{ color: primary }}>
                                {inlineEdit(metric.value, (value) => updateProject(proj.id, {
                                  metrics: proj.metrics.map((entry, entryIndex) =>
                                    entryIndex === metricIndex ? { ...entry, value } : entry,
                                  ),
                                }), 'giá trị chỉ số dự án', 'span', false, 'Giá trị')}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                      {editable && onRegenerateProjectImage && coverUrl && (
                        <button
                          type="button"
                          className="absolute right-4 top-16 z-20 pointer-events-auto inline-flex min-h-10 items-center gap-2 rounded-full border bg-slate-950/85 px-4 text-xs font-semibold text-white backdrop-blur-md"
                          disabled={isGenerating}
                          onClick={(event) => { event.stopPropagation(); onRegenerateProjectImage(proj.id); }}
                          aria-label={`Tạo lại ảnh bài ${resolvedIdx + 1}`}
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                          {isGenerating ? 'Đang tạo...' : 'Tạo lại ảnh'}
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          );
        }

        case 'skills': {
          const visibleCategories = getVisibleSkillCategories(section);
          const columns = section.cardColumns ?? 3;
          const gridClass =
            columns === 1 || section.cardWidth === 'full' || section.cardWidth === '100%'
              ? 'grid-cols-1'
              : columns === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : columns === 4
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                  : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';
          const cardAlign = section.cardAlign ?? 'left';
          const justifySelf =
            cardAlign === 'center' ? 'center' : cardAlign === 'right' ? 'end' : 'start';
          const cardMargin =
            cardAlign === 'center'
              ? '0 auto'
              : cardAlign === 'right'
                ? '0 0 0 auto'
                : undefined;
          return (
            <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
              <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p
                    className="font-mono text-xs font-bold uppercase tracking-[0.24em]"
                    style={{ color: primary }}
                  >
                    03 // KỸ NĂNG & CÔNG CỤ
                  </p>
                  <h2
                    className="mt-2 text-3xl font-bold sm:text-5xl"
                    style={{ fontFamily: sectionHeadingFont }}
                  >
                    {inlineEdit(section.title || '', (value) => updateSection(idx, { ...section, title: value }), 'tiêu đề kỹ năng', 'span', false, 'Kỹ năng chuyên môn')}
                  </h2>
                </div>
                <span
                  className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.18em]"
                  style={{ color: mutedText }}
                >
                  <Cpu className="h-4 w-4" style={{ color: primary }} />
                  {visibleCategories.length} NHÓM
                </span>
              </div>

              <div
                data-skills-columns={String(columns)}
                data-skills-align={cardAlign}
                data-skills-layout={section.variant}
                className={`grid gap-6 ${gridClass}`}
              >
                {visibleCategories.map(({ category: cat, index: cIdx }) => {
                  const cardWidth = resolveCardDimension(cat.width || section.cardWidth);
                  const cardHeight = resolveCardDimension(cat.height || section.cardHeight);
                  return (
                    <div
                      key={`${cat.name}-${cIdx}`}
                      className="surface-block flex min-w-0 max-w-full flex-col justify-between overflow-hidden rounded-3xl border backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5"
                      style={{
                        backgroundColor: glassSurface,
                        borderColor: borderSubtle,
                        width: cardWidth,
                        minHeight: cardHeight,
                        justifySelf: cardWidth ? justifySelf : undefined,
                        margin: cardWidth ? cardMargin : undefined,
                      }}
                    >
                    <div
                      className="flex items-center justify-between border-b px-5 py-3 text-[11px] font-bold uppercase tracking-[0.18em]"
                      style={{
                        borderColor: borderSubtle,
                        backgroundColor: `color-mix(in srgb, ${primary} 8%, transparent)`,
                      }}
                    >
                      <span className="truncate" style={{ color: primary }}>
                        {inlineEdit(cat.name, (value) => updateSection(idx, {
                          ...section,
                          categories: section.categories.map((category, categoryIndex) =>
                            categoryIndex === cIdx ? { ...category, name: value } : category,
                          ),
                        }), 'nhóm kỹ năng', 'span', false, 'Tên nhóm')}
                      </span>
                      <span className="font-mono tabular-nums" style={{ color: mutedText }}>
                        0{cIdx + 1}
                      </span>
                    </div>

                    <div className={section.variant === 'icon-badges' ? 'flex flex-wrap gap-2 p-5' : 'flex-1 space-y-3 p-5'}>
                      {section.variant === 'icon-badges'
                        ? cat.skills.map((skill, sIdx) => {
                            const iconUrl = sanitizeImgSrc(skill.iconUrl);
                            return (
                              <span
                                key={`${skill.name}-${sIdx}`}
                                className="inline-flex min-h-9 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold"
                                style={{ borderColor: borderSubtle, backgroundColor: `color-mix(in srgb, ${primary} 8%, transparent)`, color: text }}
                              >
                                {iconUrl && <img src={iconUrl} alt="" className="h-4 w-4 shrink-0 rounded object-contain" />}
                                {inlineEdit(skill.name, (value) => updateSection(idx, {
                                  ...section,
                                  categories: section.categories.map((category, categoryIndex) =>
                                    categoryIndex === cIdx
                                      ? {
                                          ...category,
                                          skills: category.skills.map((item, itemIndex) =>
                                            itemIndex === sIdx ? { ...item, name: value } : item,
                                          ),
                                        }
                                      : category,
                                  ),
                                }), 'kỹ năng', 'span', false, 'Tên kỹ năng')}
                                {section.variant === 'progress-bars' && typeof skill.level === 'number' && <span className="font-mono text-[10px]" style={{ color: primary }}>{skill.level}%</span>}
                              </span>
                            );
                          })
                        : cat.skills.map((skill, sIdx) => {
                            const hasLevel = typeof skill.level === 'number';
                            return (
                              <div
                                key={`${skill.name}-${sIdx}`}
                                className={section.variant === 'canva-visual-grid' ? 'rounded-xl border p-3' : 'space-y-1.5'}
                                style={section.variant === 'canva-visual-grid' ? { borderColor: borderSubtle, backgroundColor: `color-mix(in srgb, ${primary} 5%, transparent)` } : undefined}
                              >
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                  <span className="min-w-0 truncate" style={{ color: text }}>
                                    {inlineEdit(skill.name, (value) => updateSection(idx, {
                                      ...section,
                                      categories: section.categories.map((category, categoryIndex) =>
                                        categoryIndex === cIdx
                                          ? {
                                              ...category,
                                              skills: category.skills.map((item, itemIndex) =>
                                                itemIndex === sIdx ? { ...item, name: value } : item,
                                              ),
                                            }
                                          : category,
                                      ),
                                    }), 'kỹ năng', 'span', false, 'Tên kỹ năng')}
                                  </span>
                                  {section.variant === 'progress-bars' && hasLevel && <span className="shrink-0 font-mono text-[11px] tabular-nums" style={{ color: primary }}>{skill.level}%</span>}
                                </div>
                                {hasLevel && section.variant === 'progress-bars' && (
                                  <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${bg} 75%, transparent)` }}>
                                    <div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, skill.level ?? 0))}%`, background: `linear-gradient(90deg, ${primary}, ${secondary})` }} />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                    </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }

        case 'experience': {
          return (
            <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
              <div className="mb-10">
                <p
                  className="font-mono text-xs font-bold uppercase tracking-[0.24em]"
                  style={{ color: primary }}
                >
                  04 // KINH NGHIỆM & HOẠT ĐỘNG
                </p>
                <h2
                  className="mt-2 text-3xl font-bold sm:text-5xl"
                  style={{ fontFamily: sectionHeadingFont }}
                >
                  {inlineEdit(section.title || '', (value) => updateSection(idx, { ...section, title: value }), 'tiêu đề kinh nghiệm', 'span', false, 'Kinh nghiệm')}
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {section.items.map((item, eIdx) => (
                  <div
                    key={item.id || eIdx}
                    className="surface-block overflow-hidden rounded-3xl border backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5"
                    style={{
                      backgroundColor: glassSurface,
                      borderColor: borderSubtle,
                    }}
                  >
                    <div
                      className="flex items-center justify-between gap-2 border-b px-5 py-3 text-[11px] font-bold uppercase tracking-[0.16em]"
                      style={{
                        borderColor: borderSubtle,
                        backgroundColor: `color-mix(in srgb, ${primary} 8%, transparent)`,
                      }}
                    >
                      <span className="truncate font-mono" style={{ color: primary }}>
                        {inlineEdit(item.period, (value) => updateSection(idx, {
                          ...section,
                          items: section.items.map((entry, itemIndex) =>
                            itemIndex === eIdx ? { ...entry, period: value } : entry,
                          ),
                        }), 'thời gian kinh nghiệm', 'span', false, 'Thời gian')}
                      </span>
                      <Layers className="h-3.5 w-3.5 shrink-0" style={{ color: primary }} />
                    </div>
                    <div className="space-y-3 p-6">
                      <div>
                        <h3
                          className="text-lg font-bold sm:text-xl"
                          style={{ fontFamily: sectionHeadingFont }}
                        >
                          {inlineEdit(item.role, (value) => updateSection(idx, {
                            ...section,
                            items: section.items.map((entry, itemIndex) =>
                              itemIndex === eIdx ? { ...entry, role: value } : entry,
                            ),
                          }), 'vai trò kinh nghiệm', 'span', false, 'Vai trò')}
                        </h3>
                        <p className="mt-0.5 text-xs font-semibold" style={{ color: primary }}>
                          {inlineEdit(item.organization, (value) => updateSection(idx, {
                            ...section,
                            items: section.items.map((entry, itemIndex) =>
                              itemIndex === eIdx ? { ...entry, organization: value } : entry,
                            ),
                          }), 'tổ chức', 'span', false, 'Tổ chức')}
                        </p>
                      </div>
                      {(item.description || editable) && (
                        <p
                          className="text-sm leading-relaxed"
                          style={{ color: mutedText }}
                        >
                          {inlineEdit(item.description || '', (value) => updateSection(idx, {
                            ...section,
                            items: section.items.map((entry, itemIndex) =>
                              itemIndex === eIdx ? { ...entry, description: value } : entry,
                            ),
                          }), 'mô tả kinh nghiệm', 'span', true, 'Mô tả kinh nghiệm')}
                        </p>
                      )}
                      {item.achievements.length > 0 && (
                        <ul className="space-y-1.5 pt-1">
                          {item.achievements.map((ach, aIdx) => (
                            <li
                              key={aIdx}
                              className="flex items-start gap-2 text-xs leading-relaxed"
                              style={{ color: text }}
                            >
                              <span
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                                style={{ backgroundColor: primary }}
                              />
                              <span>{inlineEdit(ach, (value) => updateSection(idx, {
                                ...section,
                                items: section.items.map((entry, itemIndex) =>
                                  itemIndex === eIdx
                                    ? {
                                        ...entry,
                                        achievements: entry.achievements.map((achievement, achievementIndex) =>
                                          achievementIndex === aIdx ? value : achievement,
                                        ),
                                      }
                                    : entry,
                                ),
                              }), 'thành tựu', 'span', false, 'Thành tựu')}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        case 'education': {
          const educationLayout = section.variant ?? 'academic-grid';
          const educationGridClass =
            educationLayout === 'timeline'
              ? 'relative grid grid-cols-1 gap-5 pl-6 before:absolute before:bottom-4 before:left-1 before:top-4 before:w-px before:bg-white/10'
              : educationLayout === 'compact-list'
                ? 'grid grid-cols-1 gap-3'
                : educationLayout === 'bento'
                  ? 'grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3'
                  : 'grid grid-cols-1 gap-6 md:grid-cols-2';
          return (
            <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
              <div className="mb-10">
                <p
                  className="font-mono text-xs font-bold uppercase tracking-[0.24em]"
                  style={{ color: primary }}
                >
                  05 // HỌC VẤN & ĐÀO TẠO
                </p>
                <h2
                  className="mt-2 text-3xl font-bold sm:text-5xl"
                  style={{ fontFamily: sectionHeadingFont }}
                >
                  {inlineEdit(section.title || '', (value) => updateSection(idx, { ...section, title: value }), 'tiêu đề học vấn', 'span', false, 'Học vấn')}
                </h2>
              </div>

              <div data-education-layout={educationLayout} className={educationGridClass}>
                {section.items.map((item, edIdx) => (
                  <div
                    key={`${item.school}-${edIdx}`}
                    className={`surface-block overflow-hidden border backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 ${
                      educationLayout === 'compact-list'
                        ? 'rounded-2xl'
                        : 'rounded-3xl'
                    } ${
                      educationLayout === 'bento' && edIdx === 0 && section.items.length > 2
                        ? 'md:col-span-2'
                        : ''
                    } ${educationLayout === 'timeline' ? 'relative before:absolute before:-left-[26px] before:top-8 before:h-2.5 before:w-2.5 before:rounded-full before:border-2 before:border-[var(--primary)] before:bg-slate-950 before:content-[\'\']' : ''}`}
                    style={{
                      backgroundColor: glassSurface,
                      borderColor: educationLayout === 'timeline' ? borderCobalt : borderSubtle,
                    }}
                  >
                    {educationLayout !== 'compact-list' && (
                      <div
                        className="flex items-center justify-between gap-2 border-b px-5 py-3 text-[11px] font-bold uppercase tracking-[0.16em]"
                        style={{
                          borderColor: borderSubtle,
                          backgroundColor: `color-mix(in srgb, ${primary} 8%, transparent)`,
                        }}
                      >
                        <span className="truncate font-mono" style={{ color: primary }}>
                          {inlineEdit(item.period, (value) => updateSection(idx, {
                            ...section,
                            items: section.items.map((entry, itemIndex) =>
                              itemIndex === edIdx ? { ...entry, period: value } : entry,
                            ),
                          }), 'thời gian học vấn', 'span', false, 'Thời gian')}
                        </span>
                        <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: primary }} />
                      </div>
                    )}
                    <div className={educationLayout === 'compact-list' ? 'flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-5' : 'space-y-2.5 p-6'}>
                      {educationLayout === 'compact-list' && (
                        <span className="shrink-0 font-mono text-xs font-bold" style={{ color: primary }}>
                          {inlineEdit(item.period, (value) => updateSection(idx, {
                            ...section,
                            items: section.items.map((entry, itemIndex) =>
                              itemIndex === edIdx ? { ...entry, period: value } : entry,
                            ),
                          }), 'thời gian học vấn', 'span', false, 'Thời gian')}
                        </span>
                      )}
                      <h3
                        className="text-lg font-bold sm:text-xl"
                        style={{ fontFamily: sectionHeadingFont }}
                      >
                        {inlineEdit(item.degree, (value) => updateSection(idx, {
                          ...section,
                          items: section.items.map((entry, itemIndex) =>
                            itemIndex === edIdx ? { ...entry, degree: value } : entry,
                          ),
                        }), 'bằng cấp', 'span', false, 'Bằng cấp')}
                      </h3>
                      <p className="text-sm font-semibold" style={{ color: primary }}>
                        {inlineEdit(item.school, (value) => updateSection(idx, {
                          ...section,
                          items: section.items.map((entry, itemIndex) =>
                            itemIndex === edIdx ? { ...entry, school: value } : entry,
                          ),
                        }), 'trường học', 'span', false, 'Trường học')}
                      </p>
                      {(item.gpaOrHonors || editable) && (
                        <div
                          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
                          style={{
                            borderColor: borderCobalt,
                            backgroundColor: `color-mix(in srgb, ${primary} 12%, transparent)`,
                            color: primary,
                          }}
                        >
                          <Award className="h-3.5 w-3.5" />
                          <span>
                            {inlineEdit(item.gpaOrHonors || '', (value) => updateSection(idx, {
                              ...section,
                              items: section.items.map((entry, itemIndex) =>
                                itemIndex === edIdx ? { ...entry, gpaOrHonors: value } : entry,
                              ),
                            }), 'thành tích học tập', 'span', false, 'GPA hoặc thành tích')}
                          </span>
                        </div>
                      )}
                      {(item.details || editable) && (
                        <p
                          className="pt-1 text-sm leading-relaxed"
                          style={{ color: mutedText }}
                        >
                          {inlineEdit(item.details || '', (value) => updateSection(idx, {
                            ...section,
                            items: section.items.map((entry, itemIndex) =>
                              itemIndex === edIdx ? { ...entry, details: value } : entry,
                            ),
                          }), 'chi tiết học vấn', 'span', true, 'Chi tiết học vấn')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        case 'contact': {
          const conclusion = section.conclusion ?? DEFAULT_CONCLUSION_CONFIG;
          const conclusionProjects = projSec?.projects ?? [];
          const projectLinks =
            conclusion.projectLinks.length > 0
              ? conclusion.projectLinks
              : conclusionProjects.map((p, i) => ({
                  id: p.id || `prj-${i}`,
                  title: p.title,
                  text: p.category || '',
                  href: p.docxUrl || `#project-item-${i}`,
                }));

          return (
            <div className="relative mx-auto max-w-6xl space-y-16 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
              {/* Conclusion Block (#conclusion anchor for PublicPortfolioClient TOC) */}
              <div id="conclusion" className="scroll-mt-24 space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p
                      className="font-mono text-xs font-bold uppercase tracking-[0.24em]"
                      style={{ color: primary }}
                    >
                      {conclusion.eyebrow || '05 // REFLECT & GROW'}
                    </p>
                    <h2
                      className="mt-2 text-3xl font-bold sm:text-5xl"
                      style={{ fontFamily: sectionHeadingFont }}
                    >
                      {conclusion.title || 'Tổng kết & Định hướng'}
                    </h2>
                  </div>
                </div>

                {conclusion.cards.length > 0 && (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                    {conclusion.cards.map((card) => (
                      <article
                        key={card.id}
                        className="flex flex-col justify-between rounded-3xl border p-6 backdrop-blur-xl"
                        style={{
                          backgroundColor:
                            card.backgroundColor ||
                            conclusion.cardBackgroundColor ||
                            glassSurface,
                          borderColor:
                            conclusion.cardBorderColor || borderSubtle,
                          color: card.textColor || text,
                        }}
                      >
                        <div>
                          <span
                            className="font-mono text-xl font-black tabular-nums"
                            style={{ color: primary }}
                          >
                            {card.number}
                          </span>
                          <h3
                            className="mt-2 text-lg font-bold"
                            style={{
                              fontFamily: sectionHeadingFont,
                              color: card.titleColor || text,
                            }}
                          >
                            {card.title}
                          </h3>
                          {card.body && (
                            <p
                              className="mt-2.5 text-sm leading-relaxed"
                              style={{ color: mutedText }}
                            >
                              {card.body}
                            </p>
                          )}
                          {card.bullets.length > 0 && (
                            <ul className="mt-3 space-y-1.5">
                              {card.bullets.map((b, bIdx) => (
                                <li
                                  key={bIdx}
                                  className="flex items-start gap-2 text-xs leading-relaxed"
                                  style={{ color: mutedText }}
                                >
                                  <span
                                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                                    style={{ backgroundColor: primary }}
                                  />
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {(projectLinks.length > 0 || conclusion.closingNote) && (
                  <div className="space-y-5">
                    {projectLinks.length > 0 && (
                      <div
                        className="rounded-3xl border p-6 backdrop-blur-xl"
                        style={{
                          backgroundColor: glassSurface,
                          borderColor: borderSubtle,
                        }}
                      >
                        <h3
                          className="text-base font-bold"
                          style={{ fontFamily: sectionHeadingFont }}
                        >
                          {conclusion.projectLinksTitle}
                        </h3>
                        <ol className="mt-4 space-y-2.5">
                          {projectLinks.map((item, lIdx) => {
                            const safeUrl = sanitizeHref(item.href);
                            return (
                              <li
                                key={item.id}
                                className="flex items-start gap-2.5 text-xs leading-relaxed"
                              >
                                <span
                                  className="font-mono font-bold tabular-nums"
                                  style={{ color: primary }}
                                >
                                  {String(lIdx + 1).padStart(2, '0')}.
                                </span>
                                {safeUrl ? (
                                  <a
                                    href={safeUrl}
                                    target={
                                      safeUrl.startsWith('#') ? undefined : '_blank'
                                    }
                                    rel={
                                      safeUrl.startsWith('#')
                                        ? undefined
                                        : 'noopener noreferrer'
                                    }
                                    className="underline decoration-white/25 underline-offset-4 hover:opacity-80"
                                  >
                                    {item.title}
                                  </a>
                                ) : (
                                  <span>{item.title}</span>
                                )}
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    )}

                    {conclusion.closingNote && (
                      <p
                        className="border-l-2 pl-4 text-xs leading-relaxed"
                        style={{ borderColor: primary, color: mutedText }}
                      >
                        {conclusion.closingNote}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Split Contact Summary + ↗ Social Cards */}
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
                {/* Left: Contact Summary + Optional Quick Form */}
                <div
                  className="space-y-6 rounded-3xl border p-6 backdrop-blur-xl sm:p-8 lg:col-span-7"
                  style={{
                    backgroundColor: glassSurface,
                    borderColor: borderCobalt,
                  }}
                >
                  <div>
                    <p
                      className="font-mono text-xs font-bold uppercase tracking-[0.24em]"
                      style={{ color: primary }}
                    >
                      06 // KẾT NỐI & HỢP TÁC
                    </p>
                    <h2
                      className="mt-2 text-3xl font-bold sm:text-4xl"
                      style={{ fontFamily: sectionHeadingFont }}
                    >
                      {inlineEdit(section.title || '', (value) => updateSection(idx, { ...section, title: value }), 'tiêu đề liên hệ', 'span', false, 'Liên hệ hợp tác')}
                    </h2>
                    {(section.subtitle || editable) && (
                      <p
                        className="mt-2 text-sm leading-relaxed"
                        style={{ color: mutedText }}
                      >
                        {inlineEdit(section.subtitle || '', (value) => updateSection(idx, { ...section, subtitle: value }), 'lời nhắn liên hệ', 'span', true, 'Lời nhắn liên hệ')}
                      </p>
                    )}
                  </div>

                  {section.showContactForm && (
                    <div
                      className="rounded-2xl border p-5"
                      style={{
                        borderColor: borderSubtle,
                        backgroundColor: `color-mix(in srgb, ${bg} 70%, transparent)`,
                      }}
                    >
                      {contactSent ? (
                        <div className="flex flex-col items-center justify-center py-6 text-center">
                          <CheckCircle2
                            className="h-10 w-10"
                            style={{ color: '#34D399' }}
                          />
                          <p className="mt-2 text-base font-bold">
                            Đã ghi nhận lời nhắn!
                          </p>
                          <p
                            className="mt-1 text-xs"
                            style={{ color: mutedText }}
                          >
                            Cảm ơn bạn đã kết nối qua Portfolio.
                          </p>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setContactSent(false);
                            }}
                            className="mt-4 min-h-[36px] rounded-full border px-4 py-1.5 text-xs font-semibold"
                            style={{ borderColor: borderCobalt, color: primary }}
                          >
                            Gửi lời nhắn khác
                          </button>
                        </div>
                      ) : (
                        <form
                          className="space-y-3"
                          onSubmit={(e) => {
                            e.preventDefault();
                            setContactSent(true);
                          }}
                        >
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <input
                              type="text"
                              required
                              placeholder="Họ tên của bạn"
                              onClick={(e) => e.stopPropagation()}
                              className="min-h-[42px] w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                              style={{
                                borderColor: borderSubtle,
                                backgroundColor: surface,
                                color: text,
                              }}
                            />
                            <input
                              type="email"
                              required
                              placeholder="Email liên hệ"
                              onClick={(e) => e.stopPropagation()}
                              className="min-h-[42px] w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                              style={{
                                borderColor: borderSubtle,
                                backgroundColor: surface,
                                color: text,
                              }}
                            />
                          </div>
                          <textarea
                            rows={3}
                            required
                            placeholder="Nội dung trao đổi hoặc lời mời hợp tác..."
                            onClick={(e) => e.stopPropagation()}
                            className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                            style={{
                              borderColor: borderSubtle,
                              backgroundColor: surface,
                              color: text,
                            }}
                          />
                          <button
                            type="submit"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] transition-transform hover:-translate-y-0.5"
                            style={{
                              background: `linear-gradient(135deg, ${primary}, ${secondary})`,
                              color: onPrimary,
                            }}
                          >
                            <Send className="h-4 w-4" />
                            <span>Gửi tin nhắn</span>
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {/* Thank You & Course Metadata Strip */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs"
                    style={{ borderColor: borderSubtle, color: mutedText }}
                  >
                    <span className="font-bold" style={{ color: text }}>
                      {inlineEdit(section.thankYouTitle || 'Thank You !', (value) => updateSection(idx, {
                        ...section,
                        thankYouTitle: value,
                      }), 'lời cảm ơn', 'span', false, 'Thank You !')} —{' '}
                      {inlineEdit(section.thankYouMessage || 'THANK YOU FOR WATCHING!', (value) => updateSection(idx, {
                        ...section,
                        thankYouMessage: value,
                      }), 'nội dung cảm ơn', 'span', false, 'THANK YOU FOR WATCHING!')}
                    </span>
                    {section.courseInfo?.courseCode && (
                      <span className="font-mono text-[11px]" style={{ color: primary }}>
                        {section.courseInfo.courseCode}
                        {section.courseInfo.studentId
                          ? ` · ${section.courseInfo.studentId}`
                          : ''}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right: ↗ Social & Direct Contact Link Cards */}
                <div className="space-y-3 lg:col-span-5">
                  {(editable || ownerEmail) && (
                    editable ? (
                      <div
                        className="flex min-h-[68px] items-center gap-3 rounded-2xl border p-4 backdrop-blur-xl"
                        style={{
                          backgroundColor: glassSurface,
                          borderColor: borderCobalt,
                        }}
                      >
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: `color-mix(in srgb, ${primary} 16%, transparent)`,
                            color: primary,
                          }}
                        >
                          <Mail className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className="font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
                            style={{ color: primary }}
                          >
                            EMAIL TRỰC TIẾP
                          </p>
                          <p className="truncate text-sm font-semibold">
                            {inlineEdit(ownerEmail || '', (value) => updateAboutContact('email', value), 'email', 'span', false, 'Nhập email')}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <a
                        href={`mailto:${ownerEmail}`}
                        onClick={(e) => e.stopPropagation()}
                        className="group flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border p-4 backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5"
                        style={{
                          backgroundColor: glassSurface,
                          borderColor: borderCobalt,
                        }}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: `color-mix(in srgb, ${primary} 16%, transparent)`,
                              color: primary,
                            }}
                          >
                            <Mail className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p
                              className="font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
                              style={{ color: primary }}
                            >
                              EMAIL TRỰC TIẾP
                            </p>
                            <p className="truncate text-sm font-semibold">{ownerEmail}</p>
                          </div>
                        </div>
                        <ArrowUpRight
                          className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          style={{ color: primary }}
                        />
                      </a>
                    )
                  )}

                  {ownerSocials.map((soc, sIdx) => {
                    const safeUrl = sanitizeHref(soc.url);
                    if (!safeUrl) return null;
                    return (
                      <a
                        key={`${soc.platform}-${sIdx}`}
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="group flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border p-4 backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5"
                        style={{
                          backgroundColor: glassSurface,
                          borderColor: borderSubtle,
                        }}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: `color-mix(in srgb, ${primary} 12%, transparent)`,
                              color: primary,
                            }}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p
                              className="font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
                              style={{ color: mutedText }}
                            >
                              SOCIAL CHANNEL
                            </p>
                            <p className="truncate text-sm font-semibold">
                              {soc.platform}
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight
                          className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          style={{ color: primary }}
                        />
                      </a>
                    );
                  })}

                  {!ownerEmail && ownerSocials.length === 0 && (
                    <div
                      className="rounded-2xl border p-6 text-center text-xs"
                      style={{
                        backgroundColor: glassSurface,
                        borderColor: borderSubtle,
                        color: mutedText,
                      }}
                    >
                      <Terminal
                        className="mx-auto mb-2 h-5 w-5"
                        style={{ color: primary }}
                      />
                      Sẵn sàng trao đổi và hợp tác qua hồ sơ năng lực trực tuyến.
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        }
      }
    };

    return (
      <section
        key={`${section.type}-${idx}`}
        id={isFirstOfType ? section.type : undefined}
        data-section-index={idx}
        data-section-type={section.type}
        data-section-motif={section.motif ?? 'none'}
        data-section-custom-background={section.backgroundColor ? 'true' : 'false'}
        data-section-custom-surface={section.surfaceColor ? 'true' : 'false'}
        data-section-custom-heading-color={section.headingColor ? 'true' : 'false'}
        data-section-custom-text-color={section.textColor ? 'true' : 'false'}
        style={sectionStyle}
        onClick={() => {
          if (editable && onSelectSection) {
            onSelectSection(idx);
          }
        }}
        className={`relative border-b transition ${
          editable ? 'cursor-pointer hover:ring-2 hover:ring-inset hover:ring-sky-400/40' : ''
        } ${isActive ? 'ring-2 ring-inset ring-sky-400' : ''}`}
      >
        {section.motif && section.motif !== 'none' && (
          <SectionMotif
            presetId={section.motif}
            primaryColor={sectionAccent}
            opacity={0.18}
            className="absolute inset-0"
          />
        )}

        {editable && (
          <div
            className="pointer-events-none absolute right-4 top-3 z-20 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md"
            style={{
              borderColor: borderCobalt,
              backgroundColor: dockBg,
              color: primary,
            }}
          >
            {getSectionNavLabel(section)}
          </div>
        )}

        {renderInner()}

        {section.tags && section.tags.length > 0 && (
          <div className="relative z-10 mx-auto flex max-w-6xl flex-wrap gap-2 px-4 pb-8 sm:px-6 lg:px-8">
            {section.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border px-3 py-1 text-[11px] font-semibold"
                style={{
                  borderColor: borderCobalt,
                  color: primary,
                  backgroundColor: `color-mix(in srgb, ${primary} 10%, transparent)`,
                }}
              >
                #{tag.replace(/^#+/, '')}
              </span>
            ))}
          </div>
        )}
      </section>
    );
  };

  return (
    <div
      ref={rootRef}
      style={rootStyle}
      data-effect-tilt={effectiveTilt ? 'enabled' : 'disabled'}
      data-effect-glow={theme.effects?.enableGlow ? 'enabled' : 'disabled'}
      data-effect-parallax={theme.effects?.enableParallax ? 'enabled' : 'disabled'}
      data-effect-float={theme.effects?.enableFloat ? 'enabled' : 'disabled'}
      data-effect-sparkles={theme.effects?.enableSparkles ? 'enabled' : 'disabled'}
      data-reveal-variant={theme.effects?.revealVariant ?? 'fade-up'}
      className={`theme-cyber-lanyard relative min-h-screen w-full max-w-full overflow-x-clip antialiased ${
        !editable ? 'pb-20 lg:pb-24' : ''
      }`}
    >
      <style>{`
        @keyframes clCursorBlink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0.15; }
        }
        @keyframes clPulseDot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(0.85); }
        }
        .cl-cursor {
          animation: clCursorBlink 1.1s steps(2, start) infinite;
        }
        .cl-pulse-dot {
          animation: clPulseDot 2.4s ease-in-out infinite;
        }
        .cl-nav-scroll {
          scrollbar-width: thin;
          scrollbar-color: color-mix(in srgb, var(--primary) 65%, transparent) transparent;
          overscroll-behavior-x: contain;
          scroll-behavior: smooth;
        }
        .cl-nav-scroll::-webkit-scrollbar {
          height: 3px;
        }
        .cl-nav-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .cl-nav-scroll::-webkit-scrollbar-thumb {
          border-radius: 999px;
          background: color-mix(in srgb, var(--primary) 65%, transparent);
        }
        [data-section-custom-heading-color="true"] .cl-gradient-text {
          background: none !important;
          -webkit-text-fill-color: currentColor !important;
          color: var(--section-heading-color) !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .cl-cursor, .cl-pulse-dot {
            animation: none !important;
          }
        }
      `}</style>

      {/* Pure-CSS Starfield & Cobalt Nebula Backdrop (Strictly Contained inside absolute inset-0) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {/* Subtle Pure-CSS Starfield */}
        <div
          className="absolute inset-0 opacity-65"
          style={{
            backgroundImage: `
              radial-gradient(1.2px 1.2px at 12% 18%, rgba(243,247,255,0.65) 50%, transparent 100%),
              radial-gradient(1px 1px at 28% 42%, rgba(147,197,253,0.55) 50%, transparent 100%),
              radial-gradient(1.4px 1.4px at 47% 14%, rgba(243,247,255,0.6) 50%, transparent 100%),
              radial-gradient(1px 1px at 66% 32%, rgba(105,165,255,0.65) 50%, transparent 100%),
              radial-gradient(1.2px 1.2px at 84% 22%, rgba(243,247,255,0.55) 50%, transparent 100%),
              radial-gradient(1px 1px at 19% 74%, rgba(147,197,253,0.5) 50%, transparent 100%),
              radial-gradient(1.3px 1.3px at 73% 68%, rgba(243,247,255,0.5) 50%, transparent 100%),
              radial-gradient(1px 1px at 91% 84%, rgba(105,165,255,0.55) 50%, transparent 100%)
            `,
            backgroundSize: '360px 360px',
          }}
        />
        {/* Radial Cobalt Nebula Glows */}
        <div
          className="absolute -left-32 -top-24 h-[520px] w-[520px] rounded-full opacity-35 blur-3xl"
          style={{
            background: `radial-gradient(circle, color-mix(in srgb, ${secondary} 45%, transparent) 0%, transparent 70%)`,
          }}
        />
        <div
          className="absolute -right-24 top-1/4 h-[560px] w-[560px] rounded-full opacity-30 blur-3xl"
          style={{
            background: `radial-gradient(circle, color-mix(in srgb, ${primary} 38%, transparent) 0%, transparent 70%)`,
          }}
        />
      </div>

      {/* Studio Background Illustration & Visual Effects Layers */}
      <BackgroundIllustrationLayer
        config={theme.backgroundIllustration}
        primaryColor={primary}
      />
      <VisualEffectsLayer
        effects={theme.effects}
        primaryColor={primary}
        secondaryColor={secondary}
      />

      {/* Centered Floating Dark Glass Pill Dock */}
      <header
        className={`z-30 mx-auto max-w-[1600px] px-3 sm:px-6 no-print ${
          hasTopPublicToc ? 'relative pt-14' : 'sticky top-3 pt-3'
        }`}
      >
        <div
          className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 rounded-full border px-3 py-2 shadow-[0_10px_36px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:px-5"
          style={{
            backgroundColor: `color-mix(in srgb, ${bg} 78%, transparent)`,
            borderColor: 'rgba(255, 255, 255, 0.1)',
          }}
        >
          {/* Brand Pill */}
          <div className="flex min-w-0 shrink-0 items-center gap-2.5 pl-1 sm:gap-3">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ring-1 ring-white/15"
              style={{
                background: `linear-gradient(135deg, ${primary}, ${secondary})`,
                color: onPrimary,
              }}
            >
              {getInitials(ownerName)}
            </span>
            <span className="max-w-[110px] truncate text-xs font-bold tracking-tight sm:max-w-[180px] sm:text-sm">
              {ownerName}
            </span>
          </div>

          {/* Desktop / Tablet Scrollable Section Pills */}
          <nav
            aria-label="Điều hướng Cyber Lanyard"
            className="cl-nav-scroll hidden min-w-0 flex-1 items-center justify-center gap-1.5 overflow-x-auto px-2 pb-0.5 xl:flex"
          >
            {sections.map((sec, idx) => {
              const isNavActive = activeSectionIndex === idx;
              return (
                <a
                  key={`${sec.type}-${idx}`}
                  href={`#${sec.type}`}
                  onClick={(e) => handleDockNavClick(e, idx, sec.type)}
                  aria-current={isNavActive ? 'location' : undefined}
                  className="inline-flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-full border px-3 text-[11px] font-semibold tracking-[0.01em] transition-colors hover:bg-white/[0.06]"
                  style={
                    isNavActive
                      ? {
                          borderColor: `color-mix(in srgb, ${primary} 34%, transparent)`,
                          backgroundColor: `color-mix(in srgb, ${primary} 14%, transparent)`,
                          color: primary,
                        }
                      : {
                          borderColor: 'transparent',
                          color: mutedText,
                        }
                  }
                >
                  {getSectionNavLabel(sec)}
                </a>
              );
            })}
          </nav>

          {/* 3D Tilt Sensor Toggle + Mobile Menu Button */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTiltEnabled((prev) => !prev)}
              aria-pressed={effectiveTilt}
              title={
                prefersReducedMotion
                  ? 'Reduced motion đang bật trên thiết bị'
                  : 'Bật / Tắt hiệu ứng nghiêng 3D thẻ'
              }
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.12em] transition-colors"
              style={{
                borderColor: effectiveTilt ? primary : borderSubtle,
                backgroundColor: effectiveTilt
                  ? `color-mix(in srgb, ${primary} 16%, transparent)`
                  : 'transparent',
                color: effectiveTilt ? primary : mutedText,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: effectiveTilt ? primary : mutedText,
                }}
              />
              <span>3D {effectiveTilt ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu điều hướng'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border xl:hidden"
              style={{
                borderColor: borderSubtle,
                color: text,
              }}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Strip (< xl) */}
        {mobileMenuOpen && (
          <div
            className="mx-auto mt-2 flex max-w-4xl items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border p-2 shadow-2xl backdrop-blur-xl xl:hidden"
            style={{
              backgroundColor: dockBg,
              borderColor: borderSubtle,
            }}
          >
            {sections.map((sec, idx) => {
              const isNavActive = activeSectionIndex === idx;
              return (
                <a
                  key={`mobile-${sec.type}-${idx}`}
                  href={`#${sec.type}`}
                  onClick={(e) => handleDockNavClick(e, idx, sec.type)}
                  aria-current={isNavActive ? 'location' : undefined}
                  className="inline-flex min-h-[36px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-xs font-semibold"
                  style={
                    isNavActive
                      ? { backgroundColor: primary, color: onPrimary }
                      : {
                          backgroundColor: `color-mix(in srgb, ${surface} 70%, transparent)`,
                          color: text,
                        }
                  }
                >
                  {getSectionNavLabel(sec)}
                </a>
              );
            })}
          </div>
        )}
      </header>

      {/* Dynamic Document Sections */}
      <main className="relative z-10 w-full max-w-full">
        {sections.map((section, idx) => renderSection(section, idx))}
      </main>

      {/* Project Detail Modal */}
      {modalState && (
        <AssignmentDetailModal
          project={modalState.projects[modalState.index] ?? null}
          theme={theme}
          allProjects={modalState.projects}
          currentIndex={modalState.index}
          onNavigateProject={(_proj, nextIndex) => {
            setSelectedProjectIndex(nextIndex);
            setModalState((prev) =>
              prev ? { ...prev, index: nextIndex } : null,
            );
          }}
          navigationLoop={modalState.navigationLoop}
          onClose={() => setModalState(null)}
        />
      )}
    </div>
  );
};
