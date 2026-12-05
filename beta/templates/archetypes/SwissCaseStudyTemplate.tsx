'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Grid3x3 } from 'lucide-react';
import type {
  AboutSection,
  ContactSection,
  EducationSection,
  ExperienceSection,
  HeroSection,
  ProjectItem,
  ProjectsSection,
  SkillsSection,
} from '@beta/core/types';
import { BlurFadeReveal, StaggerGroup, useBetaMotion } from '@beta/effects';
import { BackgroundIllustrationLayer } from '@/components/visual-primitives/BackgroundIllustrationLayer';
import { BetaAssignmentDetailModal } from '../shared/BetaAssignmentDetailModal';
import { BetaBulletList } from '../shared/BetaBulletList';
import {
  BetaMediaRenderer,
  BetaProjectFilesBar,
  analyzeProjectMedia,
} from '../shared/BetaMediaRenderer';
import { BetaPromptComparisonCard } from '../shared/BetaPromptComparisonCard';
import {
  BetaAboutBlock,
  BetaAvatarDisplay,
  BetaConclusionAndFooter,
  BetaEducationBlock,
  BetaExperienceBlock,
  BetaHeroEditableText,
  BetaSectionWrapper,
  BetaSkillsBlock,
} from '../shared/BetaSectionBlocks';
import { getBetaFontStack } from '../shared/fonts';
import { safeCssColor, safeHref, safeImgSrc } from '../shared/sanitize';
import type { BetaArchetypeTemplateProps } from './AssignmentDossierTemplate';

