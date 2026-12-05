'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Paperclip } from 'lucide-react';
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
import {
  BlurFadeReveal,
  HorizontalScrollStrip,
  StaggerGroup,
  useBetaMotion,
} from '@beta/effects';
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

export function StudyScrapbookTemplate({
  doc,
  activeSectionType,
  selectedProjectId,
  onSelectSection,
  onSelectProject,
  miniatureMode = false,
}: BetaArchetypeTemplateProps) {
  const { config } = useBetaMotion();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [detailProject, setDetailProject] = useState<ProjectItem | null>(null);

  const theme = useMemo(
    () => ({
      ...doc.base.theme,
      primaryColor: safeCssColor(doc.base.theme.primaryColor, '#D95D39') ?? '#D95D39',
      secondaryColor: safeCssColor(doc.base.theme.secondaryColor, '#2563EB') ?? '#2563EB',
      backgroundColor: safeCssColor(doc.base.theme.backgroundColor, '#FFFDF7') ?? '#FFFDF7',
      surfaceColor: safeCssColor(doc.base.theme.surfaceColor, '#FFFFFF') ?? '#FFFFFF',
      textColor: safeCssColor(doc.base.theme.textColor, '#1F2937') ?? '#1F2937',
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

  const categories = useMemo(() => {
    const set = new Set<string>();
    allProjects.forEach((p) => {
      if (p.category?.trim()) set.add(p.category.trim());
      (doc.assignmentTags?.[p.id] ?? []).forEach((tag) => {
        if (tag.trim()) set.add(tag.trim());
      });
    });
    return Array.from(set);
  }, [allProjects, doc.assignmentTags]);

  useEffect(() => {
    if (selectedCategory !== 'all' && !categories.includes(selectedCategory)) {
      setSelectedCategory('all');
    }
  }, [selectedCategory, categories]);

  const activeCategory =
    selectedCategory === 'all' || categories.includes(selectedCategory)
      ? selectedCategory
      : 'all';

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
      className="beta-scrapbook-grid-bg relative min-h-screen w-full max-w-full min-w-0"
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
                      {hasHeadline && (
                        <div
                          data-hero-eyebrow=""
                          className="chapter-eyebrow inline-flex max-w-full items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-bold uppercase tracking-wider shadow-xs"
                          style={{
                            borderColor: `${theme.primaryColor}45`,
                            backgroundColor: '#FEF3C7',
                            color: '#92400E',
                          }}
                        >
                          <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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
                        className="break-words text-3xl font-extrabold tracking-tight sm:text-5xl"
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
                              className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold shadow-xs"
                              style={{
                                borderColor: `${theme.secondaryColor}35`,
                                backgroundColor: '#EFF6FF',
                                color: '#1E40AF',
                              }}
                            >
                              <Paperclip className="h-3 w-3" aria-hidden="true" />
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
                              className="inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-bold transition hover:opacity-90 sm:text-sm"
                              style={
                                btn.style === 'primary'
                                  ? {
                                      backgroundColor: theme.primaryColor,
                                      borderColor: theme.primaryColor,
                                      color: '#FFFFFF',
                                    }
                                  : {
                                      backgroundColor: theme.surfaceColor,
                                      borderColor: theme.textColor,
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
                        className={`min-w-0 px-2 ${
                          mediaPos === 'left' || mediaPos === 'right'
                            ? `lg:col-span-5 ${mediaPos === 'left' ? 'lg:order-1' : 'lg:order-2'}`
                            : 'order-2'
                        }`}
                      >
                        <div className="relative mx-auto max-w-[300px] rotate-1 rounded-sm border bg-white p-3 pb-7 shadow-md">
                          <div
                            className="mx-auto -mt-5 mb-2 h-5 w-20 -rotate-2 rounded-xs bg-amber-200/80 shadow-xs"
                            aria-hidden="true"
                          />
                          <BetaAvatarDisplay
                            url={hero.avatar?.url}
                            alt={hero.fullName}
                            frameStyle="none"
                            aspectRatio={hero.avatar?.aspectRatio}
                            theme={theme}
                          />
                          <div className="mt-2 text-center text-xs font-semibold italic opacity-75">
                            {hero.fullName}
                          </div>
                        </div>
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
            const visibleProjects = allProjects.filter((p) => {
              if (activeCategory === 'all') return true;
              const tags = doc.assignmentTags?.[p.id] ?? [];
              return p.category === activeCategory || tags.includes(activeCategory);
            });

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
                  <div className="space-y-3">
                    <div
                      className="text-xs font-bold uppercase tracking-[0.2em]"
                      style={{ color: theme.primaryColor }}
                    >
                      SCRAPBOOK // GHI CHÚ BÀI TẬP
                    </div>
                    <h2
                      className="break-words text-2xl font-bold sm:text-3xl"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {projSec.title}
                    </h2>

                    {categories.length > 0 && (
                      <HorizontalScrollStrip
                        ariaLabel="Lọc bài tập theo chủ đề"
                        showControls={!miniatureMode && config.enableHswControls}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCategory('all');
                          }}
                          aria-pressed={activeCategory === 'all'}
                          className="rounded-full border px-3.5 py-1.5 text-xs font-bold transition"
                          style={
                            activeCategory === 'all'
                              ? {
                                  backgroundColor: theme.primaryColor,
                                  borderColor: theme.primaryColor,
                                  color: '#FFFFFF',
                                }
                              : {
                                  backgroundColor: theme.surfaceColor,
                                  borderColor: `${theme.primaryColor}35`,
                                  color: theme.textColor,
                                }
                          }
                        >
                          Tất cả ({allProjects.length})
                        </button>
                        {categories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCategory(cat);
                            }}
                            aria-pressed={activeCategory === cat}
                            className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
                            style={
                              activeCategory === cat
                                ? {
                                    backgroundColor: theme.primaryColor,
                                    borderColor: theme.primaryColor,
                                    color: '#FFFFFF',
                                  }
                                : {
                                    backgroundColor: theme.surfaceColor,
                                    borderColor: `${theme.primaryColor}35`,
                                    color: theme.textColor,
                                  }
                            }
                          >
                            {cat}
                          </button>
                        ))}
                      </HorizontalScrollStrip>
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
                        <div className="relative min-w-0 pt-2">
                          <div
                            className="mx-auto -mb-2 h-4 w-24 rounded-xs bg-amber-200/80 shadow-xs"
                            aria-hidden="true"
                          />
                          <BetaProjectCard
                            project={project}
                            index={pIdx}
                            theme={theme}
                            variant="scrapbook"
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
