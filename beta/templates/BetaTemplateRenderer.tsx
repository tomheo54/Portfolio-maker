'use client';

import React, { useMemo } from 'react';
import {
  BetaArchetypeIdSchema,
  isOriginalTempArchetype,
  resolveBaseTemplateId,
  type BetaArchetypeId,
  type BetaMotionConfig,
  type BetaPortfolioDocument,
  type ProjectItem,
  type PortfolioSection,
} from '@beta/core/types';
import {
  BetaMotionProvider,
  PageTransitionShell,
  useBetaMotion,
} from '@beta/effects';
import { AcademicBentoTemplate } from './archetypes/AcademicBentoTemplate';
import { AcademicPrintCvTemplate } from './archetypes/AcademicPrintCvTemplate';
import { AssignmentDossierTemplate } from './archetypes/AssignmentDossierTemplate';
import { EditorialMagazineTemplate } from './archetypes/EditorialMagazineTemplate';
import { StudyScrapbookTemplate } from './archetypes/StudyScrapbookTemplate';
import { SwissCaseStudyTemplate } from './archetypes/SwissCaseStudyTemplate';
import { TempArchetypeBridge } from './TempArchetypeBridge';
import {
  BetaInlineEditProvider,
  type BetaInlineEditContextValue,
} from './shared/BetaInlineEditContext';
import { BetaTableOfContents } from './shared/BetaTableOfContents';
import './shared/beta-templates.css';

export interface BetaTemplateRendererProps {
  doc: BetaPortfolioDocument;
  editable?: boolean;
  activeSectionIndex?: number | null;
  activeSectionType?: string | null;
  selectedProjectId?: string | null;
  onSelectSection?: (type: PortfolioSection['type'], index?: number) => void;
  onSelectProject?: (projectId: string) => void;
  previewMode?: boolean;
  miniatureMode?: boolean;
  replayKey?: number;
  className?: string;
  onUpdateSection?: (index: number, section: PortfolioSection) => void;
  onUpdateProject?: (projectId: string, partial: Partial<ProjectItem>) => void;
}

function BetaRenderedPortfolioInner({
  doc,
  resolvedArchetype,
  editable,
  activeSectionType,
  selectedProjectId,
  onSelectSection,
  onSelectProject,
  previewMode = false,
  miniatureMode = false,
  className = '',
}: {
  doc: BetaPortfolioDocument;
  resolvedArchetype: BetaArchetypeId;
  editable: boolean;
  activeSectionType?: string | null;
  selectedProjectId?: string | null;
  onSelectSection?: (type: PortfolioSection['type'], index?: number) => void;
  onSelectProject?: (projectId: string) => void;
  previewMode?: boolean;
  miniatureMode?: boolean;
  className?: string;
}) {
  const { config, prefersReducedMotion } = useBetaMotion();

  const effectiveRevealStyle =
    miniatureMode || prefersReducedMotion ? 'none' : config.revealStyle;
  const cardElevationValue =
    config.cardElevation && !prefersReducedMotion ? 'true' : 'false';
  const baseTemplateId = resolveBaseTemplateId(resolvedArchetype);

  const renderArchetype = () => {
    if (isOriginalTempArchetype(resolvedArchetype)) {
      return (
        <TempArchetypeBridge
          key={resolvedArchetype}
          doc={doc}
          onSelectSection={onSelectSection}
          onSelectProject={onSelectProject}
          activeSectionType={activeSectionType}
          selectedProjectId={selectedProjectId}
          previewMode={previewMode}
          miniatureMode={miniatureMode}
          standalone={false}
        />
      );
    }

    const commonProps = {
      doc,
      activeSectionType,
      selectedProjectId,
      onSelectSection,
      onSelectProject,
      previewMode,
      miniatureMode,
    };

    switch (resolvedArchetype) {
      case 'assignment-dossier':
        return <AssignmentDossierTemplate {...commonProps} />;
      case 'study-scrapbook':
        return <StudyScrapbookTemplate {...commonProps} />;
      case 'swiss-casestudy':
        return <SwissCaseStudyTemplate {...commonProps} />;
      case 'academic-bento':
        return <AcademicBentoTemplate {...commonProps} />;
      case 'editorial-magazine':
        return <EditorialMagazineTemplate {...commonProps} />;
      case 'academic-print-cv':
        return <AcademicPrintCvTemplate {...commonProps} />;
      default:
        return <AssignmentDossierTemplate {...commonProps} />;
    }
  };

  return (
    <div
      data-testid={!miniatureMode ? 'beta-rendered-portfolio' : undefined}
      data-beta-inline-edit-enabled={editable ? 'true' : 'false'}
      data-beta-archetype={resolvedArchetype}
      data-base-template={baseTemplateId}
      data-reveal-style={effectiveRevealStyle}
      data-transition-preset={config.transitionPreset}
      data-card-elevation={cardElevationValue}
      className={`beta-portfolio-root relative w-full max-w-full min-w-0 ${className}`}
    >
      {!miniatureMode && doc.base.theme.tableOfContents && (
        <BetaTableOfContents
          sections={doc.base.sections}
          config={doc.base.theme.tableOfContents}
        />
      )}
      {renderArchetype()}
    </div>
  );
}

