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
import { SectionMotif } from '@/components/visual-primitives/BackgroundIllustrationLayer';
import { DEFAULT_CONCLUSION_CONFIG } from '@/templates/blocks/conclusion-defaults';
import { BetaBulletList } from './BetaBulletList';
import {
  BetaMediaRenderer,
  BetaProjectFilesBar,
  analyzeProjectMedia,
} from './BetaMediaRenderer';
import { BetaPromptComparisonCard } from './BetaPromptComparisonCard';
import { safeCssColor, safeFontFamily, safeHref, safeImgSrc } from './sanitize';
import { BetaInlineEditableText } from './BetaInlineEditableText';
import { useBetaInlineEdit } from './BetaInlineEditContext';

export interface BetaSectionCommonProps {
  theme: ThemeConfig;
  sectionIndex: number;
  miniatureMode?: boolean;
  activeSectionType?: string | null;
  onSelectSection?: (type: PortfolioSection['type'], index?: number) => void;
}

type BetaHeroEditableTextProps = {
  section: HeroSection;
  sectionIndex: number;
  value: string;
  ariaLabel: string;
  testId: string;
  multiline?: boolean;
} & (
  | { field: 'quickTag'; itemIndex: number }
  | {
      field: 'headline' | 'fullName' | 'roleTitle' | 'shortBio';
      itemIndex?: never;
    }
);

export function BetaHeroEditableText({
  section,
  sectionIndex,
  field,
  itemIndex,
  value,
  ariaLabel,
  testId,
  multiline = false,
}: BetaHeroEditableTextProps) {
  const { updateSection } = useBetaInlineEdit();
  return (
    <BetaInlineEditableText
      value={value}
      ariaLabel={ariaLabel}
      testId={testId}
      multiline={multiline}
      onSave={(nextValue) => {
        if (field === 'quickTag') {
          const quickTags = section.quickTags
            .map((tag, index) =>
              index === itemIndex ? nextValue.trim() : tag,
            )
            .filter(Boolean);
          updateSection?.(sectionIndex, { ...section, quickTags });
          return;
        }
        updateSection?.(sectionIndex, { ...section, [field]: nextValue });
      }}
    />
  );
}

function getSectionTheme(
  theme: ThemeConfig,
  section: PortfolioSection,
): ThemeConfig {
  return {
    ...theme,
    primaryColor:
      safeCssColor(section.accentColor, theme.primaryColor) ??
      theme.primaryColor,
    surfaceColor:
      safeCssColor(section.surfaceColor, theme.surfaceColor) ??
      theme.surfaceColor,
    textColor:
      safeCssColor(section.textColor, theme.textColor) ?? theme.textColor,
    headingFont:
      safeFontFamily(section.headingFont, theme.headingFont) ??
      theme.headingFont,
    bodyFont:
      safeFontFamily(section.bodyFont, theme.bodyFont) ?? theme.bodyFont,
  };
}

function getSectionHeadingStyle(
  section: PortfolioSection,
  theme: ThemeConfig,
): React.CSSProperties {
  return {
    color: safeCssColor(section.headingColor, theme.textColor),
    fontFamily: safeFontFamily(section.headingFont, 'var(--font-heading)'),
  };
}

