'use client';

import React, { useMemo, useState } from 'react';
import { FileText, FolderOpen } from 'lucide-react';
import type {
  AboutSection,
  BetaPortfolioDocument,
  ContactSection,
  EducationSection,
  ExperienceSection,
  HeroSection,
  PortfolioSection,
  ProjectItem,
  ProjectsSection,
  SkillsSection,
} from '@beta/core/types';
import { BlurFadeReveal, StaggerGroup, useBetaMotion } from '@beta/effects';
import { BackgroundIllustrationLayer } from '@/components/visual-primitives/BackgroundIllustrationLayer';
import { BetaAssignmentDetailModal } from '../shared/BetaAssignmentDetailModal';
import {
  BetaAboutBlock,
  BetaAvatarDisplay,
  BetaConclusionAndFooter,
  BetaEducationBlock,
  BetaExperienceBlock,
  BetaHeroEditableText,
  BetaProjectCard,
  BetaSectionWrapper,
  BetaSkillsBlock,
} from '../shared/BetaSectionBlocks';
import { getBetaFontStack } from '../shared/fonts';
import { safeCssColor, safeHref, safeImgSrc } from '../shared/sanitize';

export interface BetaArchetypeTemplateProps {
  doc: BetaPortfolioDocument;
  activeSectionType?: string | null;
  selectedProjectId?: string | null;
  onSelectSection?: (type: PortfolioSection['type'], index?: number) => void;
  onSelectProject?: (projectId: string) => void;
  previewMode?: boolean;
  miniatureMode?: boolean;
}

