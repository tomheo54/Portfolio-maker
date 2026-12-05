'use client';

import React, { useMemo, useState } from 'react';
import { Moon, Printer, Sun } from 'lucide-react';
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
import type { BetaArchetypeTemplateProps } from './AssignmentDossierTemplate';

export function AcademicPrintCvTemplate({
  doc,
  activeSectionType,
  selectedProjectId,
  onSelectSection,
  onSelectProject,
  miniatureMode = false,
}: BetaArchetypeTemplateProps) {
  const { config } = useBetaMotion();
  const [readerTheme, setReaderTheme] = useState<'light' | 'dark'>('light');
  const [detailProject, setDetailProject] = useState<ProjectItem | null>(null);

  const isDarkReader = !miniatureMode && readerTheme === 'dark';

  const theme = useMemo(() => {
    if (isDarkReader) {
      return {
        ...doc.base.theme,
        primaryColor: '#93C5FD',
        secondaryColor: '#CBD5E1',
        backgroundColor: '#0F172A',
        surfaceColor: '#1E293B',
        textColor: '#F8FAFC',
      };
    }
    return {
      ...doc.base.theme,
      primaryColor: safeCssColor(doc.base.theme.primaryColor, '#1A1264') ?? '#1A1264',
      secondaryColor: safeCssColor(doc.base.theme.secondaryColor, '#475569') ?? '#475569',
      backgroundColor: safeCssColor(doc.base.theme.backgroundColor, '#FFFFFF') ?? '#FFFFFF',
      surfaceColor: safeCssColor(doc.base.theme.surfaceColor, '#F8FAFC') ?? '#F8FAFC',
      textColor: safeCssColor(doc.base.theme.textColor, '#0F172A') ?? '#0F172A',
    };
  }, [doc.base.theme, isDarkReader]);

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
    <div
      style={rootStyle}
      className="beta-print-cv-root relative min-h-screen w-full max-w-full min-w-0 transition-colors"
    >
      <BackgroundIllustrationLayer config={bgConfig} primaryColor={theme.primaryColor} />

      {!miniatureMode && (
        <div className="no-print mx-auto flex max-w-6xl items-center justify-end gap-2 px-4 pt-4 sm:px-6 lg:px-8 relative z-20">
          <button
            type="button"
            data-testid="print-cv-theme-toggle"
            aria-pressed={isDarkReader}
            onClick={(e) => {
              e.stopPropagation();
              setReaderTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition hover:opacity-85"
            style={{
              borderColor: `${theme.primaryColor}40`,
              backgroundColor: theme.surfaceColor,
              color: theme.textColor,
            }}
          >
            {isDarkReader ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Chế độ sáng</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Chế độ đọc tối</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (typeof window !== 'undefined' && typeof window.print === 'function') {
                window.print();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
            style={{
              backgroundColor: theme.primaryColor,
              borderColor: theme.primaryColor,
            }}
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>In A4 / PDF</span>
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
                <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                  <div
                    data-beta-surface="true"
                    className="grid grid-cols-1 gap-8 rounded-2xl border p-6 sm:p-8 lg:grid-cols-12"
                    style={{
                      backgroundColor: theme.surfaceColor,
                      borderColor: `${theme.primaryColor}28`,
                    }}
                  >
                    {/* Left 4-col CV Rail */}
                    <div
                      className={`min-w-0 space-y-4 ${
                        mediaPos === 'right' ? 'lg:col-span-4 lg:order-2' : 'lg:col-span-4 lg:order-1'
                      }`}
                    >
                      {showAvatar && (
                        <BetaAvatarDisplay
                          url={hero.avatar?.url}
                          alt={hero.fullName}
                          frameStyle="rounded-rect"
                          aspectRatio={hero.avatar?.aspectRatio}
                          theme={theme}
                        />
                      )}

                      <div
                        className="rounded-xl border p-3.5 text-xs space-y-1"
                        style={{ borderColor: `${theme.primaryColor}25` }}
                      >
                        <div
                          className="font-bold uppercase tracking-wider"
                          style={{ color: theme.primaryColor }}
                        >
                          Hồ sơ học phần
                        </div>
                        <div className="font-semibold">
                          {courseInfo?.courseCode || 'INF2501'} —{' '}
                          {courseInfo?.courseName || 'Công nghệ số & AI'}
                        </div>
                        {courseInfo?.studentId && <div>MSSV: {courseInfo.studentId}</div>}
                        {courseInfo?.studentClass && <div>Lớp: {courseInfo.studentClass}</div>}
                        {courseInfo?.instructorName && (
                          <div>GVHD: {courseInfo.instructorName}</div>
                        )}
                        {courseInfo?.institution && <div>{courseInfo.institution}</div>}
                      </div>
                    </div>

                    {/* Right 8-col CV Header */}
                    <div
                      className={`min-w-0 space-y-4 ${
                        mediaPos === 'right' ? 'lg:col-span-8 lg:order-1' : 'lg:col-span-8 lg:order-2'
                      }`}
                    >
                      {hasHeadline && (
                        <div
                          data-hero-eyebrow=""
                          className="chapter-eyebrow text-xs font-bold uppercase tracking-[0.2em]"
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
                        className="break-words text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl"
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
                              className="rounded-md border px-2.5 py-1 text-xs font-medium"
                              style={{ borderColor: `${theme.primaryColor}30` }}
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
                        <div className="no-print flex flex-wrap gap-3 pt-1">
                          {hero.ctaButtons.map((btn, bIdx) => (
                            <a
                              key={`${btn.label}-${bIdx}`}
                              href={safeHref(btn.href)}
                              onClick={(e) => {
                                if (miniatureMode) e.preventDefault();
                                e.stopPropagation();
                              }}
                              className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold transition hover:opacity-90"
                              style={
                                btn.style === 'primary'
                                  ? {
                                      backgroundColor: theme.primaryColor,
                                      borderColor: theme.primaryColor,
                                      color: isDarkReader ? '#0F172A' : '#FFFFFF',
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
                <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
                  <div className="border-b-2 pb-3" style={{ borderColor: theme.primaryColor }}>
                    <div
                      className="text-xs font-bold uppercase tracking-[0.2em]"
                      style={{ color: theme.primaryColor }}
                    >
                      CURRICULUM VITAE // BÀI TẬP & MINH CHỨNG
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
                    className="space-y-5"
                  >
                    {visibleProjects.map((project, pIdx) => (
                      <BlurFadeReveal
                        key={project.id}
                        revealStyle={miniatureMode ? 'none' : undefined}
                        className="min-w-0"
                      >
                        <BetaProjectCard
                          project={project}
                          index={pIdx}
                          theme={theme}
                          variant="cv"
                          miniatureMode={miniatureMode}
                          selectedProjectId={selectedProjectId}
                          onSelectProject={onSelectProject}
                          onOpenDetail={setDetailProject}
                        />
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