export function SwissCaseStudyTemplate({
  doc,
  activeSectionType,
  selectedProjectId,
  onSelectSection,
  onSelectProject,
  miniatureMode = false,
}: BetaArchetypeTemplateProps) {
  const { config } = useBetaMotion();
  const [showSwissGrid, setShowSwissGrid] = useState(false);
  const [detailProject, setDetailProject] = useState<ProjectItem | null>(null);

  useEffect(() => {
    if (miniatureMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'g' && e.key !== 'G') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const active = document.activeElement as HTMLElement | null;
      if (active) {
        const tag = active.tagName.toLowerCase();
        if (
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          active.isContentEditable ||
          active.getAttribute('contenteditable') === 'true'
        ) {
          return;
        }
      }
      setShowSwissGrid((prev) => !prev);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [miniatureMode]);

  const theme = useMemo(
    () => ({
      ...doc.base.theme,
      primaryColor: safeCssColor(doc.base.theme.primaryColor, '#DC2626') ?? '#DC2626',
      secondaryColor: safeCssColor(doc.base.theme.secondaryColor, '#111827') ?? '#111827',
      backgroundColor: safeCssColor(doc.base.theme.backgroundColor, '#FAFAFA') ?? '#FAFAFA',
      surfaceColor: safeCssColor(doc.base.theme.surfaceColor, '#FFFFFF') ?? '#FFFFFF',
      textColor: safeCssColor(doc.base.theme.textColor, '#111827') ?? '#111827',
    }),
    [doc.base.theme],
  );

  const projectsSec = doc.base.sections.find(
    (s): s is ProjectsSection => s.type === 'projects',
  );
  const allProjects = useMemo(() => {
    const list = projectsSec?.projects ?? [];
    return miniatureMode ? list.slice(0, 2) : list;
  }, [projectsSec, miniatureMode]);

  const bgConfig = theme.backgroundIllustration
    ? {
        ...theme.backgroundIllustration,
        customUrl: safeImgSrc(theme.backgroundIllustration.customUrl) ?? '',
        mode:
          theme.backgroundIllustration.mode === 'custom' &&
          !safeImgSrc(theme.backgroundIllustration.customUrl)
            ? ('none' as const)
            : theme.backgroundIllustration.mode,
      }
    : undefined;

  const rootStyle = {
    backgroundColor: theme.backgroundColor,
    color: theme.textColor,
    fontFamily: getBetaFontStack(theme.bodyFont),
    '--primary': theme.primaryColor,
    '--secondary': theme.secondaryColor,
    '--bg': theme.backgroundColor,
    '--surface': theme.surfaceColor,
    '--text': theme.textColor,
    '--font-heading': getBetaFontStack(theme.headingFont),
    '--font-body': getBetaFontStack(theme.bodyFont),
  } as React.CSSProperties;

  return (
    <div
      style={rootStyle}
      className="relative min-h-screen w-full max-w-full min-w-0"
    >
      <BackgroundIllustrationLayer config={bgConfig} primaryColor={theme.primaryColor} />

      {showSwissGrid && !miniatureMode && (
        <div
          data-testid="swiss-grid-overlay"
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-0 z-40 mx-auto grid max-w-6xl grid-cols-12 gap-4 px-4 sm:px-6 lg:px-8"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="h-full border-x"
              style={{
                borderColor: `${theme.primaryColor}35`,
                backgroundColor: `${theme.primaryColor}0A`,
              }}
            />
          ))}
        </div>
      )}

      {!miniatureMode && (
        <div className="no-print mx-auto flex max-w-6xl justify-end px-4 pt-4 sm:px-6 lg:px-8 relative z-20">
          <button
            type="button"
            data-testid="swiss-grid-toggle"
            aria-pressed={showSwissGrid}
            onClick={(e) => {
              e.stopPropagation();
              setShowSwissGrid((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition"
            style={
              showSwissGrid
                ? {
                    backgroundColor: theme.primaryColor,
                    borderColor: theme.primaryColor,
                    color: '#FFFFFF',
                  }
                : {
                    backgroundColor: theme.surfaceColor,
                    borderColor: theme.secondaryColor,
                    color: theme.secondaryColor,
                  }
            }
          >
            <Grid3x3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lưới 12 cột (G)</span>
          </button>
        </div>
      )}

      <div className="relative z-10 w-full max-w-full min-w-0">
        {doc.base.sections.map((section, idx) => {
          if (section.type === 'hero') {
            const hero = section as HeroSection;
            const hasHeadline = Boolean(hero.headline?.trim());
            const showAvatar = hero.showAvatar !== false;
            const mediaPos =
              hero.mediaPosition ?? (hero.layoutInverted ? 'left' : 'right');

            return (
              <BetaSectionWrapper
                key={`hero-${idx}`}
                type="hero"
                section={hero}
                theme={theme}
                sectionIndex={idx}
                miniatureMode={miniatureMode}
                activeSectionType={activeSectionType}
                onSelectSection={onSelectSection}
              >
                <div className="mx-auto max-w-6xl border-b-2 px-4 py-10 sm:px-6 lg:px-8" style={{ borderColor: theme.secondaryColor }}>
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
                          ? `lg:col-span-8 ${mediaPos === 'left' ? 'lg:order-2' : 'lg:order-1'}`
                          : 'order-1'
                      }`}
                    >
                      {hasHeadline && (
                        <div
                          data-hero-eyebrow=""
                          className="chapter-eyebrow inline-flex max-w-full items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest"
                          style={{ color: theme.primaryColor }}
                        >
                          <span className="h-2.5 w-2.5 shrink-0" style={{ backgroundColor: theme.primaryColor }} />
                          <BetaHeroEditableText
                            section={hero}
                            sectionIndex={idx}
                            field="headline"
                            value={hero.headline.trim()}
                            ariaLabel="Tiêu đề mở đầu"
                            testId="beta-inline-edit-hero-headline"
                          />
                        </div>
                      )}

                      <h1
                        className="break-words text-4xl font-black uppercase leading-none tracking-tight sm:text-6xl"
                        style={{ fontFamily: 'var(--font-heading)' }}
                      >
                        <BetaHeroEditableText
                          section={hero}
                          sectionIndex={idx}
                          field="fullName"
                          value={hero.fullName}
                          ariaLabel="Họ và tên"
                          testId="beta-inline-edit-hero-name"
                        />
                      </h1>

                      <p
                        className="font-mono text-sm font-bold uppercase tracking-wider sm:text-base"
                        style={{ color: theme.primaryColor }}
                      >
                        <BetaHeroEditableText
                          section={hero}
                          sectionIndex={idx}
                          field="roleTitle"
                          value={hero.roleTitle}
                          ariaLabel="Chức danh"
                          testId="beta-inline-edit-hero-role"
                        />
                      </p>

                      <p className="whitespace-pre-line break-words text-sm leading-relaxed opacity-90 sm:text-base">
                        <BetaHeroEditableText
                          section={hero}
                          sectionIndex={idx}
                          field="shortBio"
                          value={hero.shortBio}
                          ariaLabel="Giới thiệu ngắn"
                          testId="beta-inline-edit-hero-bio"
                          multiline
                        />
                      </p>

                      {hero.ctaButtons.length > 0 && (
                        <div className="flex flex-wrap gap-3 pt-2">
                          {hero.ctaButtons.map((btn, bIdx) => (
                            <a
                              key={`${btn.label}-${bIdx}`}
                              href={safeHref(btn.href)}
                              onClick={(e) => {
                                if (miniatureMode) e.preventDefault();
                                e.stopPropagation();
                              }}
                              className="inline-flex items-center gap-2 border-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider transition hover:opacity-85"
                              style={
                                btn.style === 'primary'
                                  ? {
                                      backgroundColor: theme.primaryColor,
                                      borderColor: theme.primaryColor,
                                      color: '#FFFFFF',
                                    }
                                  : {
                                      backgroundColor: theme.surfaceColor,
                                      borderColor: theme.secondaryColor,
                                      color: theme.secondaryColor,
                                    }
                              }
                            >
                              {btn.label}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    {showAvatar && (
                      <div
                        className={`min-w-0 ${
                          mediaPos === 'left' || mediaPos === 'right'
                            ? `lg:col-span-4 ${mediaPos === 'left' ? 'lg:order-1' : 'lg:order-2'}`
                            : 'order-2'
                        }`}
                      >
                        <BetaAvatarDisplay
                          url={hero.avatar?.url}
                          alt={hero.fullName}
                          frameStyle="none"
                          aspectRatio={hero.avatar?.aspectRatio}
                          theme={theme}
                          className="rounded-none border-2"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </BetaSectionWrapper>
            );
          }

          if (section.type === 'about') {
            return (
              <BetaAboutBlock
                key={`about-${idx}`}
                section={section as AboutSection}
                doc={doc.base}
                theme={theme}
                sectionIndex={idx}
                miniatureMode={miniatureMode}
                activeSectionType={activeSectionType}
                onSelectSection={onSelectSection}
              />
            );
          }

          if (section.type === 'skills') {
            return (
              <BetaSkillsBlock
                key={`skills-${idx}`}
                section={section as SkillsSection}
                theme={theme}
                sectionIndex={idx}
                miniatureMode={miniatureMode}
                activeSectionType={activeSectionType}
                onSelectSection={onSelectSection}
              />
            );
          }

          if (section.type === 'education') {
            return (
              <BetaEducationBlock
                key={`edu-${idx}`}
                section={section as EducationSection}
                theme={theme}
                sectionIndex={idx}
                miniatureMode={miniatureMode}
                activeSectionType={activeSectionType}
                onSelectSection={onSelectSection}
              />
            );
          }

          if (section.type === 'experience') {
            return (
              <BetaExperienceBlock
                key={`exp-${idx}`}
                section={section as ExperienceSection}
                theme={theme}
                sectionIndex={idx}
                miniatureMode={miniatureMode}
                activeSectionType={activeSectionType}
                onSelectSection={onSelectSection}
              />
            );
          }

          if (section.type === 'projects') {
            const projSec = section as ProjectsSection;
            const visibleProjects = miniatureMode
              ? projSec.projects.slice(0, 2)
              : projSec.projects;

            return (
              <BetaSectionWrapper
                key={`projects-${idx}`}
                type="projects"
                section={projSec}
                theme={theme}
                sectionIndex={idx}
                miniatureMode={miniatureMode}
                activeSectionType={activeSectionType}
                onSelectSection={onSelectSection}
              >
                <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
                  <div className="border-b pb-4" style={{ borderColor: `${theme.secondaryColor}30` }}>
                    <div
                      className="font-mono text-xs font-bold uppercase tracking-widest"
                      style={{ color: theme.primaryColor }}
                    >
                      SWISS CASE STUDIES // ĐỀ BÀI → GIẢI PHÁP → KẾT QUẢ
                    </div>
                    <h2
                      className="mt-1 break-words text-2xl font-black uppercase sm:text-3xl"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {projSec.title}
                    </h2>
                  </div>

                  <StaggerGroup
                    staggerMs={miniatureMode ? 0 : config.staggerMs}
                    className="space-y-6"
                  >
                    {visibleProjects.map((project, pIdx) => {
                      const { hasMedia } = analyzeProjectMedia(project);
                      const mediaPos =
                        project.mediaPosition ?? (project.layoutInverted ? 'left' : 'right');
                      const isSelected = !miniatureMode && selectedProjectId === project.id;
                      const isHorizontal =
                        hasMedia && (mediaPos === 'left' || mediaPos === 'right');

                      return (
                        <BlurFadeReveal
                          key={project.id}
                          revealStyle={miniatureMode ? 'none' : undefined}
                          className="min-w-0"
                        >
                          <div
                            data-testid={
                              !miniatureMode ? `beta-canvas-project-${project.id}` : undefined
                            }
                            data-project-id={project.id}
                            onClick={(e) => {
                              if (miniatureMode) return;
                              e.stopPropagation();
                              onSelectProject?.(project.id);
                            }}
                            className="min-w-0 w-full"
                          >
                            <article
                              id={`project-item-${pIdx}`}
                              data-testid={
                                !miniatureMode ? `beta-rendered-project-${project.id}` : undefined
                              }
                              data-project-card="true"
                              data-beta-card=""
                              data-has-media={hasMedia ? 'true' : 'false'}
                              data-project-media-position={mediaPos}
                              className={`min-w-0 w-full border-2 p-5 sm:p-6 ${
                                !hasMedia ? 'no-media lg:col-span-12 w-full' : ''
                              } ${isSelected ? 'ring-2 ring-red-600 ring-offset-2' : ''}`}
                              style={{
                                borderColor: theme.secondaryColor,
                                backgroundColor: theme.surfaceColor,
                              }}
                            >
                              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-4 border-b pb-3" style={{ borderColor: `${theme.secondaryColor}22` }}>
                                <div className="flex min-w-0 items-baseline gap-3">
                                  <span
                                    className="font-mono text-2xl font-black sm:text-3xl"
                                    style={{ color: theme.primaryColor }}
                                  >
                                    {String(pIdx + 1).padStart(2, '0')}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider opacity-70">
                                      {[project.chapterTitle, project.exerciseNumber, project.category]
                                        .filter(Boolean)
                                        .join(' • ')}
                                    </div>
                                    <h3
                                      className="break-words text-lg font-extrabold sm:text-xl"
                                      style={{ fontFamily: 'var(--font-heading)' }}
                                    >
                                      {project.title}
                                    </h3>
                                  </div>
                                </div>

                                {project.metrics.length > 0 && (
                                  <div className="flex flex-wrap gap-2">
                                    {project.metrics.map((m, mIdx) => (
                                      <span
                                        key={`${m.label}-${mIdx}`}
                                        className="px-2.5 py-1 font-mono text-xs font-bold text-white"
                                        style={{ backgroundColor: theme.primaryColor }}
                                      >
                                        {m.value} • {m.label}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                                {hasMedia && (
                                  <div
                                    className={`min-w-0 w-full ${
                                      isHorizontal
                                        ? `lg:col-span-5 ${mediaPos === 'left' ? 'lg:order-1' : 'lg:order-2'}`
                                        : mediaPos === 'top'
                                          ? 'order-1 lg:col-span-12'
                                          : 'order-2 lg:col-span-12'
                                    }`}
                                  >
                                    <BetaMediaRenderer
                                      project={project}
                                      theme={theme}
                                      miniatureMode={miniatureMode}
                                    />
                                  </div>
                                )}

                                <div
                                  className={`min-w-0 w-full space-y-4 ${
                                    !hasMedia
                                      ? 'lg:col-span-12 w-full'
                                      : isHorizontal
                                        ? `lg:col-span-7 ${mediaPos === 'left' ? 'lg:order-2' : 'lg:order-1'}`
                                        : mediaPos === 'top'
                                          ? 'order-2 lg:col-span-12 w-full'
                                          : 'order-1 lg:col-span-12 w-full'
                                  }`}
                                >
                                  {project.assignmentBrief && (
                                    <div className="w-full border-l-2 pl-3" style={{ borderColor: theme.primaryColor }}>
                                      <div className="font-mono text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.primaryColor }}>
                                        01 / Đề bài
                                      </div>
                                      <p className="mt-1 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed">
                                        {project.assignmentBrief}
                                      </p>
                                    </div>
                                  )}

                                  <div className="w-full border-l-2 pl-3" style={{ borderColor: theme.secondaryColor }}>
                                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider">
                                      02 / Giải pháp
                                    </div>
                                    <p className="mt-1 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed">
                                      {project.summary}
                                    </p>
                                  </div>

                                  {project.keyTakeaways.some((t) => t.trim()) && (
                                    <div className="w-full border-l-2 pl-3" style={{ borderColor: theme.primaryColor }}>
                                      <div className="mb-1 font-mono text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.primaryColor }}>
                                        03 / Kết quả
                                      </div>
                                      <BetaBulletList
                                        items={project.keyTakeaways}
                                        shape={project.takeawayBulletShape ?? 'none'}
                                        accentColor={theme.primaryColor}
                                        textColor={theme.textColor}
                                      />
                                    </div>
                                  )}

                                  {project.showPromptComparison && project.promptComparison && (
                                    <BetaPromptComparisonCard
                                      comparison={project.promptComparison}
                                      theme={theme}
                                      variant="swiss"
                                    />
                                  )}

                                  <BetaProjectFilesBar project={project} theme={theme} />

                                  {!miniatureMode && (
                                    <div>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setDetailProject(project);
                                        }}
                                        className="no-print inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs font-bold uppercase transition hover:opacity-85"
                                        style={{
                                          borderColor: theme.secondaryColor,
                                          color: theme.secondaryColor,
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
                        </BlurFadeReveal>
                      );
                    })}
                  </StaggerGroup>
                </div>
              </BetaSectionWrapper>
            );
          }

          if (section.type === 'contact') {
            return (
              <BetaConclusionAndFooter
                key={`contact-${idx}`}
                section={section as ContactSection}
                doc={doc.base}
                theme={theme}
                sectionIndex={idx}
                miniatureMode={miniatureMode}
                activeSectionType={activeSectionType}
                onSelectSection={onSelectSection}
              />
            );
          }

          return null;
        })}
      </div>

      {!miniatureMode && (
        <BetaAssignmentDetailModal
          project={detailProject}
          projects={allProjects}
          theme={theme}
          onClose={() => setDetailProject(null)}
          onNavigate={setDetailProject}
        />
      )}
    </div>
  );
}