export function AssignmentDossierTemplate({
  doc,
  activeSectionType,
  selectedProjectId,
  onSelectSection,
  onSelectProject,
  miniatureMode = false,
}: BetaArchetypeTemplateProps) {
  const { config } = useBetaMotion();
  const [detailProject, setDetailProject] = useState<ProjectItem | null>(null);

  const theme = useMemo(
    () => ({
      ...doc.base.theme,
      primaryColor: safeCssColor(doc.base.theme.primaryColor, '#7B4B2A') ?? '#7B4B2A',
      secondaryColor: safeCssColor(doc.base.theme.secondaryColor, '#B45309') ?? '#B45309',
      backgroundColor: safeCssColor(doc.base.theme.backgroundColor, '#FAF6F0') ?? '#FAF6F0',
      surfaceColor: safeCssColor(doc.base.theme.surfaceColor, '#FFFFFF') ?? '#FFFFFF',
      textColor: safeCssColor(doc.base.theme.textColor, '#29201B') ?? '#29201B',
    }),
    [doc.base.theme],
  );

  const contactSec = doc.base.sections.find(
    (s): s is ContactSection => s.type === 'contact',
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
      className="beta-dossier-paper relative min-h-screen w-full max-w-full min-w-0"
    >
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
                <div className="mx-auto max-w-6xl px-4 pb-8 pt-10 sm:px-6 lg:px-8">
                  {/* Dossier folder top tab bar */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      className="inline-flex items-center gap-2 rounded-t-xl border border-b-0 px-4 py-2 text-xs font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor: theme.surfaceColor,
                        borderColor: `${theme.primaryColor}35`,
                        color: theme.primaryColor,
                      }}
                    >
                      <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hồ sơ Bài tập • {courseInfo?.courseCode || 'INF2501'}</span>
                    </div>
                    {hasHeadline && (
                      <div
                        data-hero-eyebrow=""
                        className="chapter-eyebrow inline-flex max-w-full items-center rounded-t-xl border border-b-0 px-3 py-2 text-xs font-semibold"
                        style={{
                          backgroundColor: `${theme.primaryColor}10`,
                          borderColor: `${theme.primaryColor}25`,
                          color: theme.primaryColor,
                        }}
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
                  </div>

                  <div
                    className="rounded-b-2xl rounded-tr-2xl border p-6 shadow-sm sm:p-8"
                    style={{
                      backgroundColor: theme.surfaceColor,
                      borderColor: `${theme.primaryColor}35`,
                    }}
                  >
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
                            : 'order-1'
                        }`}
                      >
                        <h1
                          className="break-words text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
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
                          className="text-base font-semibold sm:text-lg"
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

                        {hero.quickTags.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {hero.quickTags.map((tag, tIdx) => (
                              <span
                                key={`${tag}-${tIdx}`}
                                className="rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium"
                                style={{
                                  borderColor: `${theme.primaryColor}30`,
                                  backgroundColor: `${theme.primaryColor}0A`,
                                }}
                              >
                                <BetaHeroEditableText
                                  section={hero}
                                  sectionIndex={idx}
                                  field="quickTag"
                                  itemIndex={tIdx}
                                  value={tag}
                                  ariaLabel={`Thẻ mở đầu ${tIdx + 1}`}
                                  testId={`beta-inline-edit-hero-tag-${tIdx}`}
                                />
                              </span>
                            ))}
                          </div>
                        )}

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
                                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold transition hover:opacity-90 sm:text-sm"
                                style={
                                  btn.style === 'primary'
                                    ? {
                                        backgroundColor: theme.primaryColor,
                                        borderColor: theme.primaryColor,
                                        color: '#FFFFFF',
                                      }
                                    : {
                                        borderColor: `${theme.primaryColor}45`,
                                        color: theme.primaryColor,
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
                          <div
                            className="mx-auto max-w-[300px] rounded-2xl border p-3 shadow-sm"
                            style={{
                              borderColor: `${theme.primaryColor}30`,
                              backgroundColor: theme.backgroundColor,
                            }}
                          >
                            <BetaAvatarDisplay
                              url={hero.avatar?.url}
                              alt={hero.fullName}
                              frameStyle={hero.avatar?.frameStyle}
                              aspectRatio={hero.avatar?.aspectRatio}
                              theme={theme}
                            />
                            {(courseInfo?.studentId || courseInfo?.courseCode) && (
                              <div className="mt-3 flex items-center justify-between border-t pt-2 font-mono text-[11px] opacity-80" style={{ borderColor: `${theme.primaryColor}25` }}>
                                <span>{courseInfo.courseCode || 'INF2501'}</span>
                                {courseInfo.studentId && <span>ID: {courseInfo.studentId}</span>}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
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
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <div
                        className="font-mono text-xs font-bold uppercase tracking-widest"
                        style={{ color: theme.primaryColor }}
                      >
                        DOSSIER INDEX // {visibleProjects.length} TÀI LIỆU
                      </div>
                      <h2
                        className="mt-1 break-words text-2xl font-bold sm:text-3xl"
                        style={{ fontFamily: 'var(--font-heading)' }}
                      >
                        {projSec.title}
                      </h2>
                    </div>

                    {!miniatureMode && visibleProjects.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {visibleProjects.map((p, pIdx) => (
                          <a
                            key={p.id}
                            href={`#project-item-${pIdx}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-t-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition hover:opacity-85"
                            style={{
                              borderColor: `${theme.primaryColor}35`,
                              backgroundColor: theme.surfaceColor,
                              color: theme.primaryColor,
                            }}
                          >
                            <FileText className="h-3 w-3" aria-hidden="true" />
                            <span>{String(pIdx + 1).padStart(2, '0')}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <StaggerGroup
                    staggerMs={miniatureMode ? 0 : config.staggerMs}
                    className="space-y-6"
                  >
                    {visibleProjects.map((project, pIdx) => (
                      <BlurFadeReveal
                        key={project.id}
                        revealStyle={miniatureMode ? 'none' : undefined}
                        className="min-w-0"
                      >
                        <div className="min-w-0">
                          <div className="ml-4 inline-flex items-center gap-2 rounded-t-lg border border-b-0 px-3 py-1 font-mono text-[11px] font-bold"
                            style={{
                              borderColor: `${theme.primaryColor}35`,
                              backgroundColor: theme.surfaceColor,
                              color: theme.primaryColor,
                            }}
                          >
                            <span>FILE #{String(pIdx + 1).padStart(2, '0')}</span>
                            {project.sourceDocxFileName && (
                              <span className="max-w-[180px] truncate opacity-75">
                                • {project.sourceDocxFileName}
                              </span>
                            )}
                          </div>
                          <BetaProjectCard
                            project={project}
                            index={pIdx}
                            theme={theme}
                            variant="dossier"
                            miniatureMode={miniatureMode}
                            selectedProjectId={selectedProjectId}
                            onSelectProject={onSelectProject}
                            onOpenDetail={setDetailProject}
                          />
                        </div>
                      </BlurFadeReveal>
                    ))}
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
