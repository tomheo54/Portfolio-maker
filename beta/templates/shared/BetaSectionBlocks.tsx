'use client';

import React from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Eye,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  AboutSection,
  ConclusionCard,
  ContactSection,
  EducationSection,
  ExperienceSection,
  HeroSection,
  PortfolioDocument,
  PortfolioSection,
  ProjectItem,
  ProjectsSection,
  SkillsSection,
  ThemeConfig,
} from '@beta/core/types';
import { BlurFadeReveal, StaggerGroup, useBetaMotion } from '@beta/effects';
import { DEFAULT_CONCLUSION_CONFIG } from '@/templates/blocks/conclusion-defaults';
import { BetaBulletList } from './BetaBulletList';
import {
  BetaMediaRenderer,
  BetaProjectFilesBar,
  analyzeProjectMedia,
} from './BetaMediaRenderer';
import { BetaPromptComparisonCard } from './BetaPromptComparisonCard';
import { safeCssColor, safeFontFamily, safeHref, safeImgSrc } from './sanitize';

export interface BetaSectionCommonProps {
  theme: ThemeConfig;
  sectionIndex: number;
  miniatureMode?: boolean;
  activeSectionType?: string | null;
  onSelectSection?: (type: PortfolioSection['type'], index?: number) => void;
}