export function BetaSectionWrapper({
  type,
  section,
  theme,
  sectionIndex,
  miniatureMode = false,
  activeSectionType,
  onSelectSection,
  className = '',
  children,
}: {
  type: PortfolioSection['type'];
  section?: PortfolioSection;
  theme?: ThemeConfig;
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
  const sectionTheme =
    section && theme ? getSectionTheme(theme, section) : theme;

  return (
    <div
      id={`beta-sec-${type}`}
      data-testid={!miniatureMode ? `beta-canvas-section-${type}` : undefined}
      data-section-type={type}
      data-section-motif={section?.motif ?? 'none'}
      data-active-section={isActive ? 'true' : undefined}
      onClick={() => {
        if (!miniatureMode) {
          onSelectSection?.(type, sectionIndex);
        }
      }}
      style={
        section
          ? {
              backgroundColor: safeCssColor(section.backgroundColor),
              color: safeCssColor(section.textColor, sectionTheme?.textColor),
              fontFamily: safeFontFamily(
                section.bodyFont,
                sectionTheme?.bodyFont,
              ),
            }
          : undefined
      }
      className={`relative isolate min-w-0 scroll-mt-24 transition-shadow ${
        isActive ? 'ring-2 ring-amber-500/60 ring-offset-2 rounded-2xl' : ''
      } ${className}`}
    >
      {section?.motif && section.motif !== 'none' && sectionTheme && (
        <SectionMotif
          presetId={section.motif}
          primaryColor={sectionTheme.primaryColor}
          opacity={0.22}
          className="absolute inset-0"
        />
      )}
      <BlurFadeReveal
        as="section"
        id={type}
        delayMs={delayMs}
        revealStyle={miniatureMode ? 'none' : undefined}
        className="relative z-10 min-w-0"
      >
        {children}
      </BlurFadeReveal>
      {!miniatureMode &&
        sectionTheme &&
        section?.tags &&
        section.tags.length > 0 && (
          <ul className="relative z-10 mx-auto flex max-w-6xl flex-wrap gap-2 px-4 pb-6 sm:px-6 lg:px-8">
            {section.tags.map((tag, index) => (
              <li
                key={`${tag}-${index}`}
                data-testid="beta-section-tag"
                className="rounded-full border px-3 py-1 text-[11px] font-semibold"
                style={{
                  borderColor: sectionTheme.primaryColor,
                  color: sectionTheme.primaryColor,
                  backgroundColor: `${sectionTheme.primaryColor}10`,
                }}
              >
                #{tag.replace(/^#+/, '')}
              </li>
            ))}
          </ul>
        )}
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
  theme: baseTheme,
  sectionIndex,
  miniatureMode,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & { section: HeroSection }) {
  const theme = getSectionTheme(baseTheme, section);
  const hasHeadline = Boolean(section.headline?.trim());
  const showAvatar = section.showAvatar !== false;
  const mediaPos =
    section.mediaPosition ?? (section.layoutInverted ? 'left' : 'right');
  const { updateSection } = useBetaInlineEdit();

  function updateHero(patch: Partial<HeroSection>) {
    updateSection?.(sectionIndex, { ...section, ...patch });
  }

  return (
    <BetaSectionWrapper
      type="hero"
      section={section}
      theme={theme}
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
                <BetaInlineEditableText
                  value={section.headline.trim()}
                  ariaLabel="Tiêu đề mở đầu"
                  testId="beta-inline-edit-hero-headline"
                  onSave={(headline) => updateHero({ headline })}
                />
              </div>
            )}

            <h1
              className="break-words text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
              style={{
                ...getSectionHeadingStyle(section, theme),
                color: safeCssColor(section.headingColor, theme.textColor),
              }}
            >
              <BetaInlineEditableText
                value={section.fullName}
                ariaLabel="Họ và tên"
                testId="beta-inline-edit-hero-name"
                placeholder="Nhập họ và tên"
                onSave={(fullName) => updateHero({ fullName })}
              />
            </h1>

            {section.roleTitle && (
              <p
                className="break-words text-base font-semibold sm:text-lg"
                style={{ color: theme.primaryColor }}
              >
                <BetaInlineEditableText
                  value={section.roleTitle}
                  ariaLabel="Chức danh"
                  testId="beta-inline-edit-hero-role"
                  placeholder="Nhập chức danh"
                  onSave={(roleTitle) => updateHero({ roleTitle })}
                />
              </p>
            )}

            {section.shortBio && (
              <p className="whitespace-pre-line break-words text-sm leading-relaxed opacity-90 sm:text-base">
                <BetaInlineEditableText
                  value={section.shortBio}
                  ariaLabel="Giới thiệu ngắn"
                  testId="beta-inline-edit-hero-bio"
                  multiline
                  placeholder="Nhập phần giới thiệu ngắn"
                  onSave={(shortBio) => updateHero({ shortBio })}
                />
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
                    <BetaInlineEditableText
                      value={tag}
                      ariaLabel={`Thẻ mở đầu ${idx + 1}`}
                      testId={`beta-inline-edit-hero-tag-${idx}`}
                      onSave={(value) =>
                        updateHero({
                          quickTags: section.quickTags.map((current, index) =>
                            index === idx ? value.trim() : current,
                          ).filter(Boolean),
                        })
                      }
                    />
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
  theme: baseTheme,
  doc,
  sectionIndex,
  miniatureMode,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & { section: AboutSection; doc: PortfolioDocument }) {
  const theme = getSectionTheme(baseTheme, section);
  const { updateSection } = useBetaInlineEdit();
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
  const updateAbout = (patch: Partial<AboutSection>) => {
    if (updateSection) {
      updateSection(sectionIndex, { ...section, ...patch });
    }
  };
  const cardIds = [
    'contact',
    'education',
    'learningGoals',
    'portfolioObjective',
  ] as const;
  type AboutCardId = (typeof cardIds)[number];
  type AboutCardPosition = NonNullable<AboutSection['cardPositions']>[string];
  const defaultCardPositions: Record<AboutCardId, AboutCardPosition> = {
    contact: { column: 0, row: 0, width: 7, height: 5 },
    education: { column: 7, row: 0, width: 5, height: 3 },
    learningGoals: { column: 7, row: 3, width: 5, height: 4 },
    portfolioObjective: { column: 0, row: 5, width: 7, height: 3 },
  };
  const layout = section.variant ?? 'story-card';
  const freeLayout = Boolean(section.cardPositions);
  const positions: Record<AboutCardId, AboutCardPosition> = {
    contact: {
      ...defaultCardPositions.contact,
      ...section.cardPositions?.contact,
    },
    education: {
      ...defaultCardPositions.education,
      ...section.cardPositions?.education,
    },
    learningGoals: {
      ...defaultCardPositions.learningGoals,
      ...section.cardPositions?.learningGoals,
    },
    portfolioObjective: {
      ...defaultCardPositions.portfolioObjective,
      ...section.cardPositions?.portfolioObjective,
    },
  };
  const placedPositions: Partial<Record<AboutCardId, AboutCardPosition>> = {};
  const positionOrder = [...cardIds].sort(
    (first, second) => positions[first].row - positions[second].row,
  );
  for (const id of positionOrder) {
    const position = positions[id];
    position.width = Math.max(1, Math.min(12, position.width));
    position.height = Math.max(1, Math.min(12, position.height));
    position.column = Math.max(0, Math.min(12 - position.width, position.column));
    position.row = Math.max(0, Math.min(100 - position.height, position.row));
    while (
      Object.values(placedPositions).some(
        (other) =>
          position.column < other.column + other.width &&
          position.column + position.width > other.column &&
          position.row < other.row + other.height &&
          position.row + position.height > other.row,
      ) &&
      position.row < 100 - position.height
    ) {
      position.row += 1;
    }
    placedPositions[id] = position;
  }

  const availableCards: Record<AboutCardId, React.ReactNode> = {
    contact: (
      <div className="space-y-1.5 text-xs opacity-90">
        {!hidden.has('email') && section.contactInfo.email && (
          <p className="break-all">
            <BetaInlineEditableText
              value={section.contactInfo.email}
              ariaLabel="Email liên hệ"
              testId="beta-inline-edit-about-email"
              onSave={(email) =>
                updateAbout({
                  contactInfo: { ...section.contactInfo, email },
                })
              }
            />
          </p>
        )}
        {!hidden.has('phone') && section.contactInfo.phone && (
          <p>
            <BetaInlineEditableText
              value={section.contactInfo.phone}
              ariaLabel="Số điện thoại"
              testId="beta-inline-edit-about-phone"
              onSave={(phone) =>
                updateAbout({
                  contactInfo: { ...section.contactInfo, phone },
                })
              }
            />
          </p>
        )}
        {!hidden.has('location') && section.contactInfo.location && (
          <p>
            <BetaInlineEditableText
              value={section.contactInfo.location}
              ariaLabel="Địa điểm"
              testId="beta-inline-edit-about-location"
              onSave={(location) =>
                updateAbout({
                  contactInfo: { ...section.contactInfo, location },
                })
              }
            />
          </p>
        )}
        {!hidden.has('website') && section.contactInfo.website && (
          <a
            href={safeHref(section.contactInfo.website)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => event.stopPropagation()}
            className="break-all underline"
          >
            {section.contactInfo.website}
          </a>
        )}
        {section.contactInfo.customItems?.map((item) => (
          <p key={item.id} className="break-all">
            {item.label}: {item.value}
          </p>
        ))}
      </div>
    ),
    education: (
      <div className="space-y-1 text-xs">
        {section.educationSchool && (
          <p className="font-semibold">
            <BetaInlineEditableText
              value={section.educationSchool}
              ariaLabel="Trường đào tạo"
              testId="beta-inline-edit-about-education-school"
              onSave={(educationSchool) => updateAbout({ educationSchool })}
            />
          </p>
        )}
        {section.educationDegree && (
          <p className="opacity-80">
            <BetaInlineEditableText
              value={section.educationDegree}
              ariaLabel="Chuyên ngành đào tạo"
              testId="beta-inline-edit-about-education-degree"
              onSave={(educationDegree) => updateAbout({ educationDegree })}
            />
          </p>
        )}
        {section.educationPeriod && (
          <p className="text-[11px] opacity-65">
            <BetaInlineEditableText
              value={section.educationPeriod}
              ariaLabel="Thời gian đào tạo"
              testId="beta-inline-edit-about-education-period"
              onSave={(educationPeriod) => updateAbout({ educationPeriod })}
            />
          </p>
        )}
      </div>
    ),
    learningGoals: (
      <p className="whitespace-pre-line break-words text-xs leading-relaxed opacity-90">
        <BetaInlineEditableText
          value={learningGoals ?? ''}
          ariaLabel="Mục tiêu học tập"
          testId="beta-inline-edit-about-learning-goals"
          multiline
          onSave={(nextLearningGoals) =>
            updateAbout({ learningGoals: nextLearningGoals })
          }
        />
      </p>
    ),
    portfolioObjective: (
      <p className="whitespace-pre-line break-words text-xs leading-relaxed opacity-90">
        <BetaInlineEditableText
          value={portfolioObjective ?? ''}
          ariaLabel="Mục tiêu Portfolio"
          testId="beta-inline-edit-about-portfolio-objective"
          multiline
          onSave={(nextPortfolioObjective) =>
            updateAbout({ portfolioObjective: nextPortfolioObjective })
          }
        />
      </p>
    ),
  };
  const cardTitles: Record<AboutCardId, string> = {
    contact: section.cardTitles?.contact || 'Thông tin liên hệ',
    education: section.cardTitles?.education || 'Đào tạo',
    learningGoals: section.cardTitles?.learningGoals || 'Mục tiêu học tập',
    portfolioObjective:
      section.cardTitles?.portfolioObjective || 'Mục tiêu Portfolio',
  };
  const visibleCardIds = cardIds.filter(
    (id) =>
      id === 'contact' ||
      (id === 'education' &&
        Boolean(
          section.educationSchool ||
            section.educationDegree ||
            section.educationPeriod,
        )) ||
      (id === 'learningGoals' && Boolean(learningGoals)) ||
      (id === 'portfolioObjective' && Boolean(portfolioObjective)),
  );
  const orderedCardIds = [
    ...(section.cardOrder ?? []).filter(
      (id): id is AboutCardId =>
        cardIds.includes(id as AboutCardId) && visibleCardIds.includes(id as AboutCardId),
    ),
    ...visibleCardIds.filter((id) => !section.cardOrder?.includes(id)),
  ];
  const frameClasses: Record<string, string> = {
    soft: 'rounded-2xl border p-4 shadow-sm',
    glass: 'rounded-3xl border p-4 shadow-md backdrop-blur-md',
    outline: 'rounded-2xl border-2 p-4',
    editorial: 'rounded-none border-y-0 border-r-0 border-l-4 p-4',
    elevated: 'rounded-3xl border p-5 shadow-lg',
    dashed: 'rounded-2xl border-2 border-dashed p-4',
  };
  const gridClasses: Record<string, string> = {
    'story-card': 'grid-cols-1',
    'two-column-bio': 'grid-cols-1 md:grid-cols-2',
    'bento-facts': 'grid-cols-1 md:grid-cols-12',
    'editorial-poster': 'grid-cols-1',
    'profile-dashboard': 'grid-cols-1 md:grid-cols-2',
    spotlight: 'grid-cols-1',
    tabs: 'grid-cols-1 md:grid-cols-2',
    grid: 'grid-cols-1 md:grid-cols-2',
    timeline: 'grid-cols-1 border-l-2 pl-4',
    cards: 'grid-cols-1 md:grid-cols-2',
    organic: 'grid-cols-1 md:grid-cols-2',
    'medical-license': 'grid-cols-1 md:grid-cols-2',
    'clinical-dossier': 'grid-cols-1 md:grid-cols-2',
    'creator-profile': 'grid-cols-1 md:grid-cols-2',
    'academic-cv': 'grid-cols-1 md:grid-cols-2',
    'pedagogical-journal': 'grid-cols-1 md:grid-cols-2',
  };

  return (
    <BetaSectionWrapper
      type="about"
      section={section}
      theme={theme}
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
            style={getSectionHeadingStyle(section, theme)}
          >
            <BetaInlineEditableText
              value={section.title}
              ariaLabel="Tiêu đề mục giới thiệu"
              testId="beta-inline-edit-about-title"
              onSave={(title) => updateAbout({ title })}
            />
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
              <BetaInlineEditableText
                value={section.biography}
                ariaLabel="Tiểu sử / Giới thiệu"
                testId="beta-inline-edit-about-biography"
                multiline
                onSave={(biography) => updateAbout({ biography })}
              />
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

            <div
              data-testid="beta-about-layout-content"
              data-about-layout={layout}
              data-layout-positioning={freeLayout ? 'free' : 'auto'}
              className={
                freeLayout
                  ? 'beta-about-free-grid w-full min-w-0'
                  : `grid gap-4 ${gridClasses[layout]} ${layout === 'organic' ? '[&_[data-about-card]]:rounded-3xl' : ''}`
              }
              style={
                freeLayout
                  ? {
                      minHeight: `${Math.max(...Object.values(placedPositions).map((position) => position.row + position.height)) * 64 - 16}px`,
                    }
                  : layout === 'bento-facts'
                    ? { gridTemplateColumns: undefined }
                    : undefined
              }
            >
              {orderedCardIds.map((id) => {
                const position = placedPositions[id] ?? defaultCardPositions[id];
                const hasFreePosition = freeLayout;
                const frame = section.cardFrame ?? 'template';
                const cardClass =
                  frameClasses[frame] ??
                  'rounded-xl border p-4';
                const cardStyle: React.CSSProperties = {
                  borderColor:
                    frame === 'outline' || frame === 'dashed'
                      ? theme.primaryColor
                      : `${theme.primaryColor}25`,
                  borderLeftColor:
                    frame === 'editorial' ? theme.primaryColor : undefined,
                  backgroundColor:
                    frame === 'glass'
                      ? `color-mix(in srgb, ${theme.surfaceColor} 78%, transparent)`
                      : theme.surfaceColor,
                  fontFamily: safeFontFamily(
                    section.cardBodyFont,
                    theme.bodyFont,
                  ),
                  ...(hasFreePosition
                    ? {
                        gridColumn: `${position.column + 1} / span ${position.width}`,
                        gridRow: `${position.row + 1} / span ${position.height}`,
                        minHeight: `${position.height * 48 + (position.height - 1) * 16}px`,
                      }
                    : layout === 'bento-facts'
                      ? {
                          gridColumn:
                            id === 'contact' || id === 'portfolioObjective'
                              ? 'span 7'
                              : 'span 5',
                        }
                      : undefined),
                };
                return (
                  <article
                    key={id}
                    data-beta-card=""
                    data-testid={`beta-about-card-${id}`}
                    data-about-card={id}
                    data-about-column={hasFreePosition ? position.column : undefined}
                    data-about-row={hasFreePosition ? position.row : undefined}
                    data-about-width={hasFreePosition ? position.width : undefined}
                    data-about-height={hasFreePosition ? position.height : undefined}
                    data-about-frame={frame}
                    className={`min-w-0 space-y-2 ${cardClass}`}
                    style={cardStyle}
                  >
                    <h3
                      className="text-xs font-bold uppercase tracking-wider"
                      style={{
                        color: theme.primaryColor,
                        fontFamily: safeFontFamily(
                          section.cardHeadingFont,
                          theme.headingFont,
                        ),
                      }}
                    >
                      <BetaInlineEditableText
                        value={cardTitles[id]}
                        ariaLabel={`Tiêu đề ô ${cardTitles[id]}`}
                        testId={`beta-inline-edit-about-card-title-${id}`}
                        onSave={(title) =>
                          updateAbout({
                            cardTitles: { ...section.cardTitles, [id]: title },
                          })
                        }
                      />
                    </h3>
                    {availableCards[id]}
                  </article>
                );
              })}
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
  theme: baseTheme,
  sectionIndex,
  miniatureMode,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & { section: SkillsSection }) {
  const theme = getSectionTheme(baseTheme, section);
  const { updateSection } = useBetaInlineEdit();
  const cols = section.cardColumns ?? 3;
  const align = section.cardAlign ?? 'left';

  function updateSkillCategory(
    categoryIndex: number,
    patch: Partial<SkillsSection['categories'][number]>,
  ) {
    if (!updateSection) return;
    const categories = section.categories.map((category, index) =>
      index === categoryIndex ? { ...category, ...patch } : category,
    );
    updateSection(sectionIndex, { ...section, categories });
  }

  function updateSkillName(
    categoryIndex: number,
    skillIndex: number,
    name: string,
  ) {
    if (!updateSection) return;
    const categories = section.categories.map((category, index) =>
      index === categoryIndex
        ? {
            ...category,
            skills: category.skills.map((skill, currentIndex) =>
              currentIndex === skillIndex ? { ...skill, name } : skill,
            ),
          }
        : category,
    );
    updateSection(sectionIndex, { ...section, categories });
  }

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
      section={section}
      theme={theme}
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
            style={getSectionHeadingStyle(section, theme)}
          >
            <BetaInlineEditableText
              value={section.title}
              ariaLabel="Tiêu đề mục kỹ năng"
              testId="beta-inline-edit-skills-title"
              onSave={(title) =>
                updateSection?.(sectionIndex, { ...section, title })
              }
            />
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
                data-beta-skill-category={cat.name}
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
                  <BetaInlineEditableText
                    value={cat.name}
                    ariaLabel={`Tên nhóm kỹ năng ${idx + 1}`}
                    testId={`beta-inline-edit-skill-category-${idx}`}
                    className="truncate"
                    onSave={(name) => updateSkillCategory(idx, { name })}
                  />
                </div>

                <div className="space-y-2.5">
                  {cat.skills.map((skill, sIdx) => {
                    const iconSrc = safeImgSrc(skill.iconUrl);
                    return (
                      <div
                        key={`${skill.name}-${sIdx}`}
                        data-beta-skill={skill.name}
                        className="space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-medium">
                          <span className="flex min-w-0 items-center gap-2">
                            {iconSrc && (
                              <img
                                src={iconSrc}
                                alt=""
                                className="h-4 w-4 shrink-0 rounded object-contain"
                              />
                            )}
                            <BetaInlineEditableText
                              value={skill.name}
                              ariaLabel={`Tên kỹ năng ${sIdx + 1}`}
                              testId={`beta-inline-edit-skill-${idx}-${sIdx}`}
                              className="truncate"
                              onSave={(name) =>
                                updateSkillName(idx, sIdx, name)
                              }
                            />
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
  theme: baseTheme,
  sectionIndex,
  miniatureMode,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & { section: EducationSection }) {
  const theme = getSectionTheme(baseTheme, section);
  const { updateSection } = useBetaInlineEdit();

  function updateEducationItem(
    itemIndex: number,
    patch: Partial<EducationSection['items'][number]>,
  ) {
    if (!updateSection) return;
    const items = section.items.map((item, index) =>
      index === itemIndex ? { ...item, ...patch } : item,
    );
    updateSection(sectionIndex, { ...section, items });
  }

  return (
    <BetaSectionWrapper
      type="education"
      section={section}
      theme={theme}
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
            style={getSectionHeadingStyle(section, theme)}
          >
            <BetaInlineEditableText
              value={section.title}
              ariaLabel="Tiêu đề mục học vấn"
              testId="beta-inline-edit-education-title"
              onSave={(title) =>
                updateSection?.(sectionIndex, { ...section, title })
              }
            />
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
                  <div className="text-sm font-bold">
                    <BetaInlineEditableText
                      value={item.school}
                      ariaLabel={`Trường học ${idx + 1}`}
                      testId={`beta-inline-edit-education-school-${idx}`}
                      onSave={(school) => updateEducationItem(idx, { school })}
                    />
                  </div>
                  <div className="text-xs font-medium opacity-85" style={{ color: theme.primaryColor }}>
                    <BetaInlineEditableText
                      value={item.degree}
                      ariaLabel={`Chuyên ngành ${idx + 1}`}
                      testId={`beta-inline-edit-education-degree-${idx}`}
                      onSave={(degree) => updateEducationItem(idx, { degree })}
                    />
                  </div>
                </div>
                <span className="shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium opacity-80">
                  <BetaInlineEditableText
                    value={item.period}
                    ariaLabel={`Thời gian học ${idx + 1}`}
                    testId={`beta-inline-edit-education-period-${idx}`}
                    onSave={(period) => updateEducationItem(idx, { period })}
                  />
                </span>
              </div>
              {item.gpaOrHonors && (
                <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold" style={{ color: theme.secondaryColor }}>
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    <BetaInlineEditableText
                      value={item.gpaOrHonors}
                      ariaLabel={`Thành tích học tập ${idx + 1}`}
                      testId={`beta-inline-edit-education-honors-${idx}`}
                      onSave={(gpaOrHonors) =>
                        updateEducationItem(idx, { gpaOrHonors })
                      }
                    />
                  </span>
                </div>
              )}
              {item.details && (
                <p className="mt-2 whitespace-pre-line break-words text-xs leading-relaxed opacity-85">
                  <BetaInlineEditableText
                    value={item.details}
                    ariaLabel={`Chi tiết học vấn ${idx + 1}`}
                    testId={`beta-inline-edit-education-details-${idx}`}
                    multiline
                    onSave={(details) => updateEducationItem(idx, { details })}
                  />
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
  theme: baseTheme,
  sectionIndex,
  miniatureMode,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & { section: ExperienceSection }) {
  const theme = getSectionTheme(baseTheme, section);
  const { updateSection } = useBetaInlineEdit();

  function updateExperienceItem(
    itemIndex: number,
    patch: Partial<ExperienceSection['items'][number]>,
  ) {
    if (!updateSection) return;
    const items = section.items.map((item, index) =>
      index === itemIndex ? { ...item, ...patch } : item,
    );
    updateSection(sectionIndex, { ...section, items });
  }

  return (
    <BetaSectionWrapper
      type="experience"
      section={section}
      theme={theme}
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
            style={getSectionHeadingStyle(section, theme)}
          >
            <BetaInlineEditableText
              value={section.title}
              ariaLabel="Tiêu đề mục kinh nghiệm"
              testId="beta-inline-edit-experience-title"
              onSave={(title) =>
                updateSection?.(sectionIndex, { ...section, title })
              }
            />
          </h2>
        </div>

        <div className="space-y-4">
          {section.items.map((item, idx) => (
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
                  <BetaInlineEditableText
                    value={item.role}
                    ariaLabel={`Vai trò ${idx + 1}`}
                    testId={`beta-inline-edit-experience-role-${idx}`}
                    onSave={(role) => updateExperienceItem(idx, { role })}
                  />
                  <span className="opacity-65">•</span>
                  <BetaInlineEditableText
                    value={item.organization}
                    ariaLabel={`Tổ chức ${idx + 1}`}
                    testId={`beta-inline-edit-experience-organization-${idx}`}
                    onSave={(organization) =>
                      updateExperienceItem(idx, { organization })
                    }
                  />
                </div>
                <span className="text-xs opacity-75">
                  <BetaInlineEditableText
                    value={item.period}
                    ariaLabel={`Thời gian kinh nghiệm ${idx + 1}`}
                    testId={`beta-inline-edit-experience-period-${idx}`}
                    onSave={(period) => updateExperienceItem(idx, { period })}
                  />
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line break-words text-xs leading-relaxed opacity-90">
                <BetaInlineEditableText
                  value={item.description}
                  ariaLabel={`Mô tả kinh nghiệm ${idx + 1}`}
                  testId={`beta-inline-edit-experience-description-${idx}`}
                  multiline
                  onSave={(description) =>
                    updateExperienceItem(idx, { description })
                  }
                />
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
  const { updateProject } = useBetaInlineEdit();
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
              <BetaInlineEditableText
                value={project.title}
                ariaLabel={`Tiêu đề bài tập ${index + 1}`}
                testId={`beta-inline-edit-project-title-${project.id}`}
                onSave={(title) =>
                  updateProject?.(project.id, { title })
                }
              />
            </h3>
            {project.tags.length > 0 && (
              <ul
                aria-label="Thẻ bài tập"
                className="flex flex-wrap gap-1.5 pt-1"
              >
                {project.tags.map((tag, tagIndex) => (
                  <li
                    key={`${tag}-${tagIndex}`}
                    data-testid="beta-project-tag"
                    className="max-w-full break-words rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    style={{
                      color: theme.primaryColor,
                      backgroundColor: `${theme.primaryColor}12`,
                    }}
                  >
                    <BetaInlineEditableText
                      value={tag}
                      ariaLabel={`Thẻ bài tập ${tagIndex + 1}`}
                      testId={`beta-inline-edit-project-tag-${project.id}-${tagIndex}`}
                      onSave={(value) => {
                        const tags = project.tags.map((current, currentIndex) =>
                          currentIndex === tagIndex ? value.trim() : current,
                        );
                        updateProject?.(project.id, {
                          tags: tags.filter(Boolean),
                        });
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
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
                  <BetaInlineEditableText
                    value={project.assignmentBrief}
                    ariaLabel={`Đề bài bài tập ${index + 1}`}
                    testId={`beta-inline-edit-project-brief-${project.id}`}
                    multiline
                    onSave={(assignmentBrief) =>
                      updateProject?.(project.id, { assignmentBrief })
                    }
                  />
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
                <BetaInlineEditableText
                  value={project.summary}
                  ariaLabel={`Tóm tắt bài tập ${index + 1}`}
                  testId={`beta-inline-edit-project-summary-${project.id}`}
                  multiline
                  onSave={(summary) =>
                    updateProject?.(project.id, { summary })
                  }
                />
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
  theme: baseTheme,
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
  const theme = getSectionTheme(baseTheme, section);
  const { config } = useBetaMotion();
  const staggerMs = miniatureMode ? 0 : config.staggerMs;

  return (
    <BetaSectionWrapper
      type="projects"
      section={section}
      theme={theme}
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
            style={getSectionHeadingStyle(section, theme)}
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
  theme: baseTheme,
  sectionIndex,
  miniatureMode = false,
  activeSectionType,
  onSelectSection,
}: BetaSectionCommonProps & {
  section: ContactSection;
  doc: PortfolioDocument;
}) {
  const theme = getSectionTheme(baseTheme, section);
  const { updateSection } = useBetaInlineEdit();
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

  function updateConclusion(
    patch: Partial<NonNullable<ContactSection['conclusion']>>,
  ) {
    updateSection?.(sectionIndex, {
      ...section,
      conclusion: { ...config, ...patch },
    });
  }

  function updateConclusionCard(
    cardId: string,
    patch: Partial<ConclusionCard>,
  ) {
    updateConclusion({
      cards: config.cards.map((card) =>
        card.id === cardId ? { ...card, ...patch } : card,
      ),
    });
  }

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
          <BetaInlineEditableText
            value={card.title}
            ariaLabel={`Tiêu đề thẻ kết luận ${idx + 1}`}
            testId={`beta-inline-edit-conclusion-card-title-${card.id}`}
            onSave={(title) =>
              updateConclusionCard(card.id, { title })
            }
          />
        </h3>
        {card.body && (
          <p
            className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed opacity-90"
            style={{ textAlign: card.bodyAlign }}
          >
            <BetaInlineEditableText
              value={card.body}
              ariaLabel={`Nội dung thẻ kết luận ${idx + 1}`}
              testId={`beta-inline-edit-conclusion-card-body-${card.id}`}
              multiline
              onSave={(body) =>
                updateConclusionCard(card.id, { body })
              }
            />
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
      section={section}
      theme={theme}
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
              <BetaInlineEditableText
                value={config.eyebrow}
                ariaLabel="Tiêu đề phụ phần kết luận"
                testId="beta-inline-edit-conclusion-eyebrow"
                onSave={(eyebrow) => updateConclusion({ eyebrow })}
              />
            </div>
            <h2
              className="mt-1 break-words text-2xl font-bold sm:text-3xl"
              style={{
                ...getSectionHeadingStyle(section, theme),
                color: safeCssColor(section.headingColor, headingColor),
              }}
            >
              <BetaInlineEditableText
                value={config.title}
                ariaLabel="Tiêu đề phần kết luận"
                testId="beta-inline-edit-conclusion-title"
                onSave={(title) => updateConclusion({ title })}
              />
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

        {config.projectLinks.length > 0 && (
          <div className="min-w-0 rounded-2xl border p-5 space-y-3"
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
            style={{
              ...getSectionHeadingStyle(section, theme),
              color: safeCssColor(section.headingColor, theme.primaryColor),
            }}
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
