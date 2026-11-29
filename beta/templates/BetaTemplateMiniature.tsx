'use client';

import React, { useMemo } from 'react';
import {
  BETA_SAMPLE_ASSIGNMENT_PORTFOLIO,
  getRecommendedThemeForBetaArchetype,
} from '@beta/core/catalog';
import {
  resolveBaseTemplateId,
  type BetaPortfolioDocument,
  type BetaTemplateMeta,
  type PortfolioSection,
} from '@beta/core/types';
import { BetaTemplateRenderer } from './BetaTemplateRenderer';
import { safeCssColor } from './shared/sanitize';

export interface BetaTemplateMiniatureProps {
  meta: BetaTemplateMeta;
  sampleDoc?: BetaPortfolioDocument;
  className?: string;
}

export function BetaTemplateMiniature({
  meta,
  sampleDoc = BETA_SAMPLE_ASSIGNMENT_PORTFOLIO,
  className = '',
}: BetaTemplateMiniatureProps) {
  const miniDoc = useMemo<BetaPortfolioDocument>(() => {
    const recommendedTheme = getRecommendedThemeForBetaArchetype(meta.id);
    const baseTemplateId = resolveBaseTemplateId(meta.id);

    const trimmedSections: PortfolioSection[] = sampleDoc.base.sections.map(
      (sec) => {
        if (sec.type === 'projects') {
          return {
            ...sec,
            projects: sec.projects.slice(0, 2),
          };
        }
        return sec;
      },
    );

    return {
      ...sampleDoc,
      betaArchetype: meta.id,
      motion: {
        ...sampleDoc.motion,
        revealStyle: 'none',
        cardElevation: false,
        enableReplay: false,
        enableHswControls: false,
      },
      base: {
        ...sampleDoc.base,
        templateId: baseTemplateId,
        theme: {
          ...sampleDoc.base.theme,
          ...recommendedTheme,
          effects: {
            enableFloat: false,
            enableGlow: false,
            enableTilt: false,
            enableSparkles: false,
            enableParallax: false,
            revealVariant: 'none',
          },
        },
        sections: trimmedSections,
      },
    };
  }, [meta.id, sampleDoc]);

  const accent = safeCssColor(meta.accentHex, '#7B4B2A') ?? '#7B4B2A';

  return (
    <div
      className={`group overflow-hidden rounded-[20px] border border-stone-200 bg-white shadow-xs transition-all duration-200 ${className}`}
    >
      {/* TopFolio #mau browser-chrome bar */}
      <div className="flex items-center justify-between gap-2 border-b border-stone-200/80 bg-stone-50 px-3 py-2 text-[11px]">
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
        </div>

        <span className="min-w-0 truncate rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] text-stone-500 ring-1 ring-stone-200/80">
          {meta.id}.beta.edu
        </span>

        <span
          className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
          style={{
            backgroundColor: `${accent}18`,
            color: accent,
          }}
        >
          {meta.isOriginalTemp ? 'Nền gốc' : 'TopFolio v2'}
        </span>
      </div>

      {/* Scaled 16:10 live miniature viewport */}
      <div
        data-testid={`beta-template-miniature-${meta.id}`}
        className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100 select-none"
      >
        <div className="beta-mini-viewport absolute inset-0">
          <div className="beta-mini-scaled-canvas" aria-hidden="true">
            <BetaTemplateRenderer
              doc={miniDoc}
              previewMode
              miniatureMode
            />
          </div>
        </div>
      </div>
    </div>
  );
}
