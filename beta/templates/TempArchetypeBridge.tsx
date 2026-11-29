'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type {
  BetaPortfolioDocument,
  ContactSection,
  HeroSection,
  PortfolioDocument,
  PortfolioSection,
  ProjectsSection,
  SkillsSection,
  TemplateId,
} from '@beta/core/types';
import { isOriginalTempArchetype, resolveBaseTemplateId } from '@beta/core/types';
import { useBetaMotion } from '@beta/effects';
import { PortfolioRenderer } from '@/engine/PortfolioRenderer';
import { TemplateShell } from '@/templates/archetypes/TemplateShell';
import { getArchetypeDefaultVariants } from '@/templates/archetypes/archetypeStyles';
import { analyzeProjectMedia } from './shared/BetaMediaRenderer';
import {
  safeCssColor,
  safeDocxHref,
  safeHref,
  safeImgSrc,
  safeVideoUrl,
} from './shared/sanitize';

export interface TempArchetypeBridgeProps {
  doc: BetaPortfolioDocument;
  onSelectSection?: (type: PortfolioSection['type'], index?: number) => void;
  onSelectProject?: (projectId: string) => void;
  activeSectionType?: string | null;
  selectedProjectId?: string | null;
  previewMode?: boolean;
  miniatureMode?: boolean;
  standalone?: boolean;
}

function isNearOrAboveViewport(node: Element): boolean {
  if (typeof window === 'undefined') return false;
  const rect = node.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return false;
  const vh = window.innerHeight || document.documentElement?.clientHeight || 0;
  return rect.top <= vh + 24;
}