export function BetaSectionWrapper({
  type,
  sectionIndex,
  miniatureMode = false,
  activeSectionType,
  onSelectSection,
  className = '',
  children,
}: {
  type: PortfolioSection['type'];
  sectionIndex: number;
  miniatureMode?: boolean;
  activeSectionType?: string | null;
  onSelectSection?: (type: PortfolioSection['type'], index?: number) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const { config } = useBetaMotion();
  const isActive = !miniatureMode && activeSectionType === type;
  const delayMs = miniatureMode ? 0 : Math.min(sectionIndex, 8) * config.staggerMs;

  return (
    <div
      id={`beta-sec-${type}`}
      data-testid={!miniatureMode ? `beta-canvas-section-${type}` : undefined}
      data-section-type={type}
      data-active-section={isActive ? 'true' : undefined}
      onClick={() => {
        if (!miniatureMode) {
          onSelectSection?.(type, sectionIndex);
        }
      }}
      className={`min-w-0 scroll-mt-24 transition-shadow ${
        isActive ? 'ring-2 ring-amber-500/60 ring-offset-2 rounded-2xl' : ''
      } ${className}`}
    >
      <BlurFadeReveal
        as="section"
        id={type}
        delayMs={delayMs}
        revealStyle={miniatureMode ? 'none' : undefined}
        className="min-w-0"
      >
        {children}
      </BlurFadeReveal>
    </div>
  );
}

export function getMonogram(name?: string): string {
  const clean = (name || 'SV').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

export function BetaAvatarDisplay({
  url,
  alt,
  frameStyle = 'arch-window',
  aspectRatio = '3/4',
  theme,
  className = '',
}: {
  url?: string | null;
  alt: string;
  frameStyle?: string;
  aspectRatio?: string;
  theme: ThemeConfig;
  className?: string;
}) {
  const cleanUrl = safeImgSrc(url);
  const ratioStyle =
    aspectRatio && aspectRatio !== 'none' ? { aspectRatio } : { aspectRatio: '3/4' };

  const frameClass =
    frameStyle === 'arch-window'
      ? 'rounded-t-[999px] rounded-b-2xl border-2'
      : frameStyle === 'circle' || frameStyle === 'circle-ring'
        ? 'rounded-full border-2 aspect-square'
        : frameStyle === 'polaroid'
          ? 'rounded-sm border p-2 pb-6 shadow-md'
          : 'rounded-2xl border';

  return (
    <div
      className={`relative mx-auto w-full max-w-[300px] overflow-hidden ${frameClass} ${className}`}
      style={{
        ...(frameStyle === 'circle' || frameStyle === 'circle-ring' ? {} : ratioStyle),
        borderColor: `${theme.primaryColor}45`,
        backgroundColor: theme.surfaceColor,
      }}
    >
      {cleanUrl ? (
        <img
          src={cleanUrl}
          alt={alt}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <div
          data-beta-monogram="true"
          className="flex h-full min-h-[200px] w-full flex-col items-center justify-center p-6 text-center text-white"
          style={{
            background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor})`,
          }}
        >
          <span className="text-3xl font-bold tracking-wider">{getMonogram(alt)}</span>
          <span className="mt-2 truncate max-w-full text-xs opacity-90">{alt}</span>
        </div>
      )}
    </div>
  );
}

export function BetaHeroBlock({
  section,
  theme,
  sectionIndex,
  miniatureMode,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & { section: HeroSection }) {
  const hasHeadline = Boolean(section.headline?.trim());
  const showAvatar = section.showAvatar !== false;
  const mediaPos =
    section.mediaPosition ?? (section.layoutInverted ? 'left' : 'right');

  return (
    <BetaSectionWrapper
      type="hero"
      sectionIndex={sectionIndex}
      miniatureMode={miniatureMode}
      activeSectionType={activeSectionType}
      onSelectSection={onSelectSection}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div
          className={`grid grid-cols-1 items-center gap-8 ${
            showAvatar && (mediaPos === 'left' || mediaPos === 'right')
              ? 'lg:grid-cols-12'
              : ''
          }`}
        >
          <div
            className={`min-w-0 space-y-4 ${
              showAvatar && (mediaPos === 'left' || mediaPos === 'right')
                ? `lg:col-span-7 ${mediaPos === 'left' ? 'lg:order-2' : 'lg:order-1'}`
                : showAvatar && mediaPos === 'top'
                  ? 'order-2'
                  : 'order-1'
            }`}
          >
            {hasHeadline && (
              <div
                data-hero-eyebrow=""
                className="chapter-eyebrow inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider"
                style={{
                  borderColor: `${theme.primaryColor}40`,
                  color: theme.primaryColor,
                  backgroundColor: `${theme.primaryColor}0E`,
                }}
              >
                <span className="truncate">{section.headline.trim()}</span>
              </div>
            )}

            <h1
              className="break-words text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
              style={{ fontFamily: 'var(--font-heading)', color: theme.textColor }}
            >
              {section.fullName}
            </h1>

            {section.roleTitle && (
              <p
                className="break-words text-base font-semibold sm:text-lg"
                style={{ color: theme.primaryColor }}
              >
                {section.roleTitle}
              </p>
            )}

            {section.shortBio && (
              <p className="whitespace-pre-line break-words text-sm leading-relaxed opacity-90 sm:text-base">
                {section.shortBio}
              </p>
            )}

            {section.quickTags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {section.quickTags.map((tag, idx) => (
                  <span
                    key={`${tag}-${idx}`}
                    className="rounded-full border px-3 py-1 text-xs font-medium"
                    style={{
                      borderColor: `${theme.primaryColor}30`,
                      backgroundColor: theme.surfaceColor,
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {section.ctaButtons.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-2">
                {section.ctaButtons.map((btn, idx) => {
                  const href = safeHref(btn.href);
                  const isPrimary = btn.style === 'primary';
                  return (
                    <a
                      key={`${btn.label}-${idx}`}
                      href={href}
                      onClick={(e) => {
                        if (miniatureMode) e.preventDefault();
                        e.stopPropagation();
                      }}
                      className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-bold transition hover:opacity-90 sm:text-sm"
                      style={
                        isPrimary
                          ? {
                              backgroundColor: theme.primaryColor,
                              borderColor: theme.primaryColor,
                              color: '#FFFFFF',
                            }
                          : {
                              backgroundColor: theme.surfaceColor,
                              borderColor: `${theme.primaryColor}45`,
                              color: theme.textColor,
                            }
                      }
                    >
                      {btn.label}
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {showAvatar && (
            <div
              className={`min-w-0 ${
                mediaPos === 'left' || mediaPos === 'right'
                  ? `lg:col-span-5 ${mediaPos === 'left' ? 'lg:order-1' : 'lg:order-2'}`
                  : mediaPos === 'top'
                    ? 'order-1'
                    : 'order-2'
              }`}
            >
              <BetaAvatarDisplay
                url={section.avatar?.url}
                alt={section.fullName}
                frameStyle={section.avatar?.frameStyle}
                aspectRatio={section.avatar?.aspectRatio}
                theme={theme}
              />
            </div>
          )}
        </div>
      </div>
    </BetaSectionWrapper>
  );
}

export function BetaAboutBlock({
  section,
  theme,
  doc,
  sectionIndex,
  miniatureMode,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & { section: AboutSection; doc: PortfolioDocument }) {
  const showAvatar = section.showAvatar !== false;
  const heroSec = doc.sections.find((s): s is HeroSection => s.type === 'hero');
  const rawAvatarUrl = doc.profileOwner?.avatarUrl || heroSec?.avatar?.url;
  const cleanAvatarUrl = safeImgSrc(rawAvatarUrl);
  const mediaPos =
    section.mediaPosition ?? (section.layoutInverted ? 'left' : 'right');
  const hasVisibleAvatar = showAvatar && Boolean(cleanAvatarUrl);
  const isHorizontalSplit =
    hasVisibleAvatar && (mediaPos === 'left' || mediaPos === 'right');

  const hidden = new Set(section.contactInfo.hiddenFields ?? []);
  const learningGoals = section.learningGoals || doc.profileOwner?.learningGoals;
  const portfolioObjective =
    section.portfolioObjective || doc.profileOwner?.portfolioObjective;

  return (
    <BetaSectionWrapper
      type="about"
      sectionIndex={sectionIndex}
      miniatureMode={miniatureMode}
      activeSectionType={activeSectionType}
      onSelectSection={onSelectSection}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <div
            className="text-xs font-bold uppercase tracking-[0.2em]"
            style={{ color: theme.primaryColor }}
          >
            01 // Giới thiệu & Mục tiêu học tập
          </div>
          <h2
            className="mt-1 break-words text-2xl font-bold sm:text-3xl"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            {section.title}
          </h2>
        </div>

        <div
          className={`grid grid-cols-1 items-start gap-8 ${
            isHorizontalSplit ? 'lg:grid-cols-12' : ''
          }`}
        >
          {hasVisibleAvatar && cleanAvatarUrl && (
            <div
              className={`min-w-0 ${
                isHorizontalSplit
                  ? `lg:col-span-4 ${mediaPos === 'left' ? 'lg:order-1' : 'lg:order-2'}`
                  : `mx-auto w-full max-w-sm ${mediaPos === 'top' ? 'order-1' : 'order-2'}`
              }`}
            >
              <div
                className="overflow-hidden rounded-2xl border shadow-sm"
                style={{
                  borderColor: `${theme.primaryColor}35`,
                  backgroundColor: theme.surfaceColor,
                }}
              >
                <img
                  src={cleanAvatarUrl}
                  alt={doc.profileOwner?.fullName || heroSec?.fullName || section.title}
                  className="aspect-[4/5] w-full object-cover object-top"
                />
              </div>
            </div>
          )}

          <div
            className={`min-w-0 w-full space-y-5 ${
              isHorizontalSplit
                ? `lg:col-span-8 ${mediaPos === 'left' ? 'lg:order-2' : 'lg:order-1'}`
                : hasVisibleAvatar && mediaPos === 'top'
                  ? 'order-2'
                  : 'order-1'
            }`}
          >
            <p className="w-full whitespace-pre-line break-words text-sm leading-relaxed opacity-90 sm:text-base">
              {section.biography}
            </p>

            {section.highlights.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {section.highlights.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    data-beta-card=""
                    className="rounded-xl border p-3.5"
                    style={{
                      borderColor: `${theme.primaryColor}28`,
                      backgroundColor: theme.surfaceColor,
                    }}
                  >
                    <div
                      className="text-lg font-extrabold"
                      style={{ color: theme.primaryColor }}
                    >
                      {item.value}
                    </div>
                    <div className="mt-0.5 text-xs opacity-75">{item.label}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div
                data-beta-card=""
                className="min-w-0 rounded-xl border p-4 space-y-2"
                style={{
                  borderColor: `${theme.primaryColor}25`,
                  backgroundColor: theme.surfaceColor,
                }}
              >
                <div
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: theme.primaryColor }}
                >
                  {section.cardTitles?.contact || 'Thông tin liên hệ'}
                </div>
                <div className="space-y-1.5 text-xs opacity-90">
                  {!hidden.has('email') && section.contactInfo.email && (
                    <div className="flex items-center gap-2 break-all">
                      <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{section.contactInfo.email}</span>
                    </div>
                  )}
                  {!hidden.has('phone') && section.contactInfo.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{section.contactInfo.phone}</span>
                    </div>
                  )}
                  {!hidden.has('location') && section.contactInfo.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{section.contactInfo.location}</span>
                    </div>
                  )}
                  {section.contactInfo.customItems?.map((ci) => (
                    <div key={ci.id} className="flex items-center gap-2 break-all">
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {ci.href ? (
                        <a
                          href={safeHref(ci.href)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="underline"
                        >
                          {ci.label}: {ci.value}
                        </a>
                      ) : (
                        <span>
                          {ci.label}: {ci.value}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {(section.educationSchool ||
                section.educationDegree ||
                learningGoals ||
                portfolioObjective) && (
                <div
                  data-beta-card=""
                  className="min-w-0 rounded-xl border p-4 space-y-2"
                  style={{
                    borderColor: `${theme.primaryColor}25`,
                    backgroundColor: theme.surfaceColor,
                  }}
                >
                  {section.educationSchool && (
                    <div>
                      <div
                        className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                        style={{ color: theme.primaryColor }}
                      >
                        <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{section.cardTitles?.education || 'Đào tạo'}</span>
                      </div>
                      <div className="mt-1 text-xs font-semibold">
                        {section.educationSchool}
                      </div>
                      {section.educationDegree && (
                        <div className="text-xs opacity-80">{section.educationDegree}</div>
                      )}
                      {section.educationPeriod && (
                        <div className="text-[11px] opacity-65">{section.educationPeriod}</div>
                      )}
                    </div>
                  )}

                  {(learningGoals || portfolioObjective) && (
                    <div className="pt-1">
                      <div
                        className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                        style={{ color: theme.secondaryColor }}
                      >
                        <Target className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {section.cardTitles?.learningGoals || 'Mục tiêu học tập'}
                        </span>
                      </div>
                      {learningGoals && (
                        <div className="mt-1 whitespace-pre-line break-words text-xs leading-relaxed opacity-90">
                          {learningGoals}
                        </div>
                      )}
                      {portfolioObjective && (
                        <div className="mt-1 whitespace-pre-line break-words text-xs leading-relaxed opacity-85">
                          {portfolioObjective}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </BetaSectionWrapper>
  );
}

function resolveDimension(raw?: string): string | undefined {
  if (!raw || raw === 'auto') return undefined;
  if (raw === 'full' || raw === '100%') return '100%';
  if (raw === '3/4' || raw === '75%') return '75%';
  if (raw === '2/3' || raw === '66%') return '66.666%';
  if (raw === '1/2' || raw === '50%') return '50%';
  if (raw === '1/3' || raw === '33%') return '33.333%';
  if (/^\d+(\.\d+)?(px|rem|em|%)$/i.test(raw.trim())) return raw.trim();
  return undefined;
}

export function BetaSkillsBlock({
  section,
  theme,
  sectionIndex,
  miniatureMode,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & { section: SkillsSection }) {
  const cols = section.cardColumns ?? 3;
  const align = section.cardAlign ?? 'left';

  const gridClass =
    cols === 1 || section.cardWidth === 'full' || section.cardWidth === '100%'
      ? 'grid-cols-1'
      : cols === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : cols === 4
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  const justifySelf =
    align === 'center'
      ? 'center'
      : align === 'right'
        ? 'end'
        : section.cardWidth && section.cardWidth !== 'auto'
          ? 'start'
          : undefined;

  const cardMargin =
    align === 'center'
      ? '0 auto'
      : align === 'right'
        ? '0 0 0 auto'
        : undefined;

  return (
    <BetaSectionWrapper
      type="skills"
      sectionIndex={sectionIndex}
      miniatureMode={miniatureMode}
      activeSectionType={activeSectionType}
      onSelectSection={onSelectSection}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <div
            className="text-xs font-bold uppercase tracking-[0.2em]"
            style={{ color: theme.primaryColor }}
          >
            02 // Công cụ & Năng lực
          </div>
          <h2
            className="mt-1 break-words text-2xl font-bold sm:text-3xl"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            {section.title}
          </h2>
        </div>

        <div
          data-skills-columns={String(cols)}
          data-skills-align={align}
          className={`grid gap-5 ${gridClass}`}
        >
          {section.categories.map((cat, idx) => {
            const resolvedW = resolveDimension(cat.width || section.cardWidth);
            const resolvedH = resolveDimension(cat.height || section.cardHeight);
            return (
              <div
                key={`${cat.name}-${idx}`}
                data-beta-card=""
                className="min-w-0 max-w-full rounded-2xl border p-5"
                style={{
                  borderColor: `${theme.primaryColor}28`,
                  backgroundColor: theme.surfaceColor,
                  width: resolvedW,
                  minHeight: resolvedH,
                  justifySelf,
                  margin: cardMargin,
                }}
              >
                <div
                  className="mb-3 flex items-center gap-2 text-sm font-bold"
                  style={{ color: theme.primaryColor }}
                >
                  <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{cat.name}</span>
                </div>

                <div className="space-y-2.5">
                  {cat.skills.map((skill, sIdx) => {
                    const iconSrc = safeImgSrc(skill.iconUrl);
                    return (
                      <div key={`${skill.name}-${sIdx}`} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs font-medium">
                          <span className="flex min-w-0 items-center gap-2">
                            {iconSrc && (
                              <img
                                src={iconSrc}
                                alt=""
                                className="h-4 w-4 shrink-0 rounded object-contain"
                              />
                            )}
                            <span className="truncate">{skill.name}</span>
                          </span>
                          {typeof skill.level === 'number' && (
                            <span className="shrink-0 opacity-70">{skill.level}%</span>
                          )}
                        </div>
                        {typeof skill.level === 'number' && (
                          <div
                            className="h-1.5 w-full overflow-hidden rounded-full"
                            style={{ backgroundColor: `${theme.primaryColor}1A` }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.max(0, Math.min(100, skill.level))}%`,
                                backgroundColor: theme.primaryColor,
                              }}
                            />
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
    </BetaSectionWrapper>
  );
}

export function BetaEducationBlock({
  section,
  theme,
  sectionIndex,
  miniatureMode,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & { section: EducationSection }) {
  return (
    <BetaSectionWrapper
      type="education"
      sectionIndex={sectionIndex}
      miniatureMode={miniatureMode}
      activeSectionType={activeSectionType}
      onSelectSection={onSelectSection}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <div
            className="text-xs font-bold uppercase tracking-[0.2em]"
            style={{ color: theme.primaryColor }}
          >
            03 // Học vấn & Chứng nhận
          </div>
          <h2
            className="mt-1 break-words text-2xl font-bold sm:text-3xl"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            {section.title}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {section.items.map((item, idx) => (
            <div
              key={`${item.school}-${idx}`}
              data-beta-card=""
              className="min-w-0 rounded-2xl border p-5"
              style={{
                borderColor: `${theme.primaryColor}28`,
                backgroundColor: theme.surfaceColor,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold">{item.school}</div>
                  <div className="text-xs font-medium opacity-85" style={{ color: theme.primaryColor }}>
                    {item.degree}
                  </div>
                </div>
                <span className="shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium opacity-80">
                  {item.period}
                </span>
              </div>
              {item.gpaOrHonors && (
                <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold" style={{ color: theme.secondaryColor }}>
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.gpaOrHonors}</span>
                </div>
              )}
              {item.details && (
                <p className="mt-2 whitespace-pre-line break-words text-xs leading-relaxed opacity-85">
                  {item.details}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </BetaSectionWrapper>
  );
}

export function BetaExperienceBlock({
  section,
  theme,
  sectionIndex,
  miniatureMode,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & { section: ExperienceSection }) {
  return (
    <BetaSectionWrapper
      type="experience"
      sectionIndex={sectionIndex}
      miniatureMode={miniatureMode}
      activeSectionType={activeSectionType}
      onSelectSection={onSelectSection}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <div
            className="text-xs font-bold uppercase tracking-[0.2em]"
            style={{ color: theme.primaryColor }}
          >
            Kinh nghiệm & Hoạt động
          </div>
          <h2
            className="mt-1 break-words text-2xl font-bold sm:text-3xl"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            {section.title}
          </h2>
        </div>

        <div className="space-y-4">
          {section.items.map((item) => (
            <div
              key={item.id}
              data-beta-card=""
              className="min-w-0 rounded-2xl border p-5"
              style={{
                borderColor: `${theme.primaryColor}28`,
                backgroundColor: theme.surfaceColor,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Briefcase className="h-4 w-4 shrink-0" style={{ color: theme.primaryColor }} aria-hidden="true" />
                  <span>{item.role}</span>
                  <span className="opacity-65">• {item.organization}</span>
                </div>
                <span className="text-xs opacity-75">{item.period}</span>
              </div>
              <p className="mt-2 whitespace-pre-line break-words text-xs leading-relaxed opacity-90">
                {item.description}
              </p>
              {item.achievements.length > 0 && (
                <div className="mt-2">
                  <BetaBulletList
                    items={item.achievements}
                    shape="check"
                    accentColor={theme.primaryColor}
                    textColor={theme.textColor}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </BetaSectionWrapper>
  );
}

export function BetaProjectCard({
  project,
  index,
  theme,
  miniatureMode = false,
  selectedProjectId,
  onSelectProject,
  onOpenDetail,
  variant = 'default',
  extraHeaderSlot,
  extraFooterSlot,
}: {
  project: ProjectItem;
  index: number;
  theme: ThemeConfig;
  miniatureMode?: boolean;
  selectedProjectId?: string | null;
  onSelectProject?: (projectId: string) => void;
  onOpenDetail?: (project: ProjectItem) => void;
  variant?: 'default' | 'dossier' | 'scrapbook' | 'swiss' | 'bento' | 'editorial' | 'cv';
  extraHeaderSlot?: React.ReactNode;
  extraFooterSlot?: React.ReactNode;
}) {
  const { hasMedia } = analyzeProjectMedia(project);
  const mediaPos =
    project.mediaPosition ?? (project.layoutInverted ? 'left' : 'right');
  const isSelected = !miniatureMode && selectedProjectId === project.id;

  const isHorizontal = hasMedia && (mediaPos === 'left' || mediaPos === 'right');
  const mediaColClass = isHorizontal
    ? `lg:col-span-5 ${mediaPos === 'left' ? 'lg:order-1' : 'lg:order-2'}`
    : mediaPos === 'top'
      ? 'order-1 lg:col-span-12'
      : 'order-2 lg:col-span-12';
  const textColClass = !hasMedia
    ? 'lg:col-span-12 w-full'
    : isHorizontal
      ? `lg:col-span-7 ${mediaPos === 'left' ? 'lg:order-2' : 'lg:order-1'}`
      : mediaPos === 'top'
        ? 'order-2 lg:col-span-12 w-full'
        : 'order-1 lg:col-span-12 w-full';

  const cardSurfaceClass =
    variant === 'swiss'
      ? 'rounded-none border-2'
      : variant === 'scrapbook'
        ? 'rounded-xl border shadow-md'
        : 'rounded-2xl border shadow-sm';

  return (
    <div
      data-testid={!miniatureMode ? `beta-canvas-project-${project.id}` : undefined}
      data-project-id={project.id}
      onClick={(e) => {
        if (miniatureMode) return;
        e.stopPropagation();
        onSelectProject?.(project.id);
      }}
      className="min-w-0 w-full"
    >
      <article
        id={`project-item-${index}`}
        data-testid={!miniatureMode ? `beta-rendered-project-${project.id}` : undefined}
        data-project-card="true"
        data-beta-card=""
        data-has-media={hasMedia ? 'true' : 'false'}
        data-project-media-position={mediaPos}
        className={`min-w-0 w-full p-5 sm:p-6 transition ${cardSurfaceClass} ${
          !hasMedia ? 'no-media lg:col-span-12 w-full' : ''
        } ${isSelected ? 'ring-2 ring-amber-500 ring-offset-2' : ''}`}
        style={{
          borderColor:
            variant === 'swiss' ? `${theme.secondaryColor}35` : `${theme.primaryColor}2E`,
          backgroundColor: theme.surfaceColor,
        }}
      >
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.primaryColor }}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              {project.chapterTitle && <span>• {project.chapterTitle}</span>}
              {project.exerciseNumber && <span>• {project.exerciseNumber}</span>}
              {project.category && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10px]"
                  style={{ backgroundColor: `${theme.primaryColor}14` }}
                >
                  {project.category}
                </span>
              )}
            </div>
            <h3
              className="break-words text-lg font-bold sm:text-xl"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              {project.title}
            </h3>
          </div>
          {extraHeaderSlot}
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {hasMedia && (
            <div className={`min-w-0 w-full ${mediaColClass}`}>
              <BetaMediaRenderer
                project={project}
                theme={theme}
                miniatureMode={miniatureMode}
              />
            </div>
          )}

          <div className={`min-w-0 space-y-4 ${textColClass}`}>
            {project.assignmentBrief && (
              <div className="w-full space-y-1">
                <div
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: theme.primaryColor }}
                >
                  Đề bài / Mục tiêu
                </div>
                <p className="w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed opacity-90">
                  {project.assignmentBrief}
                </p>
              </div>
            )}

            <div className="w-full space-y-1">
              <div
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: theme.secondaryColor }}
              >
                Giải pháp & Thực hiện
              </div>
              <p className="w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed">
                {project.summary}
              </p>
            </div>

            {project.keyTakeaways.some((t) => t.trim()) && (
              <div className="w-full space-y-1.5">
                <div
                  className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: theme.primaryColor }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Kết quả & Điểm nhấn</span>
                </div>
                <BetaBulletList
                  items={project.keyTakeaways}
                  shape={project.takeawayBulletShape ?? 'none'}
                  accentColor={theme.primaryColor}
                  textColor={theme.textColor}
                />
              </div>
            )}

            {project.metrics.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {project.metrics.map((m, mIdx) => (
                  <div
                    key={`${m.label}-${mIdx}`}
                    className="rounded-lg border px-3 py-1.5 text-xs"
                    style={{
                      borderColor: `${theme.primaryColor}30`,
                      backgroundColor: `${theme.primaryColor}0C`,
                    }}
                  >
                    <span className="font-bold" style={{ color: theme.primaryColor }}>
                      {m.value}
                    </span>{' '}
                    <span className="opacity-80">{m.label}</span>
                  </div>
                ))}
              </div>
            )}

            {project.showPromptComparison && project.promptComparison && (
              <BetaPromptComparisonCard
                comparison={project.promptComparison}
                theme={theme}
                variant={variant === 'swiss' ? 'swiss' : 'default'}
              />
            )}

            <BetaProjectFilesBar project={project} theme={theme} />

            {extraFooterSlot}

            {!miniatureMode && onOpenDetail && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenDetail(project);
                  }}
                  className="no-print inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition hover:opacity-85"
                  style={{
                    borderColor: `${theme.primaryColor}45`,
                    color: theme.primaryColor,
                    backgroundColor: `${theme.primaryColor}0B`,
                  }}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Xem chi tiết bài làm</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}

export function BetaProjectsBlock({
  section,
  theme,
  sectionIndex,
  miniatureMode = false,
  activeSectionType,
  selectedProjectId,
  onSelectSection,
  onSelectProject,
  onOpenDetail,
}: BetaSectionCommonProps & {
  section: ProjectsSection;
  selectedProjectId?: string | null;
  onSelectProject?: (projectId: string) => void;
  onOpenDetail?: (project: ProjectItem) => void;
}) {
  const { config } = useBetaMotion();
  const staggerMs = miniatureMode ? 0 : config.staggerMs;

  return (
    <BetaSectionWrapper
      type="projects"
      sectionIndex={sectionIndex}
      miniatureMode={miniatureMode}
      activeSectionType={activeSectionType}
      onSelectSection={onSelectSection}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <div
            className="text-xs font-bold uppercase tracking-[0.2em]"
            style={{ color: theme.primaryColor }}
          >
            04 // Danh mục Bài tập Cá nhân
          </div>
          <h2
            className="mt-1 break-words text-2xl font-bold sm:text-3xl"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            {section.title}
          </h2>
          {section.subtitle && (
            <p className="mt-1 text-sm opacity-80">{section.subtitle}</p>
          )}
        </div>

        <StaggerGroup staggerMs={staggerMs} className="space-y-6">
          {section.projects.map((project, idx) => (
            <BlurFadeReveal
              key={project.id}
              revealStyle={miniatureMode ? 'none' : undefined}
              className="min-w-0"
            >
              <BetaProjectCard
                project={project}
                index={idx}
                theme={theme}
                miniatureMode={miniatureMode}
                selectedProjectId={selectedProjectId}
                onSelectProject={onSelectProject}
                onOpenDetail={onOpenDetail}
              />
            </BlurFadeReveal>
          ))}
        </StaggerGroup>
      </div>
    </BetaSectionWrapper>
  );
}

function getConclusionGridClass(layout: NonNullable<ContactSection['conclusion']>['layout']): string {
  switch (layout) {
    case 'two-cards':
      return 'grid grid-cols-1 gap-5 md:grid-cols-2';
    case 'stacked':
      return 'grid grid-cols-1 gap-4';
    case 'editorial':
      return 'grid grid-cols-1 gap-6 lg:grid-cols-12';
    case 'masonry':
      return 'columns-1 gap-5 md:columns-2 lg:columns-3 space-y-5';
    case 'compact':
      return 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3';
    case 'timeline':
      return 'relative space-y-4 border-l-2 pl-5';
    case 'spotlight':
      return 'grid grid-cols-1 gap-5 lg:grid-cols-12';
    case 'three-cards':
    default:
      return 'grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3';
  }
}

export function BetaConclusionAndFooter({
  section,
  doc,
  theme,
  sectionIndex,
  miniatureMode = false,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & {
  section: ContactSection;
  doc: PortfolioDocument;
}) {
  const config = section.conclusion ?? DEFAULT_CONCLUSION_CONFIG;
  const bgColor = safeCssColor(config.backgroundColor);
  const headingColor = safeCssColor(config.headingColor, theme.textColor) ?? theme.textColor;
  const textColor = safeCssColor(config.textColor, theme.textColor) ?? theme.textColor;
  const accentColor = safeCssColor(config.accentColor, theme.primaryColor) ?? theme.primaryColor;
  const cardBg = safeCssColor(config.cardBackgroundColor, theme.surfaceColor) ?? theme.surfaceColor;
  const cardBorder = safeCssColor(config.cardBorderColor, `${theme.primaryColor}2E`) ?? `${theme.primaryColor}2E`;
  const fontFamily = safeFontFamily(config.fontFamily);

  const courseInfo = section.courseInfo;
  const studentName =
    courseInfo?.studentName || doc.profileOwner?.fullName || 'Sinh viên';
  const studentId = courseInfo?.studentId || '';
  const studentClass = courseInfo?.studentClass || '';
  const instructorName =
    courseInfo?.instructorName || doc.profileOwner?.instructorName || '';
  const courseCode = courseInfo?.courseCode ?? 'INF2501';
  const courseName =
    courseInfo?.courseName ??
    'Nhập môn Công nghệ số và ứng dụng trí tuệ nhân tạo';
  const institution = courseInfo?.institution ?? '';
  const studentNamePosition = courseInfo?.studentNamePosition ?? 'left';

  const renderCard = (card: ConclusionCard, idx: number) => {
    const isSpotlightFeatured = config.layout === 'spotlight' && idx === 0;
    const isEditorialSpan = config.layout === 'editorial';
    const colSpanClass = isSpotlightFeatured
      ? 'lg:col-span-12'
      : config.layout === 'spotlight'
        ? 'lg:col-span-6'
        : isEditorialSpan
          ? idx === 0
            ? 'lg:col-span-7'
            : 'lg:col-span-5'
          : '';

    const resolvedCardBg = isSpotlightFeatured
      ? accentColor
      : safeCssColor(card.backgroundColor, cardBg) ?? cardBg;
    const resolvedText = isSpotlightFeatured
      ? '#FFFFFF'
      : safeCssColor(card.textColor, textColor) ?? textColor;
    const resolvedTitle = isSpotlightFeatured
      ? '#FFFFFF'
      : safeCssColor(card.titleColor, headingColor) ?? headingColor;

    return (
      <article
        key={card.id}
        data-conclusion-card-id={card.id}
        data-beta-card=""
        className={`min-w-0 break-inside-avoid rounded-2xl border p-5 ${colSpanClass}`}
        style={{
          backgroundColor: resolvedCardBg,
          borderColor: cardBorder,
          color: resolvedText,
          fontFamily: safeFontFamily(card.bodyFontFamily),
        }}
      >
        <div
          className="text-xs font-extrabold uppercase tracking-wider"
          style={{ color: isSpotlightFeatured ? '#FFFFFFCC' : accentColor }}
        >
          {card.number}
        </div>
        <h3
          className="mt-1 break-words text-base font-bold sm:text-lg"
          style={{
            color: resolvedTitle,
            fontFamily: safeFontFamily(card.titleFontFamily) || 'var(--font-heading)',
            textAlign: card.titleAlign,
          }}
        >
          {card.title}
        </h3>
        {card.body && (
          <p
            className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed opacity-90"
            style={{ textAlign: card.bodyAlign }}
          >
            {card.body}
          </p>
        )}
        <div className="mt-3">
          <BetaBulletList
            items={card.bullets ?? []}
            shape={card.bulletShape ?? 'none'}
            accentColor={isSpotlightFeatured ? '#FFFFFF' : accentColor}
            textColor={resolvedText}
            align={card.bodyAlign}
          />
        </div>
      </article>
    );
  };

  return (
    <BetaSectionWrapper
      type="contact"
      sectionIndex={sectionIndex}
      miniatureMode={miniatureMode}
      activeSectionType={activeSectionType}
      onSelectSection={onSelectSection}
    >
      <div
        id="conclusion"
        data-conclusion-layout={config.layout}
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8"
        style={{
          backgroundColor: bgColor,
          color: textColor,
          fontFamily,
        }}
      >
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <div
              className="text-xs font-bold uppercase tracking-[0.2em]"
              style={{ color: accentColor }}
            >
              {config.eyebrow}
            </div>
            <h2
              className="mt-1 break-words text-2xl font-bold sm:text-3xl"
              style={{ color: headingColor, fontFamily: 'var(--font-heading)' }}
            >
              {config.title}
            </h2>
          </div>
          <Sparkles className="h-6 w-6 shrink-0" style={{ color: accentColor }} aria-hidden="true" />
        </div>

        <div
          className={getConclusionGridClass(config.layout)}
          style={
            config.layout === 'timeline'
              ? { borderColor: `${accentColor}50` }
              : undefined
          }
        >
          {config.cards.map((card, idx) => renderCard(card, idx))}
        </div>

        {(config.projectLinks.length > 0 || config.aiTools.length > 0) && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {config.projectLinks.length > 0 && (
              <div
                className="min-w-0 rounded-2xl border p-5 space-y-3"
                style={{ backgroundColor: cardBg, borderColor: cardBorder }}
              >
                <div
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
                  style={{ color: accentColor }}
                >
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{config.projectLinksTitle}</span>
                </div>
                <div className="space-y-2">
                  {config.projectLinks.map((item) => (
                    <div key={item.id} className="text-xs leading-relaxed">
                      <span className="font-semibold">{item.title}: </span>
                      {item.href ? (
                        <a
                          href={safeHref(item.href)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="underline break-all"
                          style={{ color: accentColor }}
                        >
                          {item.text || item.href}
                        </a>
                      ) : (
                        <span className="opacity-85">{item.text}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {config.aiTools.length > 0 && (
              <div
                className="min-w-0 rounded-2xl border p-5 space-y-3"
                style={{ backgroundColor: cardBg, borderColor: cardBorder }}
              >
                <div
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
                  style={{ color: accentColor }}
                >
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{config.aiToolsTitle}</span>
                </div>
                <div className="space-y-2">
                  {config.aiTools.map((tool) => (
                    <div key={tool.id} className="text-xs leading-relaxed">
                      <span className="font-semibold">{tool.title}: </span>
                      <span className="opacity-85">{tool.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {config.closingNote && (
          <div
            className="rounded-xl border px-4 py-3 text-xs italic opacity-85"
            style={{ borderColor: cardBorder, backgroundColor: `${accentColor}0A` }}
          >
            {config.closingNote}
          </div>
        )}

        <div
          className="rounded-2xl border p-6 text-center"
          style={{
            borderColor: `${theme.primaryColor}35`,
            backgroundColor: theme.surfaceColor,
          }}
        >
          <div
            className="text-2xl font-extrabold sm:text-3xl"
            style={{ fontFamily: 'var(--font-heading)', color: theme.primaryColor }}
          >
            {section.thankYouTitle || 'Thank You !'}
          </div>
          {section.thankYouSubtitle && (
            <div className="mt-1 text-sm font-medium opacity-85">
              {section.thankYouSubtitle}
            </div>
          )}
          <div className="mt-1 text-xs uppercase tracking-[0.2em] opacity-70">
            {section.thankYouMessage}
          </div>
        </div>
      </div>

      <footer
        data-testid="rubric-course-footer"
        className="mt-4 border-t border-stone-200 bg-stone-900 px-6 py-4 text-xs text-stone-300"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div
            className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1"
            style={{
              justifyContent:
                studentNamePosition === 'center'
                  ? 'center'
                  : studentNamePosition === 'right'
                    ? 'flex-end'
                    : 'flex-start',
            }}
          >
            <span className="text-sm font-bold text-white">{studentName}</span>
            {studentId && (
              <span className="rounded bg-stone-800 px-2 py-0.5 font-mono text-stone-300">
                MSSV: {studentId}
              </span>
            )}
            {instructorName && (
              <span className="rounded bg-stone-800/80 px-2 py-0.5 text-stone-300">
                GVHD: {instructorName}
              </span>
            )}
            {studentClass && <span className="text-stone-400">Lớp: {studentClass}</span>}
          </div>

          <div className="text-right text-[11px] text-stone-400 sm:text-xs">
            {(courseCode || courseName) && (
              <div className="font-semibold text-stone-200">
                {[courseCode, courseName].filter(Boolean).join(' - ')}
              </div>
            )}
            {institution && <div className="opacity-80">{institution}</div>}
          </div>
        </div>
      </footer>
    </BetaSectionWrapper>
  );
}
