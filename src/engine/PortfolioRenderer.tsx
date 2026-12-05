'use client';

import React from 'react';
import type { PortfolioDocument } from '@/schema/portfolio.schema';
import {
  CanvaEditorialTemplate,
  BentoGridTemplate,
  FramerMinimalTemplate,
  CreativeShowcaseTemplate,
  GrowthMarketerTemplate,
  TechDeveloperTemplate,
  MedicalRubyTemplate,
  ClinicalNavyTemplate,
  ContentCreatorTemplate,
  EducationalTerracottaTemplate,
  PedagogicalMauveTemplate,
  TemplateShell,
  FolioFlowTemplate,
  StudioAtelierTemplate,
  ContourTelemetryTemplate,
  CyberLanyardTemplate,
  KineticGalleryTemplate,
} from '@/templates/archetypes';

export interface PortfolioRendererProps {
  document: PortfolioDocument;
  editable?: boolean;
  activeSectionIndex?: number | null;
  onSelectSection?: (index: number) => void;
  onRegenerateProjectImage?: (
    projectId: string,
    customPrompt?: string
  ) => Promise<void>;
  onSwitchProjectImageSource?: (
    projectId: string,
    mode: 'docx' | 'ai'
  ) => void;
  generatingProjectId?: string | null;
}

export function PortfolioRenderer({
  document,
  editable = false,
  activeSectionIndex = null,
  onSelectSection,
  onRegenerateProjectImage,
  onSwitchProjectImageSource,
  generatingProjectId = null,
}: PortfolioRendererProps) {
  const sharedProps = {
    document,
    editable,
    activeSectionIndex,
    onSelectSection,
    onRegenerateProjectImage,
    onSwitchProjectImageSource,
    generatingProjectId,
  };

  switch (document.templateId) {
    case 'canva-editorial':
      return <CanvaEditorialTemplate {...sharedProps} />;
    case 'bento-grid':
      return <BentoGridTemplate {...sharedProps} />;
    case 'framer-minimal':
      return <FramerMinimalTemplate {...sharedProps} />;
    case 'creative-showcase':
      return <CreativeShowcaseTemplate {...sharedProps} />;
    case 'growth-marketer':
      return <GrowthMarketerTemplate {...sharedProps} />;
    case 'tech-developer':
      return <TechDeveloperTemplate {...sharedProps} />;
    case 'medical-ruby':
      return <MedicalRubyTemplate {...sharedProps} />;
    case 'clinical-navy':
      return <ClinicalNavyTemplate {...sharedProps} />;
    case 'content-creator':
      return <ContentCreatorTemplate {...sharedProps} />;
    case 'educational-terracotta':
      return <EducationalTerracottaTemplate {...sharedProps} />;
    case 'pedagogical-mauve':
    case 'pedagogical-rose':
      return <PedagogicalMauveTemplate {...sharedProps} />;
    case 'assignment-dossier':
    case 'study-scrapbook':
    case 'swiss-casestudy':
    case 'academic-bento':
    case 'editorial-magazine':
    case 'academic-print-cv':
    case 'warm-editorial':
    case 'creative-bold':
    case 'minimal-chic':
    case 'vibrant-student':
    case 'artistic-organic':
    case 'academic-presentation':
    case 'oceanic-teal':
      return <TemplateShell {...sharedProps} archetypeId={document.templateId} />;
    case 'folio-flow':
      return <FolioFlowTemplate {...sharedProps} />;
    case 'studio-atelier':
      return <StudioAtelierTemplate {...sharedProps} />;
    case 'contour-telemetry':
      return <ContourTelemetryTemplate {...sharedProps} />;
    case 'cyber-lanyard':
      return <CyberLanyardTemplate {...sharedProps} />;
    case 'kinetic-gallery':
      return <KineticGalleryTemplate {...sharedProps} />;
    default:
      return <CanvaEditorialTemplate {...sharedProps} />;
  }
}
