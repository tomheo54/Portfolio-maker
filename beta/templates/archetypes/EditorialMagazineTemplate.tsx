'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Eye } from 'lucide-react';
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

export function EditorialMagazineTemplate({
  doc,
  activeSectionType,
  selectedProjectId,
  onSelectSection,
  onSelectProject,
  miniatureMode = false,
}: BetaArchetypeTemplateProps) {
  const { config } = useBetaMotion();
  const [hoveredIndexId, setHoveredIndexId] = useState<string | null>(null);
  const [detailProject, setDetailProject] = useState<ProjectItem | null>(null);

  const theme = useMemo(
    () => ({
      ...doc.base.theme,
      primaryColor: safeCssColor(doc.base.theme.primaryColor, '#326586') ?? '#326586',
      secondaryColor: safeCssColor(doc.base.theme.secondaryColor, '#8B5E3C') ?? '#8B5E3C',
      backgroundColor: safeCssColor(doc.base.theme.backgroundColor, '#F5F2EB') ?? '#F5F2EB',
      surfaceColor: safeCssColor(doc.base.theme.surfaceColor, '#FFFFFF') ?? '#FFFFFF',
      textColor: safeCssColor(doc.base.theme.textColor, '#1C1917') ?? '#1C1917',
    }),
    [doc.base.theme],
  );

  const contactSec = doc.base.sections.find((s): s is ContactSection => s.type === 'contact');
  const projectsSec = doc.base.sections.find((s): s is ProjectsSection => s.type === 'projects');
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
    <div style={rootStyle} className="relative min-h-screen w-full max-w-full min-w-0">
      <BackgroundIllustrationLayer config={bgConfig} primaryColor={theme.primaryColor} />

      <div className="relative z-10 w-full max-w-full min-w-0">
        {doc.base.sections.map((section, idx) => {
          if (section.type === 'hero') {
            const hero = section as HeroSection;
            const hasHeadline = Boolean(hero.headline?.trim());
            const showAvatar = hero.showAvatar !== false;
            const mediaPos =
              hero.mediaPosition ?? (hero.layoutInverted ? 'left' : 'right');
            const courseInfo = contactSec?.courseInfo;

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
                <div className="mx-auto max-w-6xl px-4 pb-10 pt-8 sm:px-6 lg:px-8">
                  {/* Editorial Masthead Bar */}
                  <div
                    className="mb-8 flex flex-wrap items-center justify-between gap-2 border-y py-2.5 text-xs uppercase tracking-[0.2em]"
                    style={{ borderColor: `${theme.textColor}25` }}
                  >
                    <span className="font-semibold">
                      {courseInfo?.institution || 'HỒ SƠ BIÊN TẬP HỌC THUẬT'}
                    </span>
                    <span style={{ color: theme.primaryColor }} className="font-bold">
                      {courseInfo?.courseCode || 'INF2501'} • SỐ XUẤT BẢN 2026
                    </span>
                  </div>

                  <div
                    className={`grid grid-cols-1 items-center gap-10 ${
                      showAvatar && (mediaPos === 'left' || mediaPos === 'right')
                        ? 'lg:grid-cols-12'
                        : ''
                    }`}
                  >
                    <div
                      className={`min-w-0 space-y-5 ${
                        showAvatar && (mediaPos === 'left' || mediaPos === 'right')
                          ? `lg:col-span-7 ${mediaPos === 'left' ? 'lg:order-2' : 'lg:order-1'}`
                          : 'order-1'
                      }`}
                    >
                      {hasHeadline && (
                        <div
                          data-hero-eyebrow=""
                          className="chapter-eyebrow text-xs font-bold uppercase tracking-[0.22em] italic"
                          style={{ color: theme.primaryColor }}
                        >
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
                        className="break-words text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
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
                        className="text-lg italic sm:text-xl"
                        style={{ color: theme.secondaryColor, fontFamily: 'var(--font-heading)' }}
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
                        <div className="flex flex-wrap gap-3 pt-1">
                          {hero.ctaButtons.map((btn, bIdx) => (
                            <a
                              key={`${btn.label}-${bIdx}`}
                              href={safeHref(btn.href)}
                              onClick={(e) => {
                                if (miniatureMode) e.preventDefault();
                                e.stopPropagation();
                              }}
                              className="inline-flex items-center gap-2 rounded-full border px-5 py-2 text-xs font-semibold tracking-wide transition hover:opacity-85 sm:text-sm"
                              style={
                                btn.style === 'primary'
                                  ? {
                                      backgroundColor: theme.primaryColor,
                                      borderColor: theme.primaryColor,
                                      color: '#FFFFFF',
                                    }
                                  : {
                                      borderColor: `${theme.textColor}35`,
                                      color: theme.textColor,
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
                            ? `lg:col-span-5 ${mediaPos === 'left' ? 'lg:order-1' : 'lg:order-2'}`
                            : 'order-2'
                        }`}
                      >
                        <BetaAvatarDisplay
                          url={hero.avatar?.url}
                          alt={hero.fullName}
                          frameStyle={hero.avatar?.frameStyle || 'arch-window'}
                          aspectRatio={hero.avatar?.aspectRatio}
                          theme={theme}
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

            const hoveredProject = visibleProjects.find(
              (p) => p.id === hoveredIndexId,
            );
            const hoveredImg = hoveredProject
              ? safeImgSrc(hoveredProject.media?.[0]?.url)
              : null;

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
                <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
                  <div className="border-b pb-4" style={{ borderColor: `${theme.textColor}22` }}>
                    <div
                      className="text-xs font-bold uppercase tracking-[0.22em]"
                      style={{ color: theme.primaryColor }}
                    >
                      MỤC LỤC CHUYÊN ĐỀ (01–{String(visibleProjects.length).padStart(2, '0')})
                    </div>
                    <h2
                      className="mt-1 break-words text-3xl font-bold sm:text-4xl"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {projSec.title}
                    </h2>
                  </div>

                  {/* Editorial Numbered Index with Hover Thumbnail Preview */}
                  {!miniatureMode && visibleProjects.length > 0 && (
                    <div
                      className="relative grid grid-cols-1 gap-4 rounded-2xl border p-4 sm:p-5 lg:grid-cols-12"
                      style={{
                        backgroundColor: theme.surfaceColor,
                        borderColor: `${theme.textColor}1A`,
                      }}
                    >
                      <div className="lg:col-span-8 divide-y" style={{ borderColor: `${theme.textColor}14` }}>
                        {visibleProjects.map((proj, pIdx) => (
                          <a
                            key={proj.id}
                            href={`#project-item-${pIdx}`}
                            onMouseEnter={() => setHoveredIndexId(proj.id)}
                            onFocus={() => setHoveredIndexId(proj.id)}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between gap-3 py-2.5 text-sm transition hover:opacity-80"
                          >
                            <span className="flex min-w-0 items-baseline gap-3">
                              <span
                                className="font-mono text-xs font-bold"
                                style={{ color: theme.primaryColor }}
                              >
                                ({String(pIdx + 1).padStart(2, '0')})
                              </span>
                              <span className="truncate font-semibold">{proj.title}</span>
                            </span>
                            <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
                          </a>
                        ))}
                      </div>

                      <div className="hidden lg:col-span-4 lg:flex items-center justify-center rounded-xl border p-3" style={{ borderColor: `${theme.textColor}14`, backgroundColor: theme.backgroundColor }}>
                        {hoveredImg ? (
                          <img
                            src={hoveredImg}
                            alt={hoveredProject?.title || ''}
                            className="aspect-[16/10] w-full rounded-lg object-cover"
                          />
                        ) : (
                          <div className="text-center text-xs italic opacity-65 px-3">
                            {hoveredProject
                              ? hoveredProject.title
                              : 'Di chuột qua mục lục để xem nhanh chuyên đề'}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Editorial Magazine Spreads */}
                  <StaggerGroup
                    staggerMs={miniatureMode ? 0 : config.staggerMs}
                    className="space-y-8"
                  >
                    {visibleProjects.map((project, pIdx) => {
                      const { hasMedia } = analyzeProjectMedia(project);
                      const defaultPos = pIdx % 2 === 0 ? 'right' : 'left';
                      const mediaPos =
                        project.mediaPosition ??
                        (project.layoutInverted ? 'left' : defaultPos);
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
                              className={`min-w-0 w-full rounded-2xl border p-6 sm:p-8 ${
                                !hasMedia ? 'no-media lg:col-span-12 w-full' : ''
                              } ${isSelected ? 'ring-2 ring-sky-600 ring-offset-2' : ''}`}
                              style={{
                                borderColor: `${theme.textColor}1E`,
                                backgroundColor: theme.surfaceColor,
                              }}
                            >
                              <div className="mb-5 border-b pb-4" style={{ borderColor: `${theme.textColor}14` }}>
                                <div
                                  className="text-xs font-bold uppercase tracking-[0.2em]"
                                  style={{ color: theme.primaryColor }}
                                >
                                  CHUYÊN ĐỀ {String(pIdx + 1).padStart(2, '0')}
                                  {project.chapterTitle ? ` • ${project.chapterTitle}` : ''}
                                </div>
                                <h3
                                  className="mt-1 break-words text-2xl font-bold sm:text-3xl"
                                  style={{ fontFamily: 'var(--font-heading)' }}
                                >
                                  {project.title}
                                </h3>
                              </div>

                              <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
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
                                    <p className="w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm italic leading-relaxed opacity-85">
                                      {project.assignmentBrief}
                                    </p>
                                  )}

                                  <p
                                    className={`w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed sm:text-base ${
                                      !hasMedia && !project.assignmentBrief
                                        ? 'beta-editorial-dropcap'
                                        : ''
                                    }`}
                                  >
                                    {project.summary}
                                  </p>

                                  {project.keyTakeaways.some((t) => t.trim()) && (
                                    <BetaBulletList
                                      items={project.keyTakeaways}
                                      shape={project.takeawayBulletShape ?? 'none'}
                                      accentColor={theme.primaryColor}
                                      textColor={theme.textColor}
                                    />
                                  )}

                                  {project.showPromptComparison && project.promptComparison && (
                                    <BetaPromptComparisonCard
                                      comparison={project.promptComparison}
                                      theme={theme}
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
                                        className="no-print inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition hover:opacity-85"
                                        style={{
                                          borderColor: `${theme.primaryColor}45`,
                                          color: theme.primaryColor,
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