export function BetaTemplateRenderer({
  doc,
  editable = false,
  activeSectionIndex = null,
  activeSectionType = null,
  selectedProjectId = null,
  onSelectSection,
  onSelectProject,
  previewMode = false,
  miniatureMode = false,
  replayKey = 0,
  className = '',
  onUpdateSection,
  onUpdateProject,
}: BetaTemplateRendererProps) {
  const resolvedArchetype = useMemo<BetaArchetypeId>(() => {
    const parsed = BetaArchetypeIdSchema.safeParse(doc.betaArchetype);
    return parsed.success ? parsed.data : 'canva-editorial';
  }, [doc.betaArchetype]);

  const normalizedDoc = useMemo<BetaPortfolioDocument>(() => {
    if (resolvedArchetype === doc.betaArchetype) return doc;
    return {
      ...doc,
      betaArchetype: resolvedArchetype,
    };
  }, [doc, resolvedArchetype]);

  const effectiveMotion = useMemo<BetaMotionConfig>(() => {
    if (miniatureMode) {
      return {
        ...normalizedDoc.motion,
        revealStyle: 'none',
        cardElevation: false,
        enableReplay: false,
        enableHswControls: false,
      };
    }
    return normalizedDoc.motion;
  }, [normalizedDoc.motion, miniatureMode]);

  const inlineEditEnabled =
    editable &&
    !isOriginalTempArchetype(resolvedArchetype) &&
    Boolean(onUpdateSection && onUpdateProject);
  const inlineEditContext: BetaInlineEditContextValue = {
    editable: inlineEditEnabled,
    updateSection: onUpdateSection,
    updateProject: onUpdateProject,
  };

  const resolvedActiveSectionType = useMemo(() => {
    if (activeSectionType) return activeSectionType;
    if (
      typeof activeSectionIndex === 'number' &&
      activeSectionIndex >= 0 &&
      activeSectionIndex < normalizedDoc.base.sections.length
    ) {
      return normalizedDoc.base.sections[activeSectionIndex].type;
    }
    return null;
  }, [activeSectionType, activeSectionIndex, normalizedDoc.base.sections]);

  return (
    <BetaInlineEditProvider value={inlineEditContext}>
      <BetaMotionProvider config={effectiveMotion} replayKey={replayKey}>
        <PageTransitionShell
          preset={effectiveMotion.transitionPreset}
          activeKey={resolvedArchetype}
        >
          <BetaRenderedPortfolioInner
            doc={normalizedDoc}
            resolvedArchetype={resolvedArchetype}
            editable={inlineEditEnabled}
            activeSectionType={resolvedActiveSectionType}
            selectedProjectId={selectedProjectId}
            onSelectSection={onSelectSection}
            onSelectProject={onSelectProject}
            previewMode={previewMode}
            miniatureMode={miniatureMode}
            className={className}
          />
        </PageTransitionShell>
      </BetaMotionProvider>
    </BetaInlineEditProvider>
  );
}
