'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
} from 'lucide-react';
import * as m from 'motion/react-m';
import { useReducedMotion } from 'motion/react';
import type {
  AboutSection,
  ContactSection,
  EducationSection,
  HeroSection,
  PortfolioSection,
  ProjectItem,
  SkillsSection,
} from '@/schema/portfolio.schema';
import {
  AvatarFrame,
  DecorationLayer,
  MediaFrame,
} from '@/components/visual-primitives';
import { BackgroundIllustrationLayer } from '@/components/visual-primitives/BackgroundIllustrationLayer';
import { VisualEffectsLayer } from '@/components/visual-primitives/VisualEffectsLayer';
import { MotionPreferenceProvider } from '@/components/motion/MotionPreferenceProvider';
import {
  AtelierReveal,
  AtelierStagger,
  AtelierStaggerItem,
  findNearestScrollContainer,
} from '@/components/motion/AtelierMotionPrimitives';
import { AssignmentDetailModal } from '@/templates/blocks/AssignmentDetailModal';
import { getVisibleSkillCategories } from '@/templates/blocks/skills-visibility';
import type { ArchetypeTemplateProps } from './TemplateShell';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { TemplateInlineEdit } from './TemplateInlineEdit';

const palette = {
  ink: '#0B0908',
  ember: '#1D120D',
  washi: '#E8DFCC',
  ash: '#B9AD98',
  vermilion: '#C2311F',
  lacquer: '#6E140E',
  gold: '#C9A456',
  goldLight: '#ECD49A',
};

const daiji = ['壱', '弐', '参', '肆', '伍', '陸', '漆', '捌', '玖', '拾'];
const ease = [0.22, 1, 0.36, 1] as const;

const navItems = [
  { id: 'about', kanji: '私', label: 'Giới thiệu', type: 'about' },
  { id: 'skills', kanji: '道具', label: 'Kỹ năng', type: 'skills' },
  { id: 'education', kanji: '旅路', label: 'Học vấn', type: 'education' },
  { id: 'projects', kanji: '目次', label: 'Bài tập', type: 'projects' },
] as const;

type AtelierNavId = (typeof navItems)[number]['id'] | 'contact';

type ProjectEntry = {
  project: ProjectItem;
  sectionIndex: number;
  projectIndex: number;
};

type TimelineEntry = {
  kind: 'education' | 'experience';
  period?: string;
  title: string;
  subtitle: string;
  description?: string;
  detail?: string;
  sourceIndex: number;
  itemIndex: number;
};

function sanitizeHref(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  if (value.startsWith('#')) return value;
  if (value.startsWith('/') && !value.startsWith('//')) return value;

  try {
    const parsed = new URL(value);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol)
      ? value
      : undefined;
  } catch {
    return undefined;
  }
}

function sanitizeImageUrl(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  if (/^data:image\/[a-z0-9.+-]+(?:;|,)/i.test(value)) return value;

  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? value
      : undefined;
  } catch {
    return undefined;
  }
}

function getDaiji(index: number): string {
  if (index < daiji.length) return daiji[index];
  return `拾${daiji[(index - daiji.length) % daiji.length]}`;
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}

export function StudioAtelierTemplate(props: ArchetypeTemplateProps) {
  return (
    <MotionPreferenceProvider>
      <StudioAtelierCanvas {...props} />
    </MotionPreferenceProvider>
  );
}

