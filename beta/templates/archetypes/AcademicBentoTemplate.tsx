'use client';

import React, { useMemo, useState } from 'react';
import { BookOpen, FileText, Layers, Sparkles, Target } from 'lucide-react';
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
import { analyzeProjectMedia } from '../shared/BetaMediaRenderer';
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
import { safeCssColor, safeDocxHref, safeHref, safeImgSrc } from '../shared/sanitize';
import type { BetaArchetypeTemplateProps } from './AssignmentDossierTemplate';

export function AcademicBentoTemplate({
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
      primaryColor: safeCssColor(doc.base.theme.primaryColor, '#4F46E5') ?? '#4F46E5',
      secondaryColor: safeCssColor(doc.base.theme.secondaryColor, '#0EA5E9') ?? '#0EA5E9',
      backgroundColor: safeCssColor(doc.base.theme.backgroundColor, '#F4F5FA') ?? '#F4F5FA',
      surfaceColor: safeCssColor(doc.base.theme.surfaceColor, '#FFFFFF') ?? '#FFFFFF',
      textColor: safeCssColor(doc.base.theme.textColor, '#18181B') ?? '#18181B',
    }),
    [doc.base.theme],
  );

  const aboutSec = doc.base.sections.find((s): s is AboutSection => s.type === 'about');
  const skillsSec = doc.base.sections.find((s): s is SkillsSection => s.type === 'skills');
  const contactSec = doc.base.sections.find((s): s is ContactSection => s.type === 'contact');
  const projectsSec = doc.base.sections.find((s): s is ProjectsSection => s.type === 'projects');

  const allProjects = useMemo(() => {
    const list = projectsSec?.projects ?? [];
    return miniatureMode ? list.slice(0, 2) : list;
  }, [projectsSec, miniatureMode]);

  const docxCount = useMemo(
    () =>
      (projectsSec?.projects ?? []).filter((p) => Boolean(safeDocxHref(p.docxUrl)))
        .length,
    [projectsSec],
  );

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
            const courseInfo = contactSec?.courseInfo;
            const learningGoals =
              aboutSec?.learningGoals || doc.base.profileOwner?.learningGoals;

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
                <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Bento Tile 1: Main Identity */}
                    <div
                      data-beta-card=""
                      className={`min-w-0 rounded-3xl border p-6 shadow-xs sm:p-8 space-y-4 ${
                        showAvatar ? 'lg:col-span-7' : 'lg:col-span-12'
                      }`}
                      style={{
                        backgroundColor: theme.surfaceColor,
                        borderColor: `${theme.primaryColor}25`,
                      }}
                    >
                      {hasHeadline && (
                        <div
                          data-hero-eyebrow=""
                          className="chapter-eyebrow inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider"
                          style={{
                            backgroundColor: `${theme.primaryColor}14`,
                            color: theme.primaryColor,
                          }}
                        >
                          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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
                              className="rounded-xl border px-2.5 py-1 text-xs font-medium"
                              style={{
                                borderColor: `${theme.primaryColor}25`,
                                backgroundColor: theme.backgroundColor,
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
                        <div className="flex flex-wrap gap-3 pt-1">
                          {hero.ctaButtons.map((btn, bIdx) => (
                            <a
                              key={`${btn.label}-${bIdx}`}
                              href={safeHref(btn.href)}
                              onClick={(e) => {
                                if (miniatureMode) e.preventDefault();
                                e.stopPropagation();
                              }}
                              className="inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold transition hover:opacity-90 sm:text-sm"
                              style={
                                btn.style === 'primary'
                                  ? {
                                      backgroundColor: theme.primaryColor,
                                      borderColor: theme.primaryColor,
                                      color: '#FFFFFF',
                                    }
                                  : {
                                      backgroundColor: theme.backgroundColor,
                                      borderColor: `${theme.primaryColor}35`,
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

                    {/* Bento Tile 2: Portrait + Course INF2501 Badge */}
                    {showAvatar && (
                      <div
                        data-beta-card=""
                        className="min-w-0 lg:col-span-5 flex flex-col justify-between gap-4 rounded-3xl border p-5 shadow-xs"
                        style={{
                          backgroundColor: theme.surfaceColor,
                          borderColor: `${theme.primaryColor}25`,
                        }}
                      >
                        <BetaAvatarDisplay
                          url={hero.avatar?.url}
                          alt={hero.fullName}
                          frameStyle={hero.avatar?.frameStyle || 'rounded-rect'}
                          aspectRatio={hero.avatar?.aspectRatio}
                          theme={theme}
                        />

                        <div
                          className="rounded-2xl border p-3.5 text-xs space-y-1"
                          style={{
                            backgroundColor: `${theme.primaryColor}0A`,
                            borderColor: `${theme.primaryColor}22`,
                          }}
                        >
                          <div
                            className="font-mono font-bold uppercase tracking-wider"
                            style={{ color: theme.primaryColor }}
                          >
                            {courseInfo?.courseCode || 'INF2501'}
                          </div>
                          <div className="font-semibold">
                            {courseInfo?.courseName ||
                              'Nhập môn Công nghệ số và ứng dụng AI'}
                          </div>
                          {courseInfo?.instructorName && (
                            <div className="opacity-75">
                              GVHD: {courseInfo.instructorName}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Bento Tile 3: Quick Stats Strip (real document metrics) */}
                    <div className="lg:col-span-12 grid grid-cols-2 gap-4 md:grid-cols-4">
                      <div
                        data-beta-card=""
                        className="rounded-2xl border p-4"
                        style={{
                          backgroundColor: theme.surfaceColor,
                          borderColor: `${theme.primaryColor}22`,
                        }}
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold opacity-70">
                          <BookOpen className="h-3.5 w-3.5" style={{ color: theme.primaryColor }} aria-hidden="true" />
                          <span>Tổng bài tập</span>
                        </div>
                        <div className="mt-1 text-2xl font-extrabold" style={{ color: theme.primaryColor }}>
                          {projectsSec?.projects.length ?? 0}
                        </div>
                      </div>

                      <div
                        data-beta-card=""
                        className="rounded-2xl border p-4"
                        style={{
                          backgroundColor: theme.surfaceColor,
                          borderColor: `${theme.primaryColor}22`,
                        }}
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold opacity-70">
                          <Layers className="h-3.5 w-3.5" style={{ color: theme.secondaryColor }} aria-hidden="true" />
                          <span>Nhóm kỹ năng</span>
                        </div>
                        <div className="mt-1 text-2xl font-extrabold" style={{ color: theme.secondaryColor }}>
                          {skillsSec?.categories.length ?? 0}
                        </div>
                      </div>

                      <div
                        data-beta-card=""
                        className="rounded-2xl border p-4"
                        style={{
                          backgroundColor: theme.surfaceColor,
                          borderColor: `${theme.primaryColor}22`,
                        }}
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold opacity-70">
                          <FileText className="h-3.5 w-3.5" style={{ color: theme.primaryColor }} aria-hidden="true" />
                          <span>Minh chứng DOCX</span>
                        </div>
                        <div className="mt-1 text-2xl font-extrabold" style={{ color: theme.primaryColor }}>
                          {docxCount}
                        </div>
                      </div>

                      <div
                        data-beta-card=""
                        className="rounded-2xl border p-4"
                        style={{
                          backgroundColor: theme.surfaceColor,
                          borderColor: `${theme.primaryColor}22`,
                        }}
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold opacity-70">
                          <Target className="h-3.5 w-3.5" style={{ color: theme.secondaryColor }} aria-hidden="true" />
                          <span>Mục tiêu học phần</span>
                        </div>
                        <div className="mt-1 truncate text-xs font-semibold leading-snug opacity-90">
                          {learningGoals || 'Năng lực số & Ứng dụng AI'}
                        </div>
                      </div>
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
                  <div>
                    <div
                      className="text-xs font-bold uppercase tracking-[0.2em]"
                      style={{ color: theme.primaryColor }}
                    >
                      BENTO MODULES // BÀI TẬP THỰC HÀNH
                    </div>
                    <h2
                      className="mt-1 break-words text-2xl font-bold sm:text-3xl"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {projSec.title}
                    </h2>
                  </div>

                  <StaggerGroup
                    staggerMs={miniatureMode ? 0 : config.staggerMs}
                    className="grid grid-cols-1 gap-5 md:grid-cols-2"
                  >
                    {visibleProjects.map((project, pIdx) => {
                      const { hasMedia } = analyzeProjectMedia(project);
                      const shouldSpanFull =
                        !hasMedia ||
                        (visibleProjects.length % 2 === 1 && pIdx === 0);

                      return (
                        <BlurFadeReveal
                          key={project.id}
                          revealStyle={miniatureMode ? 'none' : undefined}
                          className={`min-w-0 ${shouldSpanFull ? 'md:col-span-2' : ''}`}
                        >
                          <BetaProjectCard
                            project={project}
                            index={pIdx}
                            theme={theme}
                            variant="bento"
                            miniatureMode={miniatureMode}
                            selectedProjectId={selectedProjectId}
                            onSelectProject={onSelectProject}
                            onOpenDetail={setDetailProject}
                          />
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