export function TempArchetypeBridge({
  doc,
  onSelectSection,
  onSelectProject,
  activeSectionType,
  selectedProjectId,
  previewMode = false,
  miniatureMode = false,
  standalone = false,
}: TempArchetypeBridgeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { config, replayKey, prefersReducedMotion } = useBetaMotion();
  const prevReplayKeyRef = useRef<number>(replayKey);
  const [missingRubyRibbon, setMissingRubyRibbon] = useState(false);

  const baseTemplateId: TemplateId = isOriginalTempArchetype(doc.betaArchetype)
    ? doc.betaArchetype
    : resolveBaseTemplateId(doc.betaArchetype);

  const effectiveRevealStyle =
    miniatureMode || prefersReducedMotion ? 'none' : config.revealStyle;
  const effectiveStaggerMs = miniatureMode || effectiveRevealStyle === 'none' ? 0 : config.staggerMs;

  const normalizedBase = useMemo<PortfolioDocument>(() => {
    const base = doc.base;
    const rawBg = base.theme.backgroundIllustration;
    const cleanBgCustomUrl = safeImgSrc(rawBg?.customUrl);
    const normalizedBg = rawBg
      ? {
          ...rawBg,
          mode:
            rawBg.mode === 'custom' && !cleanBgCustomUrl
              ? ('none' as const)
              : rawBg.mode,
          customUrl: cleanBgCustomUrl ?? '',
        }
      : undefined;

    const defaults = getArchetypeDefaultVariants(baseTemplateId);
    const shouldSyncVariants = base.templateId !== baseTemplateId;

    const normalizedSections: PortfolioSection[] = base.sections.map((section) => {
      if (section.type === 'hero') {
        const cleanAvatar = safeImgSrc(section.avatar?.url);
        return {
          ...section,
          variant: shouldSyncVariants ? defaults.hero : section.variant,
          avatar: {
            ...section.avatar,
            url: cleanAvatar ?? '',
          },
          ctaButtons: section.ctaButtons.map((btn) => ({
            ...btn,
            href: safeHref(btn.href),
          })),
        };
      }

      if (section.type === 'about') {
        return {
          ...section,
          variant: shouldSyncVariants ? defaults.about : section.variant,
        };
      }

      if (section.type === 'skills') {
        return {
          ...section,
          categories: section.categories.map((cat) => ({
            ...cat,
            skills: cat.skills.map((skill) => ({
              ...skill,
              iconUrl: safeImgSrc(skill.iconUrl) ?? undefined,
            })),
          })),
        };
      }

      if (section.type === 'projects') {
        const sourceProjects = miniatureMode
          ? section.projects.slice(0, 2)
          : section.projects;
        return {
          ...section,
          variant: shouldSyncVariants ? defaults.projects : section.variant,
          detailViewMode: 'fullscreen-overlay' as const,
          projects: sourceProjects.map((project) => {
            const validMedia = (project.media ?? []).flatMap((m) => {
              const clean = safeImgSrc(m.url);
              return clean ? [{ ...m, url: clean }] : [];
            });
            const cleanDocx = safeDocxHref(project.docxUrl) ?? undefined;
            const cleanVideo = miniatureMode
              ? undefined
              : safeVideoUrl(project.videoUrl) ?? undefined;
            const cleanLinks = (project.links ?? []).flatMap((l) => {
              const cleanUrl = safeDocxHref(l.url);
              return cleanUrl ? [{ ...l, url: cleanUrl }] : [];
            });

            const shouldFallbackToImage =
              project.mediaType === 'video' && !cleanVideo && validMedia.length === 0;

            return {
              ...project,
              media: validMedia,
              docxUrl: cleanDocx,
              videoUrl: cleanVideo,
              links: cleanLinks,
              mediaType: shouldFallbackToImage ? ('image' as const) : project.mediaType,
            };
          }),
        };
      }

      if (section.type === 'contact') {
        return {
          ...section,
          conclusion: section.conclusion
            ? {
                ...section.conclusion,
                projectLinks: section.conclusion.projectLinks.map((pl) => ({
                  ...pl,
                  href: pl.href ? safeHref(pl.href) : undefined,
                })),
                aiTools: section.conclusion.aiTools.map((tool) => ({
                  ...tool,
                  href: tool.href ? safeHref(tool.href) : undefined,
                })),
              }
            : undefined,
        };
      }

      return section;
    });

    return {
      ...base,
      templateId: baseTemplateId,
      profileOwner: base.profileOwner
        ? {
            ...base.profileOwner,
            avatarUrl: safeImgSrc(base.profileOwner.avatarUrl) ?? '',
            introVideoUrl: safeVideoUrl(base.profileOwner.introVideoUrl) ?? undefined,
          }
        : undefined,
      theme: {
        ...base.theme,
        primaryColor: safeCssColor(base.theme.primaryColor, '#735340') ?? '#735340',
        secondaryColor: safeCssColor(base.theme.secondaryColor, '#5D4037') ?? '#5D4037',
        backgroundColor: safeCssColor(base.theme.backgroundColor, '#FFF3E6') ?? '#FFF3E6',
        surfaceColor: safeCssColor(base.theme.surfaceColor, '#FFFFFF') ?? '#FFFFFF',
        textColor: safeCssColor(base.theme.textColor, '#3E2723') ?? '#3E2723',
        backgroundIllustration: normalizedBg,
        effects: {
          enableFloat: miniatureMode ? false : (base.theme.effects?.enableFloat ?? false),
          enableGlow: miniatureMode ? false : (base.theme.effects?.enableGlow ?? false),
          enableTilt: miniatureMode ? false : (base.theme.effects?.enableTilt ?? false),
          enableSparkles: miniatureMode ? false : (base.theme.effects?.enableSparkles ?? true),
          enableParallax: miniatureMode ? false : (base.theme.effects?.enableParallax ?? false),
          revealVariant: 'none',
        },
      },
      sections: normalizedSections,
    };
  }, [doc.base, baseTemplateId, miniatureMode]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const sectionOrder = new Map<string, number>();
    normalizedBase.sections.forEach((sec, idx) => {
      sectionOrder.set(sec.type, idx);
    });

    const heroSec = normalizedBase.sections.find(
      (s): s is HeroSection => s.type === 'hero',
    );
    const skillsSec = normalizedBase.sections.find(
      (s): s is SkillsSection => s.type === 'skills',
    );
    const projectsSec = normalizedBase.sections.find(
      (s): s is ProjectsSection => s.type === 'projects',
    );
    const contactSec = normalizedBase.sections.find(
      (s): s is ContactSection => s.type === 'contact',
    );

    const sectionNodes = Array.from(
      root.querySelectorAll<HTMLElement>('[data-section-type]'),
    );

    sectionNodes.forEach((secEl, idx) => {
      const secType = secEl.getAttribute('data-section-type');
      if (!secType) return;

      secEl.id = `beta-sec-${secType}`;
      if (!miniatureMode) {
        secEl.setAttribute('data-testid', `beta-canvas-section-${secType}`);
      } else {
        secEl.removeAttribute('data-testid');
      }

      if (!previewMode && !miniatureMode && activeSectionType === secType) {
        secEl.setAttribute('data-active-section', 'true');
      } else {
        secEl.removeAttribute('data-active-section');
      }

      const secDelay = Math.min(idx, 8) * effectiveStaggerMs;
      secEl.setAttribute('data-beta-reveal', effectiveRevealStyle);
      secEl.style.setProperty('--beta-reveal-delay', `${secDelay}ms`);

      if (secType === 'skills' && skillsSec) {
        secEl.setAttribute('data-skills-columns', String(skillsSec.cardColumns ?? 3));
        secEl.setAttribute('data-skills-align', skillsSec.cardAlign ?? 'left');
      }

      if (secType === 'hero' && !heroSec?.headline?.trim()) {
        const eyebrows = secEl.querySelectorAll<HTMLElement>(
          '.chapter-eyebrow, [data-hero-eyebrow]',
        );
        eyebrows.forEach((eb) => {
          if (eb.textContent?.trim() === '') {
            eb.style.display = 'none';
            eb.setAttribute('aria-hidden', 'true');
          }
        });
      }
    });

    // Medical Ruby parity markers
    if (baseTemplateId === 'medical-ruby') {
      const heroWrapper =
        root.querySelector<HTMLElement>('[data-section-type="hero"] #hero') ??
        root.querySelector<HTMLElement>('[data-section-type="hero"]');
      if (heroWrapper) {
        heroWrapper.classList.add('medical-ruby-hero');
        const pill = heroWrapper.querySelector<HTMLElement>(
          'div.inline-flex.rounded-full.border',
        );
        if (pill) {
          pill.setAttribute('data-testid', 'medical-ruby-ribbon');
          pill.classList.add('medical-ribbon');
          setMissingRubyRibbon(false);
        } else {
          setMissingRubyRibbon(true);
        }
      } else {
        setMissingRubyRibbon(true);
      }
    } else {
      setMissingRubyRibbon(false);
    }

    // Annotate project cards
    const projectArticles = Array.from(
      root.querySelectorAll<HTMLElement>('[data-project-card="true"]'),
    );
    const projects = projectsSec?.projects ?? [];

    projectArticles.forEach((article, idx) => {
      const wrapperTestIdEl = article.closest<HTMLElement>(
        '[data-testid^="canvas-project-card-"]',
      );
      const matchedFromWrapper = wrapperTestIdEl
        ?.getAttribute('data-testid')
        ?.replace('canvas-project-card-', '');
      const project =
        (matchedFromWrapper
          ? projects.find((p) => p.id === matchedFromWrapper)
          : undefined) ?? projects[idx];
      if (!project) return;

      const { hasMedia } = analyzeProjectMedia(project);
      const mediaPos =
        project.mediaPosition ?? (project.layoutInverted ? 'left' : 'right');

      if (!miniatureMode) {
        article.setAttribute('data-testid', `beta-rendered-project-${project.id}`);
      } else {
        article.removeAttribute('data-testid');
      }
      article.setAttribute('data-project-id', project.id);
      article.setAttribute('data-has-media', hasMedia ? 'true' : 'false');
      article.setAttribute('data-project-media-position', mediaPos);
      article.setAttribute('data-beta-card', '');

      const projDelay = Math.min(idx, 8) * effectiveStaggerMs;
      article.setAttribute('data-beta-reveal', effectiveRevealStyle);
      article.style.setProperty('--beta-reveal-delay', `${projDelay}ms`);

      if (!hasMedia) {
        article.classList.add('no-media', 'md:col-span-2', 'lg:col-span-12', 'w-full');
        const detailsCol = article.querySelector<HTMLElement>(
          '[data-project-content="details"]',
        );
        if (detailsCol) {
          detailsCol.classList.add('lg:col-span-12', 'w-full');
          const decorativeStarCol = detailsCol.querySelector<HTMLElement>(
            ':scope > div[aria-hidden="true"]',
          );
          if (decorativeStarCol) {
            decorativeStarCol.style.display = 'none';
          }
        }
      } else {
        article.classList.remove('no-media', 'md:col-span-2');
      }

      if (!miniatureMode && !previewMode && selectedProjectId === project.id) {
        article.classList.add('ring-2', 'ring-amber-500');
      } else {
        article.classList.remove('ring-2', 'ring-amber-500');
      }

      const firstChildDiv = article.querySelector<HTMLElement>(':scope > div');
      if (firstChildDiv) {
        if (!miniatureMode) {
          firstChildDiv.setAttribute(
            'data-testid',
            `beta-canvas-project-${project.id}`,
          );
        } else {
          firstChildDiv.removeAttribute('data-testid');
        }
        firstChildDiv.setAttribute('data-project-id', project.id);
      }

      const ul = article.querySelector<HTMLElement>('ul');
      if (ul) {
        ul.setAttribute('data-bullet-shape', project.takeawayBulletShape ?? 'none');
      } else {
        const detailsFallback = article.querySelector<HTMLElement>(
          '[data-project-content="details"]',
        );
        if (detailsFallback) {
          detailsFallback.setAttribute(
            'data-bullet-shape',
            project.takeawayBulletShape ?? 'none',
          );
        }
      }
    });

    // Annotate Conclusion card bullet shapes
    const conclusionCards = contactSec?.conclusion?.cards ?? [];
    const conclusionEls = Array.from(
      root.querySelectorAll<HTMLElement>('[data-conclusion-card-id]'),
    );
    conclusionEls.forEach((cardEl) => {
      const cardId = cardEl.getAttribute('data-conclusion-card-id');
      const card = conclusionCards.find((c) => c.id === cardId);
      if (!card) return;
      const bulletsBox = cardEl.querySelector<HTMLElement>('div.mt-3.space-y-2');
      if (bulletsBox) {
        bulletsBox.setAttribute('data-bullet-shape', card.bulletShape ?? 'none');
      } else {
        cardEl.setAttribute('data-bullet-shape', card.bulletShape ?? 'none');
      }
    });
  }, [
    normalizedBase,
    baseTemplateId,
    miniatureMode,
    previewMode,
    activeSectionType,
    selectedProjectId,
    effectiveRevealStyle,
    effectiveStaggerMs,
  ]);

  // Synchronize reveal & replay lifecycle with @beta/effects
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const revealNodes = Array.from(
      root.querySelectorAll<HTMLElement>('[data-beta-reveal]'),
    );

    if (effectiveRevealStyle === 'none') {
      prevReplayKeyRef.current = replayKey;
      revealNodes.forEach((node) => {
        node.removeAttribute('data-beta-resetting');
        node.classList.add('is-in', 'is-revealed');
      });
      return;
    }

    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
    let observer: IntersectionObserver | undefined;
    let scrollBound = false;

    const markNodeRevealed = (node: HTMLElement) => {
      node.classList.add('is-in', 'is-revealed');
      observer?.unobserve(node);
    };

    const handleScroll = () => {
      revealNodes.forEach((node) => {
        if (!node.classList.contains('is-in') && isNearOrAboveViewport(node)) {
          markNodeRevealed(node);
        }
      });
    };

    const cleanup = () => {
      if (observer) {
        observer.disconnect();
        observer = undefined;
      }
      if (scrollBound && typeof window !== 'undefined') {
        window.removeEventListener('scroll', handleScroll);
        scrollBound = false;
      }
      if (fallbackTimer !== undefined) {
        clearTimeout(fallbackTimer);
        fallbackTimer = undefined;
      }
    };

    const startCycle = () => {
      if (cancelled) return;
      if (typeof IntersectionObserver === 'undefined') {
        revealNodes.forEach(markNodeRevealed);
        return;
      }

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const target = entry.target as HTMLElement;
            if (entry.isIntersecting) {
              markNodeRevealed(target);
              continue;
            }
            const rect = entry.boundingClientRect;
            const vh =
              window.innerHeight || document.documentElement?.clientHeight || 0;
            if ((rect.width > 0 || rect.height > 0) && rect.top <= vh + 24) {
              markNodeRevealed(target);
            }
          }
        },
        { threshold: 0.05, rootMargin: '0px 0px -16px 0px' },
      );

      revealNodes.forEach((node) => {
        if (isNearOrAboveViewport(node)) {
          markNodeRevealed(node);
        } else {
          observer?.observe(node);
        }
      });

      if (typeof window !== 'undefined') {
        window.addEventListener('scroll', handleScroll, { passive: true });
        scrollBound = true;
      }

      fallbackTimer = setTimeout(() => {
        if (cancelled) return;
        revealNodes.forEach(markNodeRevealed);
        cleanup();
      }, 1700);
    };

    if (prevReplayKeyRef.current !== replayKey) {
      revealNodes.forEach((node) => {
        node.setAttribute('data-beta-resetting', 'true');
        node.classList.remove('is-in', 'is-revealed');
      });

      if (
        typeof window !== 'undefined' &&
        typeof window.requestAnimationFrame === 'function'
      ) {
        raf1 = window.requestAnimationFrame(() => {
          if (cancelled) return;
          raf2 = window.requestAnimationFrame(() => {
            if (cancelled) return;
            prevReplayKeyRef.current = replayKey;
            revealNodes.forEach((node) =>
              node.removeAttribute('data-beta-resetting'),
            );
            startCycle();
          });
        });
      } else {
        prevReplayKeyRef.current = replayKey;
        revealNodes.forEach((node) =>
          node.removeAttribute('data-beta-resetting'),
        );
        startCycle();
      }
    } else {
      revealNodes.forEach((node) =>
        node.removeAttribute('data-beta-resetting'),
      );
      startCycle();
    }

    return () => {
      cancelled = true;
      if (
        typeof window !== 'undefined' &&
        typeof window.cancelAnimationFrame === 'function'
      ) {
        if (raf1) window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
      }
      cleanup();
    };
  }, [effectiveRevealStyle, replayKey, normalizedBase]);

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (miniatureMode) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const projEl = target.closest<HTMLElement>('[data-project-id]');
    if (projEl?.dataset.projectId) {
      onSelectProject?.(projEl.dataset.projectId);
    }

    const secEl = target.closest<HTMLElement>('[data-section-type]');
    if (secEl?.dataset.sectionType) {
      const secType = secEl.dataset.sectionType as PortfolioSection['type'];
      const idx = normalizedBase.sections.findIndex((s) => s.type === secType);
      onSelectSection?.(secType, idx >= 0 ? idx : undefined);
    }
  };

  const standaloneAttrs = standalone
    ? {
        'data-testid': !miniatureMode ? 'beta-rendered-portfolio' : undefined,
        'data-beta-archetype': doc.betaArchetype,
        'data-base-template': baseTemplateId,
        'data-reveal-style': effectiveRevealStyle,
        'data-transition-preset': config.transitionPreset,
        'data-card-elevation':
          config.cardElevation && !prefersReducedMotion ? 'true' : 'false',
      }
    : {};

  return (
    <div
      ref={rootRef}
      {...standaloneAttrs}
      onClickCapture={handleClickCapture}
      className="beta-temp-bridge relative w-full max-w-full min-w-0 overflow-x-clip"
    >
      {baseTemplateId === 'medical-ruby' && missingRubyRibbon && (
        <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 lg:px-8">
          <div
            data-testid="medical-ruby-ribbon"
            className="medical-ribbon rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm"
            style={{
              backgroundColor: normalizedBase.theme.primaryColor,
              borderColor: normalizedBase.theme.secondaryColor,
            }}
          >
            HỒ SƠ NĂNG LỰC Y DƯỢC • MEDICAL RUBY
          </div>
        </div>
      )}

      {baseTemplateId === 'pedagogical-rose' ? (
        <TemplateShell
          key={baseTemplateId}
          document={normalizedBase}
          archetypeId="pedagogical-rose"
          editable={false}
        />
      ) : (
        <PortfolioRenderer
          key={baseTemplateId}
          document={normalizedBase}
          editable={false}
        />
      )}
    </div>
  );
}