function StudioAtelierCanvas({
  document: doc,
  editable = false,
  activeSectionIndex = null,
  onSelectSection,
  onRegenerateProjectImage,
  onSwitchProjectImageSource,
  generatingProjectId,
}: ArchetypeTemplateProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [modalProjects, setModalProjects] = useState<ProjectItem[]>([]);
  const [selectedProjectIndex, setSelectedProjectIndex] = useState(0);
  const [activeNavId, setActiveNavId] = useState<AtelierNavId>('about');
  const [scrollRoot, setScrollRoot] = useState<HTMLElement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const updateSection = usePortfolioStore((state) => state.updateSection);
  const updateProject = usePortfolioStore((state) => state.updateProject);
  const { theme, sections, profileOwner } = doc;

  const heroSections = sections.filter(
    (section): section is HeroSection => section.type === 'hero',
  );
  const aboutSections = sections.filter(
    (section): section is AboutSection => section.type === 'about',
  );
  const skillsSections = sections.filter(
    (section): section is SkillsSection => section.type === 'skills',
  );
  const educationSections = sections.filter(
    (section): section is EducationSection => section.type === 'education',
  );
  const contactSection = sections.find(
    (section): section is ContactSection => section.type === 'contact',
  );
  const heroSection = heroSections[0];
  const aboutSection = aboutSections[0];

  const displayName =
    heroSection?.fullName ||
    profileOwner?.fullName ||
    doc.seo?.title ||
    'Portfolio học tập';
  const monogram =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((name) => Array.from(name)[0])
      .join('')
      .toUpperCase() || 'P';
  const courseLabel =
    heroSection?.roleTitle || profileOwner?.roleTitle || 'Hồ sơ học tập & sản phẩm số';
  const avatarUrl = sanitizeImageUrl(
    heroSection?.avatar?.url || profileOwner?.avatarUrl,
  );
  const avatar = {
    ...heroSection?.avatar,
    url: avatarUrl,
    frameStyle: heroSection?.avatar?.frameStyle || 'arch-window',
    aspectRatio: heroSection?.avatar?.aspectRatio || '3/4',
  };
  const biography =
    aboutSection?.biography?.trim() || heroSection?.shortBio?.trim() || '';
  const highlights = aboutSections.flatMap((section) => section.highlights ?? []);
  const highlightValue = (pattern: RegExp) =>
    highlights.find((item) => pattern.test(item.label))?.value?.trim();

  const skillRows = useMemo(
    () =>
      skillsSections.flatMap((section, sectionIndex) =>
        getVisibleSkillCategories(section).flatMap(({ category, index }) =>
          category.skills.map((skill) => ({
            name: skill.name,
            level: skill.level,
            category: category.name,
            key: `${sectionIndex}-${index}-${skill.name}`,
          })),
        ),
      ),
    [skillsSections],
  );

  const projectEntries = useMemo(
    () =>
      sections.flatMap((section, sectionIndex) =>
        section.type === 'projects'
          ? section.projects.map((project, projectIndex) => ({
              project,
              sectionIndex,
              projectIndex,
            }))
          : [],
      ),
    [sections],
  );
  const allProjects = useMemo(
    () => projectEntries.map((entry) => entry.project),
    [projectEntries],
  );

  const timeline = useMemo<TimelineEntry[]>(
    () =>
      sections.flatMap<TimelineEntry>((section, sourceIndex): TimelineEntry[] => {
        if (section.type === 'education') {
          return section.items.map((item, itemIndex) => ({
            kind: 'education' as const,
            period: item.period,
            title: item.degree,
            subtitle: item.school,
            description: item.details,
            detail: item.gpaOrHonors,
            sourceIndex,
            itemIndex,
          }));
        }
        if (section.type === 'experience') {
          return section.items.map((item, itemIndex) => ({
            kind: 'experience' as const,
            period: item.period,
            title: item.role,
            subtitle: item.organization,
            description: item.description,
            detail: item.achievements?.join(' · '),
            sourceIndex,
            itemIndex,
          }));
        }
        return [];
      }),
    [sections],
  );

  const learningGoals = unique([
    ...highlights
      .filter((item) => /định hướng|mục tiêu|học tập/i.test(item.label))
      .map((item) => item.value),
    biography,
    heroSection?.shortBio ?? '',
  ]);
  const studyInformation = [
    {
      label: 'Trường',
      value:
        educationSections[0]?.items[0]?.school ||
        highlightValue(/trường|đại học/i),
    },
    {
      label: 'Ngành',
      value:
        highlightValue(/chuyên ngành|ngành học/i) ||
        educationSections[0]?.items[0]?.degree,
    },
    {
      label: 'Lớp / Khóa',
      value:
        highlightValue(/lớp|khóa|niên khóa/i) ||
        educationSections[0]?.items[0]?.period,
    },
    {
      label: 'Định hướng',
      value: highlightValue(/định hướng|mục tiêu/i),
    },
  ].filter((item): item is { label: string; value: string } => Boolean(item.value));
  const profileObjectives = [
    { label: 'Mục tiêu học tập', value: profileOwner?.learningGoals?.trim() },
    { label: 'Mục tiêu portfolio', value: profileOwner?.portfolioObjective?.trim() },
  ].filter(
    (item): item is { label: string; value: string } => Boolean(item.value),
  );

  useEffect(() => {
    setScrollRoot(findNearestScrollContainer(rootRef.current));
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const targets = [
      ...navItems.map((item) => document.getElementById(item.id)),
      document.getElementById('contact'),
    ]
      .filter((element): element is HTMLElement => Boolean(element));
    if (!targets.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
        const id = visible?.target.id;
        if (navItems.some((item) => item.id === id) || id === 'contact') {
          setActiveNavId(id as AtelierNavId);
        }
      },
      {
        root: scrollRoot,
        rootMargin: '-15% 0px -55% 0px',
        threshold: [0.1, 0.25, 0.5, 0.75],
      },
    );

    targets.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [scrollRoot, sections.length]);

  const sectionIndexFor = (type: PortfolioSection['type']) =>
    sections.findIndex((section) => section.type === type);

  const jumpToSection = (id: string, type: PortfolioSection['type']) => {
    const target = document.getElementById(id);
    if (!target) return;

    const index = sectionIndexFor(type);
    if (editable && index >= 0) onSelectSection?.(index);
    setActiveNavId(id as AtelierNavId);

    const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
    const container = scrollRoot ?? findNearestScrollContainer(rootRef.current);
    if (container) {
      const targetRect = target.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      container.scrollTo({
        top: container.scrollTop + targetRect.top - containerRect.top - 92,
        behavior,
      });
      return;
    }

    target.scrollIntoView({ behavior, block: 'start' });
  };

  const openProject = (index: number) => {
    const project = allProjects[index];
    if (!project) return;
    setModalProjects(allProjects);
    setSelectedProjectIndex(index);
    setSelectedProject(project);
  };

  const selectEditableSection = (index: number) => {
    if (editable && index >= 0) onSelectSection?.(index);
  };
  const inlineEdit = (
    value: string,
    save: (nextValue: string) => void,
    label: string,
    as: React.ElementType = 'span',
    multiline = false,
    placeholder?: string,
    sectionIndex = sectionIndexFor('hero'),
  ) => (
    <TemplateInlineEdit
      value={value}
      editable={editable}
      ariaLabel={`Chỉnh sửa ${label}`}
      as={as}
      multiline={multiline}
      placeholder={placeholder}
      onActivate={() => selectEditableSection(sectionIndex)}
      onSave={save}
    />
  );

  const renderSectionHeading = (
    number: string,
    kanji: string,
    title: string,
    eyebrow: string,
    sectionType: PortfolioSection['type'],
  ) => (
    <AtelierReveal className="at-section-heading mx-auto mb-9 w-full max-w-[1280px] px-6 sm:mb-12 md:px-12">
      <div className="flex items-end gap-4 border-b border-[#C9A456]/35 pb-5 sm:gap-6">
        <span className="at-kanji shrink-0 text-3xl text-[#C9A456] sm:text-4xl">
          {kanji}
        </span>
        <div className="min-w-0">
          <p className="at-meta text-[#C9A456]">{eyebrow}</p>
          <h2 className="at-heading mt-2 break-words text-3xl text-[#E8DFCC] sm:text-4xl">
            {number} / {inlineEdit(title, (value) => {
              const targetIndex = sectionIndexFor(sectionType);
              const target = sections[targetIndex];
              if (target && 'title' in target) {
                updateSection(targetIndex, { ...target, title: value } as PortfolioSection);
              }
            }, `tiêu đề ${title.toLowerCase()}`, 'span', false, title, sectionIndexFor(sectionType))}
          </h2>
        </div>
        <span aria-hidden="true" className="ml-auto pb-1 text-xs text-[#C9A456]">
          ◆
        </span>
      </div>
    </AtelierReveal>
  );

  const renderEditableSection = (
    section: PortfolioSection,
    index: number,
    children: React.ReactNode,
    keySuffix = '',
  ) => (
    <div
      key={`${section.type}-${index}${keySuffix ? `-${keySuffix}` : ''}`}
      data-section-type={section.type}
      data-section-index={index}
      onClick={() => selectEditableSection(index)}
      className={editable ? 'cursor-pointer' : undefined}
    >
      {children}
    </div>
  );

  const educationSection =
    timeline.length > 0 ? (
      <section
        id="education"
        data-section-type="education"
        data-section-index={sectionIndexFor('education')}
        className="at-section relative border-t border-[#E8DFCC]/[0.12] py-24 md:py-32"
        onClick={() => selectEditableSection(sectionIndexFor('education'))}
      >
        {renderSectionHeading('参', '旅路', 'Học vấn & Trải nghiệm', '03 / Hành trình', 'education')}
        <AtelierStagger className="mx-auto w-full max-w-[1280px] px-6 md:px-12">
          <div className="border-l border-[#C9A456]/35">
            {timeline.map((item, index) => {
              const sourceSection = sections[item.sourceIndex];
              return sourceSection
                ? renderEditableSection(
                    sourceSection,
                    item.sourceIndex,
                    <AtelierStaggerItem
                      key={`${item.kind}-${item.sourceIndex}-${item.itemIndex}`}
                      className="relative grid min-w-0 gap-3 border-b border-[#E8DFCC]/12 py-5 pl-6 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-8 sm:py-7 sm:pl-9"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -left-[5px] top-7 h-2.5 w-2.5 rounded-full bg-[#C2311F] ring-4 ring-[#0B0908]"
                      />
                      <div>
                        <span className="at-kanji text-xl text-[#C9A456]">
                          {getDaiji(index)}
                        </span>
                        {item.period && (
                          <p className="at-meta mt-1 text-[#B9AD98]">{item.period}</p>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="at-meta text-[#C9A456]">
                          {item.kind === 'education' ? 'HỌC VẤN' : 'TRẢI NGHIỆM'}
                        </p>
                        <h3 className="at-heading mt-1 break-words text-2xl text-[#E8DFCC] sm:text-3xl">
                          {item.kind === 'education'
                            ? inlineEdit(item.title, (value) => {
                                const source = sections[item.sourceIndex];
                                if (source?.type === 'education') {
                                  const items = [...source.items];
                                  const current = items[item.itemIndex];
                                  if (current) items[item.itemIndex] = { ...current, degree: value };
                                  updateSection(item.sourceIndex, { ...source, items });
                                }
                              }, 'bằng cấp', 'span', false, 'Bằng cấp', item.sourceIndex)
                            : inlineEdit(item.title, (value) => {
                                const source = sections[item.sourceIndex];
                                if (source?.type === 'experience') {
                                  const items = [...source.items];
                                  const current = items[item.itemIndex];
                                  if (current) items[item.itemIndex] = { ...current, role: value };
                                  updateSection(item.sourceIndex, { ...source, items });
                                }
                              }, 'vai trò', 'span', false, 'Vai trò', item.sourceIndex)}
                        </h3>
                        <p className="at-body mt-1 break-words text-base text-[#B9AD98]">
                          {item.kind === 'education'
                            ? inlineEdit(item.subtitle, (value) => {
                                const source = sections[item.sourceIndex];
                                if (source?.type === 'education') {
                                  const items = [...source.items];
                                  const current = items[item.itemIndex];
                                  if (current) items[item.itemIndex] = { ...current, school: value };
                                  updateSection(item.sourceIndex, { ...source, items });
                                }
                              }, 'trường học', 'span', false, 'Trường học', item.sourceIndex)
                            : inlineEdit(item.subtitle, (value) => {
                                const source = sections[item.sourceIndex];
                                if (source?.type === 'experience') {
                                  const items = [...source.items];
                                  const current = items[item.itemIndex];
                                  if (current) items[item.itemIndex] = { ...current, organization: value };
                                  updateSection(item.sourceIndex, { ...source, items });
                                }
                              }, 'tổ chức', 'span', false, 'Tổ chức', item.sourceIndex)}
                        </p>
                        {item.description && (
                          <p className="at-body mt-3 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-[#B9AD98] sm:text-base">
                            {item.description}
                          </p>
                        )}
                        {item.detail && (
                          <p className="at-meta mt-3 break-words text-[#C9A456]">
                            {item.detail}
                          </p>
                        )}
                      </div>
                    </AtelierStaggerItem>,
                    String(item.itemIndex),
                  )
                : null;
            })}
          </div>
        </AtelierStagger>
      </section>
    ) : null;

  return (
    <div
      ref={rootRef}
      className="theme-studio-atelier relative isolate min-h-screen w-full overflow-x-clip bg-[#0B0908] text-[#E8DFCC]"
      data-effect-tilt={theme.effects?.enableTilt ? 'enabled' : 'disabled'}
      data-effect-glow={theme.effects?.enableGlow ? 'enabled' : 'disabled'}
      data-effect-parallax={theme.effects?.enableParallax ? 'enabled' : 'disabled'}
      data-effect-float={theme.effects?.enableFloat ? 'enabled' : 'disabled'}
      data-effect-sparkles={theme.effects?.enableSparkles ? 'enabled' : 'disabled'}
      style={{
        fontFamily: 'var(--font-eb-garamond), Georgia, serif',
        ['--at-ink' as string]: palette.ink,
        ['--at-ember' as string]: palette.ember,
        ['--at-washi' as string]: palette.washi,
        ['--at-ash' as string]: palette.ash,
        ['--at-vermilion' as string]: palette.vermilion,
        ['--at-lacquer' as string]: palette.lacquer,
        ['--at-gold' as string]: palette.gold,
      }}
    >
      <style jsx global>{`
        body:has(.theme-studio-atelier) [data-testid="public-portfolio-section-navigation"],
        body:has(.theme-studio-atelier) [data-testid="portfolio-section-navigation"] {
          display: none !important;
        }
        .theme-studio-atelier {
          background-image:
            radial-gradient(ellipse at 74% 8%, rgba(201, 164, 86, 0.1), transparent 34rem),
            radial-gradient(ellipse at 10% 42%, rgba(194, 49, 31, 0.07), transparent 38rem);
        }
        .theme-studio-atelier .at-heading {
          font-family: var(--font-cormorant), var(--font-eb-garamond), Georgia, serif;
          font-weight: 400;
          letter-spacing: -0.035em;
          line-height: 1.05;
        }
        .theme-studio-atelier .at-display {
          font-family: var(--font-cinzel), var(--font-eb-garamond), Georgia, serif;
          font-weight: 700;
          letter-spacing: 0.035em;
          line-height: 0.95;
        }
        .theme-studio-atelier .at-body {
          font-family: var(--font-eb-garamond), var(--font-body), Georgia, serif;
        }
        .theme-studio-atelier .at-kanji {
          font-family: var(--font-shippori-mincho), "Yu Mincho", "Hiragino Mincho ProN", "MS Mincho", "Noto Serif CJK JP", serif;
          font-weight: 500;
        }
        .theme-studio-atelier .at-meta {
          font-family: var(--font-eb-garamond), var(--font-body), Georgia, serif;
          font-size: 0.72rem;
          font-weight: 500;
          letter-spacing: 0.12em;
          line-height: 1.5;
          text-transform: uppercase;
        }
        .theme-studio-atelier .at-grain {
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23grain)' opacity='.5'/%3E%3C/svg%3E");
          background-size: 180px 180px;
        }
        .theme-studio-atelier .at-topography {
          background-image:
            repeating-radial-gradient(ellipse at 18% 110%, transparent 0 42px, rgba(201,164,86,.12) 43px 44px, transparent 45px 74px),
            linear-gradient(135deg, transparent 48%, rgba(201,164,86,.04) 48.2%, transparent 48.6%);
        }
        .theme-studio-atelier .at-nav-link,
        .theme-studio-atelier .at-action {
          transition:
            color 240ms cubic-bezier(.22,1,.36,1),
            border-color 240ms cubic-bezier(.22,1,.36,1),
            background-color 240ms cubic-bezier(.22,1,.36,1);
        }
        .theme-studio-atelier .at-nav-link:focus-visible,
        .theme-studio-atelier .at-action:focus-visible {
          outline: 2px solid ${palette.gold};
          outline-offset: 3px;
        }
        .theme-studio-atelier .at-section {
          scroll-margin-top: 7rem;
        }
        .theme-studio-atelier .at-project-thumbnail {
          transition:
            border-color 280ms cubic-bezier(.22,1,.36,1),
            transform 380ms cubic-bezier(.22,1,.36,1);
        }
        .theme-studio-atelier .at-project-row:hover .at-project-thumbnail,
        .theme-studio-atelier .at-project-row:focus-within .at-project-thumbnail {
          transform: translate3d(0, -2px, 0);
          border-color: ${palette.gold};
        }
        @media (max-width: 767px) {
          .theme-studio-atelier .at-section {
            scroll-margin-top: 6rem;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .theme-studio-atelier .at-nav-link,
          .theme-studio-atelier .at-action,
          .theme-studio-atelier .at-project-thumbnail {
            transition-duration: 0.01ms;
          }
        }
      `}</style>

      <BackgroundIllustrationLayer
        config={theme.backgroundIllustration}
        primaryColor={palette.gold}
      />
      {heroSection?.decorations?.length ? (
        <DecorationLayer
          decorations={heroSection.decorations}
          primaryColor={palette.vermilion}
          secondaryColor={palette.gold}
        />
      ) : null}
      <VisualEffectsLayer
        effects={theme.effects}
        primaryColor={palette.vermilion}
        secondaryColor={palette.gold}
      />

      <div
        aria-hidden="true"
        className="at-grain pointer-events-none absolute inset-0 z-10 opacity-[0.055]"
      />
      <div
        aria-hidden="true"
        className="at-topography pointer-events-none absolute inset-x-0 top-0 z-0 h-[78rem] opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-[18rem] z-0 hidden select-none text-[0.62rem] tracking-[0.25em] text-[#E8DFCC]/[0.06] [writing-mode:vertical-rl] xl:block"
      >
        学びをかたちに
      </div>

      <header className="fixed inset-x-0 top-0 z-[60] h-16 border-b border-[#E8DFCC]/10 bg-[#0B0908]/85 backdrop-blur-md">
        <nav
          aria-label="Điều hướng portfolio"
          data-testid="studio-atelier-navigation"
          className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-2 px-4 md:px-12"
        >
          <a
            href="#hero"
            onClick={(event) => {
              event.preventDefault();
              jumpToSection('hero', 'hero');
            }}
            aria-label={`${displayName} — về đầu trang`}
            className="at-action inline-flex min-w-0 shrink-0 items-center gap-2 text-[#E8DFCC]"
          >
            <span className="at-display inline-flex h-8 w-8 items-center justify-center border border-[#C9A456]/55 text-xs text-[#C9A456]">
              {monogram}
            </span>
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C2311F]" />
            <span className="hidden max-w-40 truncate text-xs sm:inline">{displayName}</span>
          </a>

          <div className="flex min-w-0 items-center gap-1 sm:gap-2 md:gap-4">
            <div className="flex min-w-0 items-center gap-0.5 sm:gap-2 md:gap-4">
            {navItems.map((item) => {
              const active = activeNavId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    jumpToSection(item.id, item.type);
                  }}
                  aria-current={active ? 'location' : undefined}
                  className={`at-nav-link relative flex min-h-10 min-w-0 items-center justify-center border-b border-transparent px-1 text-center sm:px-2 md:px-3 ${
                    active ? 'text-[#ECD49A]' : 'text-[#B9AD98] hover:text-[#E8DFCC]'
                  }`}
                >
                  <span className="truncate text-[9px] uppercase tracking-[0.04em] sm:text-[10px] sm:tracking-[0.1em]">
                    {item.label}
                  </span>
                  {active && (
                    <m.span
                      layoutId="atelier-active-nav-indicator"
                      aria-hidden="true"
                      className="absolute inset-x-1 bottom-0 h-px bg-[#C2311F]"
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 260, damping: 24 }
                      }
                    />
                  )}
                </a>
              );
            })}
          </div>
          <a
            href="#contact"
            onClick={(event) => {
              event.preventDefault();
              jumpToSection('contact', 'contact');
            }}
            aria-current={activeNavId === 'contact' ? 'location' : undefined}
            className={`at-action inline-flex min-h-9 shrink-0 items-center justify-center rounded-full border px-2.5 text-[9px] sm:px-3 sm:text-[10px] ${
              activeNavId === 'contact'
                ? 'border-[#C2311F] text-[#ECD49A]'
                : 'border-[#C9A456]/65 text-[#ECD49A] hover:bg-[#C9A456]/10'
            }`}
          >
            Liên hệ
          </a>
          </div>
        </nav>
      </header>

      <main className="relative z-20 pt-16">
        <section
          id="hero"
          data-section-type="hero"
          data-section-index={sectionIndexFor('hero')}
          className="at-section relative flex min-h-[88vh] flex-col justify-between overflow-hidden border-t border-[#E8DFCC]/[0.12] py-24 md:py-32"
          onClick={() => selectEditableSection(sectionIndexFor('hero'))}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-[42%] hidden select-none opacity-[0.06] xl:block"
          >
            <svg viewBox="0 0 240 240" className="h-48 w-48 text-[#C9A456]">
              <circle cx="120" cy="120" r="95" fill="none" stroke="currentColor" />
              <circle cx="120" cy="120" r="76" fill="none" stroke="currentColor" />
              <path
                d="M120 43c23 18 32 41 0 72-32-31-23-54 0-72Zm77 77c-18 23-41 32-72 0 31-32 54-23 72 0Zm-77 77c-23-18-32-41 0-72 32 31 23 54 0 72Zm-77-77c18-23 41-32 72 0-31 32-54 23-72 0Z"
                fill="none"
                stroke="currentColor"
              />
              <circle cx="120" cy="120" r="18" fill="none" stroke="currentColor" />
            </svg>
          </div>
          <div className="mx-auto flex w-full max-w-[1280px] flex-1 items-center px-6 md:px-12">
            {heroSection &&
              renderEditableSection(
                heroSection,
                sectionIndexFor('hero'),
                <div className="max-w-4xl">
                  <AtelierReveal>
                    <p className="at-meta mb-6 inline-flex flex-wrap items-center gap-3 text-[#C9A456]">
                      <span className="h-px w-8 bg-[#C9A456]" />
                      {courseLabel}
                    </p>
                  </AtelierReveal>
                  <div className="overflow-hidden py-1">
                    <AtelierReveal>
                      <h1 className="at-display break-words text-[clamp(3rem,10vw,8.5rem)] text-[#E8DFCC]">
                        PORTFOLIO <span className="text-[#C9A456]">◆</span>
                      </h1>
                    </AtelierReveal>
                  </div>
                  <AtelierReveal delay={0.08}>
                    <p className="at-heading mt-5 break-words text-2xl text-[#E8DFCC] sm:mt-7 sm:text-4xl">
                      {inlineEdit(displayName, (value) => {
                        const heroIndex = sectionIndexFor('hero');
                        const currentHero = sections[heroIndex];
                        if (currentHero?.type === 'hero') {
                          updateSection(heroIndex, { ...currentHero, fullName: value });
                        }
                      }, 'họ tên', 'span', false, 'Họ và tên', sectionIndexFor('hero'))}
                    </p>
                    {(heroSection.shortBio || editable) && (
                      <p className="at-body mt-5 max-w-2xl whitespace-pre-line text-base leading-relaxed text-[#B9AD98] sm:text-lg">
                        {inlineEdit(heroSection.shortBio || '', (value) => updateSection(sectionIndexFor('hero'), { ...heroSection, shortBio: value }), 'mô tả ngắn', 'span', true, 'Nhập mô tả ngắn', sectionIndexFor('hero'))}
                      </p>
                    )}
                  </AtelierReveal>
                  <div className="mt-10 flex items-center gap-4 text-[10px] uppercase tracking-[0.2em] text-[#C9A456]">
                    <span
                      aria-hidden="true"
                      className="at-kanji inline-flex h-10 w-10 rotate-6 items-center justify-center rounded-full border border-[#C2311F] text-base text-[#C2311F]"
                    >
                      学
                    </span>
                    <span>{String(projectEntries.length).padStart(2, '0')} bài tập thực hành</span>
                  </div>
                </div>,
              )}
          </div>

          <div className="relative z-10 mx-auto mt-12 w-full max-w-[1280px] space-y-3 overflow-hidden border-y border-[#E8DFCC]/10 px-6 py-4 md:mt-16 md:px-12">
            {[skillRows.map((skill) => skill.name), learningGoals].map(
              (items, tickerIndex) => {
                const tickerItems = items.length
                  ? [...items, ...items]
                  : ['Học tập', 'Thực hành', 'Sáng tạo', 'Ứng dụng'];
                return (
                  <div
                    key={`ticker-${tickerIndex}`}
                    className="overflow-hidden"
                    aria-label={tickerIndex === 0 ? 'Kỹ năng' : 'Mục tiêu học tập'}
                  >
                    <m.div
                      className="flex w-max items-center gap-6 whitespace-nowrap sm:gap-10"
                      animate={
                        reducedMotion
                          ? undefined
                          : {
                              x:
                                tickerIndex === 0
                                  ? ['0%', '-50%']
                                  : ['-50%', '0%'],
                            }
                      }
                      transition={
                        reducedMotion
                          ? undefined
                          : {
                              duration: tickerIndex === 0 ? 64 : 76,
                              repeat: Infinity,
                              ease,
                            }
                      }
                    >
                      {tickerItems.map((item, itemIndex) => (
                        <React.Fragment key={`${tickerIndex}-${itemIndex}`}>
                          <span className="at-meta text-[#B9AD98]">{item}</span>
                          <span aria-hidden="true" className="text-[9px] text-[#C2311F]">
                            ◆
                          </span>
                        </React.Fragment>
                      ))}
                    </m.div>
                  </div>
                );
              },
            )}
          </div>
          <div
            aria-hidden="true"
            className="at-kanji pointer-events-none absolute right-4 top-[38%] hidden select-none text-5xl text-[#E8DFCC]/[0.06] [writing-mode:vertical-rl] xl:block"
          >
            序章
          </div>
        </section>

        <section
          id="about"
          data-section-type="about"
          data-section-index={sectionIndexFor('about')}
          className="at-section relative border-t border-[#E8DFCC]/[0.12] py-24 md:py-32"
          onClick={() => selectEditableSection(sectionIndexFor('about'))}
        >
          {renderSectionHeading('壱', '私', 'Giới thiệu', '01 / Hồ sơ sinh viên', 'about')}
          <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-10 px-6 md:px-12 lg:grid-cols-12 lg:gap-14">
            <div className="min-w-0 lg:col-span-5">
              <AtelierReveal>
                <div className="mx-auto w-full max-w-md">
                  <p className="at-meta mb-3 flex items-center gap-3 text-[#C9A456]">
                    <span className="h-px w-6 bg-[#C2311F]" />
                    STUDENT / 01
                  </p>
                  <AvatarFrame
                    avatar={avatar}
                    alt={displayName}
                    fullName={displayName}
                    primaryColor={palette.lacquer}
                    secondaryColor={palette.ember}
                    surfaceColor={palette.ember}
                    enableTilt={Boolean(theme.effects?.enableTilt)}
                    enableGlow={Boolean(theme.effects?.enableGlow)}
                    className="w-full"
                  />
                </div>
              </AtelierReveal>

              {studyInformation.length > 0 && (
                <AtelierStagger className="mt-8 border-t border-[#E8DFCC]/15">
                  {studyInformation.map((item, index) => (
                    <AtelierStaggerItem
                      key={item.label}
                      className="grid min-w-0 grid-cols-[6.5rem_minmax(0,1fr)] gap-3 border-b border-[#E8DFCC]/15 py-3.5 sm:gap-5"
                    >
                      <p className="at-meta text-[#C9A456]">
                        {getDaiji(index)} / {item.label}
                      </p>
                      <p className="at-body break-words text-base text-[#E8DFCC] sm:text-lg">
                        {item.value}
                      </p>
                    </AtelierStaggerItem>
                  ))}
                </AtelierStagger>
              )}
            </div>

            <div className="min-w-0 lg:col-span-7">
              {sections
                .map((section, index) =>
                  section.type === 'about'
                    ? renderEditableSection(
                        section,
                        index,
                        <AtelierReveal delay={0.05}>
                          <p className="at-body whitespace-pre-line text-lg leading-relaxed text-[#E8DFCC] sm:text-xl">
                            {inlineEdit(section.biography || '', (value) => updateSection(index, { ...section, biography: value }), 'nội dung giới thiệu', 'span', true, 'Nhập nội dung giới thiệu', index)}
                          </p>
                        </AtelierReveal>,
                      )
                    : null,
                )
                .filter(Boolean)}
              <AtelierStagger className="mt-10 grid grid-cols-1 divide-y divide-[#C9A456]/25 border-y border-[#C9A456]/25 md:grid-cols-3 md:divide-x md:divide-y-0">
                {[
                  { title: 'Tư duy', detail: 'Quan sát và đặt câu hỏi' },
                  { title: 'Thực hành', detail: 'Học qua từng sản phẩm' },
                  { title: 'Sáng tạo', detail: 'Ứng dụng điều đã học' },
                ].map((value, index) => (
                  <AtelierStaggerItem
                    key={value.title}
                    className="min-w-0 px-4 py-5 sm:px-5 md:px-4 lg:px-5"
                  >
                    <span className="at-meta text-[#C9A456]">
                      {getDaiji(index)} / VALUES
                    </span>
                    <h3 className="at-heading mt-3 break-words text-2xl text-[#E8DFCC] sm:text-3xl">
                      {value.title}
                    </h3>
                    <p className="at-body mt-2 text-sm text-[#B9AD98]">{value.detail}</p>
                  </AtelierStaggerItem>
                ))}
              </AtelierStagger>
              {profileObjectives.length > 0 && (
                <div className="mt-7 grid gap-5 border-t border-[#E8DFCC]/15 pt-5 sm:grid-cols-2">
                  {profileObjectives.map((objective) => (
                    <div key={objective.label} className="min-w-0">
                      <p className="at-meta text-[#C9A456]">{objective.label}</p>
                      <p className="at-body mt-2 break-words text-base leading-relaxed text-[#B9AD98]">
                        {objective.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-7 grid grid-cols-3 divide-x divide-[#E8DFCC]/15 border-y border-[#E8DFCC]/15 py-4">
                {[
                  { label: 'Bài tập', value: projectEntries.length },
                  { label: 'Kỹ năng', value: skillRows.length },
                  { label: 'Mốc', value: timeline.length },
                ].map((stat) => (
                  <div key={stat.label} className="min-w-0 px-3 first:pl-0 last:pr-0">
                    <p className="at-heading text-xl text-[#E8DFCC] sm:text-2xl">
                      {String(stat.value).padStart(2, '0')}
                    </p>
                    <p className="at-meta mt-1 text-[0.62rem] text-[#B9AD98]">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
              <m.div
                aria-hidden="true"
                className="relative mt-8 hidden min-h-44 items-center justify-between gap-5 overflow-hidden border-y border-[#C9A456]/20 px-5 lg:flex"
                initial={reducedMotion ? false : { opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.45,
                  ease,
                }}
              >
                <div className="h-px min-w-4 flex-1 bg-[#C9A456]/25" />
                <m.svg
                  data-testid="atelier-kamon-mark"
                  viewBox="0 0 220 160"
                  className="relative h-36 w-48 shrink-0 text-[#C9A456]"
                  initial={reducedMotion ? false : { opacity: 0, rotate: -8, scale: 0.94 }}
                  whileInView={{
                    opacity: 0.82,
                    rotate: reducedMotion ? 0 : [0, 3, -3, 0],
                    scale: reducedMotion ? 1 : [1, 1.02, 1],
                  }}
                  viewport={{ once: false, amount: 0.35 }}
                  transition={{
                    opacity: {
                      duration: reducedMotion ? 0 : 0.72,
                      ease,
                    },
                    rotate: reducedMotion
                      ? { duration: 0 }
                      : { duration: 8, repeat: Infinity, ease: 'easeInOut' },
                    scale: reducedMotion
                      ? { duration: 0 }
                      : { duration: 8, repeat: Infinity, ease: 'easeInOut' },
                  }}
                >
                  <m.circle
                    cx="110"
                    cy="80"
                    r="58"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.28"
                    strokeWidth="0.8"
                    initial={reducedMotion ? false : { pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.9,
                      ease,
                    }}
                  />
                  <m.path
                    d="M110 33c18 15 21 31 0 47-21-16-18-32 0-47Zm47 47c-15 18-31 21-47 0 16-21 32-18 47 0Zm-47 47c-18-15-21-31 0-47 21 16 18 32 0 47ZM63 80c15-18 31-21 47 0-16 21-32 18-47 0Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.15"
                    initial={reducedMotion ? false : { pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.9,
                      delay: reducedMotion ? 0 : 0.12,
                      ease,
                    }}
                  />
                  <m.circle
                    cx="110"
                    cy="80"
                    r="5"
                    fill={palette.vermilion}
                    initial={reducedMotion ? false : { opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.22,
                      delay: reducedMotion ? 0 : 0.62,
                      ease,
                    }}
                  />
                  <m.rect
                    x="155"
                    y="105"
                    width="22"
                    height="22"
                    fill={palette.ink}
                    stroke={palette.vermilion}
                    strokeWidth="1"
                    initial={reducedMotion ? false : { opacity: 0 }}
                    whileInView={{ opacity: 0.9 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.22,
                      delay: reducedMotion ? 0 : 0.68,
                      ease,
                    }}
                  />
                </m.svg>
                <div className="h-px min-w-4 flex-1 bg-[#C9A456]/25" />
              </m.div>
            </div>
          </div>
        </section>

        <section
          id="skills"
          data-section-type="skills"
          data-section-index={sectionIndexFor('skills')}
          className="at-section relative border-t border-[#E8DFCC]/[0.12] py-24 md:py-32"
          onClick={() => selectEditableSection(sectionIndexFor('skills'))}
        >
          {renderSectionHeading('弐', '道具', 'Kỹ năng & Công cụ', '02 / Năng lực', 'skills')}
          <div className="mx-auto w-full max-w-[1280px] px-6 md:px-12">
            {skillsSections.length ? (
              <AtelierStagger className="grid auto-rows-fr grid-cols-1 gap-x-8 md:grid-cols-2 xl:grid-cols-3">
                {sections.flatMap((section, sectionIndex) =>
                  section.type === 'skills'
                    ? getVisibleSkillCategories(section).flatMap(
                        ({ category, index: categoryIndex }) =>
                          category.skills.map((skill, skillIndex) => (
                            <div
                              key={`${sectionIndex}-${categoryIndex}-${skillIndex}`}
                              data-section-type="skills"
                              data-section-index={sectionIndex}
                              onClick={() => selectEditableSection(sectionIndex)}
                            >
                              <AtelierStaggerItem className="group flex h-full min-w-0 flex-col justify-between border-t border-[#E8DFCC]/15 py-5 transition-colors duration-300 hover:border-[#C9A456]/55 sm:py-6">
                                <div className="flex min-w-0 items-start justify-between gap-3">
                                  <span className="at-meta text-[#C9A456]">
                                    {category.name}
                                  </span>
                                  <span aria-hidden="true" className="text-[9px] text-[#C2311F]">
                                    ◆
                                  </span>
                                </div>
                                <h3 className="at-body mt-3 break-words text-base leading-snug text-[#E8DFCC] sm:text-lg">
                                  {skill.name}
                                </h3>
                                {typeof skill.level === 'number' && (
                                  <div
                                    className="mt-4 h-px w-full bg-[#E8DFCC]/10"
                                    aria-label={`Mức độ ${skill.level}%`}
                                  >
                                    <div
                                      className="h-px bg-[#C9A456]"
                                      style={{ width: `${Math.min(100, Math.max(0, skill.level))}%` }}
                                    />
                                  </div>
                                )}
                              </AtelierStaggerItem>
                            </div>
                          )),
                      )
                    : [],
                )}
              </AtelierStagger>
            ) : (
              <p role="status" className="at-body border-y border-[#E8DFCC]/15 py-8 text-[#B9AD98]">
                Chưa có kỹ năng được thêm vào hồ sơ.
              </p>
            )}
          </div>
        </section>

        {educationSection}

        <section
          id="projects"
          data-section-type="projects"
          data-section-index={sectionIndexFor('projects')}
          className="at-section relative border-t border-[#E8DFCC]/[0.12] py-24 md:py-32"
          onClick={() => selectEditableSection(sectionIndexFor('projects'))}
        >
          {renderSectionHeading(
            '肆',
            '目次',
            'Bài tập thực hành',
            `04 / Mục lục · ${projectEntries.length} bài`,
            'projects',
          )}
          {sections
            .map((section, index) =>
              section.type === 'projects'
                ? renderEditableSection(
                    section,
                    index,
                    section.subtitle || editable ? (
                      <AtelierReveal className="mx-auto mb-8 w-full max-w-[1280px] px-6 md:px-12">
                        <p className="at-body max-w-3xl text-base leading-relaxed text-[#B9AD98] sm:text-lg">
                          {inlineEdit(section.subtitle || '', (value) => updateSection(index, { ...section, subtitle: value }), 'mô tả danh mục dự án', 'span', true, 'Mô tả dự án', index)}
                        </p>
                      </AtelierReveal>
                    ) : null,
                  )
                : null,
            )
            .filter(Boolean)}

          <div className="mx-auto w-full max-w-[1280px] px-6 md:px-12">
            <AtelierStagger className="border-t border-[#C9A456]/40">
              {projectEntries.map((entry, index) => {
                const { project } = entry;
                const media = project.media?.[0];
                const imageUrl = sanitizeImageUrl(media?.url);
                return (
                  <AtelierStaggerItem
                    key={`${entry.sectionIndex}-${project.id}`}
                    className="at-project-row group relative border-b border-[#E8DFCC]/15"
                  >
                    <article
                      data-project-card="true"
                      data-project-id={project.id}
                      data-section-type="projects"
                      data-section-index={entry.sectionIndex}
                      onClick={() => selectEditableSection(entry.sectionIndex)}
                      className="grid min-w-0 grid-cols-[2.4rem_minmax(0,1fr)] items-center gap-3 py-5 sm:grid-cols-[3.5rem_minmax(0,1fr)_6rem] sm:gap-5 sm:py-7 lg:grid-cols-[4.5rem_minmax(0,1fr)_9rem] lg:gap-7"
                    >
                      <div className="at-kanji self-start pt-1 text-xl text-[#C9A456] sm:text-2xl">
                        {getDaiji(index)}
                      </div>

                      <button
                        type="button"
                        onClick={() => openProject(index)}
                        aria-label={`Mở chi tiết bài tập ${project.title}`}
                        className="at-action min-w-0 text-left"
                      >
                        <span className="at-meta flex flex-wrap items-center gap-x-3 gap-y-1 text-[#C9A456]">
                          <span>CHAPTER / {String(index + 1).padStart(2, '0')}</span>
                          {project.category && (
                            <span className="text-[#B9AD98]">{project.category}</span>
                          )}
                        </span>
                        <span className="at-heading mt-2 block break-words text-xl text-[#E8DFCC] group-hover:text-[#ECD49A] sm:text-2xl lg:text-3xl">
                          {inlineEdit(project.title, (value) => updateProject(project.id, { title: value }), 'tên dự án', 'span', false, 'Tên dự án', entry.sectionIndex)}
                        </span>
                        {project.chapterTitle && (
                          <span className="at-meta mt-2 block break-words text-[#B9AD98]">
                            {project.chapterTitle}
                            {project.exerciseNumber ? ` / ${project.exerciseNumber}` : ''}
                          </span>
                        )}
                        {(project.summary || project.assignmentBrief || editable) && (
                          <span className="at-body mt-2 line-clamp-2 block max-w-3xl break-words text-sm leading-relaxed text-[#B9AD98] sm:mt-3 sm:text-base">
                            {inlineEdit(project.summary || project.assignmentBrief || '', (value) => updateProject(project.id, { summary: value }), 'mô tả dự án', 'span', true, 'Mô tả dự án', entry.sectionIndex)}
                          </span>
                        )}
                        <span className="at-meta mt-3 inline-flex items-center gap-2 text-[#C9A456]">
                          Xem bài tập <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </span>
                      </button>

                      <div className="at-project-thumbnail relative z-10 hidden w-full min-w-0 border border-[#C9A456]/25 bg-[#1D120D] p-1 sm:block sm:p-1.5">
                        {media && imageUrl ? (
                          <MediaFrame
                            media={{ ...media, url: imageUrl }}
                            variant="rounded-card"
                            aspectClass="aspect-[4/3] w-full"
                            radiusClass="rounded-none"
                            primaryColor={palette.vermilion}
                            secondaryColor={palette.gold}
                            surfaceColor={palette.ember}
                            editable={editable}
                            isGenerating={generatingProjectId === project.id}
                            compactBadge
                            className="border-0 shadow-none"
                            onRegenerateAiImage={
                              onRegenerateProjectImage
                                ? () => onRegenerateProjectImage(project.id)
                                : undefined
                            }
                            onSwitchToDocx={
                              onSwitchProjectImageSource
                                ? () => onSwitchProjectImageSource(project.id, 'docx')
                                : undefined
                            }
                          />
                        ) : (
                          <div className="flex aspect-[4/3] w-full items-center justify-center text-[#C9A456]">
                            <FileText aria-hidden="true" className="h-5 w-5" strokeWidth={1.5} />
                          </div>
                        )}
                      </div>
                    </article>
                  </AtelierStaggerItem>
                );
              })}
            </AtelierStagger>
            {projectEntries.length === 0 && (
              <p role="status" className="at-body border-b border-[#E8DFCC]/15 py-8 text-[#B9AD98]">
                Chưa có bài tập thực hành trong hồ sơ này.
              </p>
            )}
          </div>
        </section>

        <section
          id="contact"
          data-section-type="contact"
          data-section-index={sectionIndexFor('contact')}
          onClick={() => selectEditableSection(sectionIndexFor('contact'))}
          className="at-section mx-auto mt-16 w-full max-w-[1280px] border-t border-[#E8DFCC]/[0.12] px-6 py-24 md:mt-20 md:px-12 md:py-32"
        >
            <div className="grid gap-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div>
                <p className="at-meta text-[#C9A456]">縁 / Kết nối</p>
                <h2 className="at-heading mt-3 break-words text-4xl text-[#E8DFCC] sm:text-6xl">
                  {contactSection ? inlineEdit('Cảm ơn bạn đã ghé thăm.', (value) => updateSection(sectionIndexFor('contact'), { ...contactSection, thankYouTitle: value }), 'lời kết', 'span', false, 'Cảm ơn bạn đã ghé thăm.', sectionIndexFor('contact')) : 'Cảm ơn bạn đã ghé thăm.'}
                </h2>
                {contactSection && (contactSection.subtitle || editable) && (
                  <p className="at-body mt-4 max-w-2xl text-base leading-relaxed text-[#B9AD98] sm:text-lg">
                    {inlineEdit(contactSection.subtitle || '', (value) => updateSection(sectionIndexFor('contact'), { ...contactSection, subtitle: value }), 'mô tả liên hệ', 'span', true, 'Lời nhắn liên hệ', sectionIndexFor('contact'))}
                  </p>
                )}
              </div>
              <div className="flex flex-col items-start gap-3 sm:items-end">
                {aboutSection?.contactInfo?.email && (
                  <a
                    href={sanitizeHref(`mailto:${aboutSection.contactInfo.email}`)}
                    className="at-action inline-flex min-h-11 max-w-full items-center gap-2 border-b border-[#C9A456]/55 pb-2 text-sm text-[#ECD49A] hover:text-[#E8DFCC]"
                  >
                    <Mail aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span className="break-all">{aboutSection.contactInfo.email}</span>
                  </a>
                )}
                {aboutSection?.contactInfo?.location && (
                  <span className="at-body inline-flex items-center gap-2 text-sm text-[#B9AD98]">
                    <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    {aboutSection.contactInfo.location}
                  </span>
                )}
                {aboutSection?.contactInfo?.website &&
                  sanitizeHref(aboutSection.contactInfo.website) && (
                    <a
                      href={sanitizeHref(aboutSection.contactInfo.website)}
                      target="_blank"
                      rel="noreferrer"
                      className="at-action inline-flex min-h-11 items-center gap-2 text-sm text-[#B9AD98] hover:text-[#E8DFCC]"
                    >
                      <ExternalLink aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                      Liên kết cá nhân
                    </a>
                  )}
              </div>
            </div>

            {aboutSection?.contactInfo?.socials?.length ? (
              <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#E8DFCC]/10 pt-5">
                {aboutSection.contactInfo.socials.map((social, index) => {
                  const href = sanitizeHref(social.url);
                  if (!href) return null;
                  return (
                    <a
                      key={`${social.platform}-${index}`}
                      href={href}
                      target={href.startsWith('http') ? '_blank' : undefined}
                      rel={href.startsWith('http') ? 'noreferrer' : undefined}
                      className="at-action inline-flex min-h-10 items-center gap-2 text-xs text-[#B9AD98] hover:text-[#ECD49A]"
                    >
                      {social.platform}
                      <ArrowUpRight aria-hidden="true" className="h-3 w-3" strokeWidth={1.5} />
                    </a>
                  );
                })}
              </div>
            ) : null}
        </section>
      </main>

      <footer className="relative z-20 border-t border-[#E8DFCC]/10 px-6 py-6 md:px-12">
        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-4">
          <p className="at-meta text-[#B9AD98]">
            {displayName} <span className="px-2 text-[#C2311F]">◆</span> PORTFOLIO / 学習記録
          </p>
          <a
            href="#hero"
            onClick={(event) => {
              event.preventDefault();
              jumpToSection('hero', 'hero');
            }}
            className="at-action inline-flex min-h-10 items-center gap-2 text-xs text-[#C9A456] hover:text-[#E8DFCC]"
          >
            Về đầu trang <ArrowDown aria-hidden="true" className="h-3.5 w-3.5 rotate-180" strokeWidth={1.5} />
          </a>
        </div>
      </footer>

      {selectedProject && (
        <AssignmentDetailModal
          project={selectedProject}
          allProjects={modalProjects}
          currentIndex={selectedProjectIndex}
          onNavigateProject={(project, index) => {
            setSelectedProject(project);
            setSelectedProjectIndex(index);
          }}
          theme={theme}
          onClose={() => setSelectedProject(null)}
        />
      )}
    </div>
  );
}
