'use client';

import React from 'react';
import { useBetaPortfolioStore } from '@beta/core/store';
import { BetaTemplateRenderer } from '@beta/templates';

export function BetaStudioCanvas() {
  const document = useBetaPortfolioStore((state) => state.document);
  const activeSectionId = useBetaPortfolioStore(
    (state) => state.activeSectionId,
  );
  const activeSectionIndex = useBetaPortfolioStore(
    (state) => state.activeSectionIndex,
  );
  const selectedProjectId = useBetaPortfolioStore(
    (state) => state.selectedProjectId,
  );
  const replayKey = useBetaPortfolioStore((state) => state.replayKey);

  const setActiveSectionId = useBetaPortfolioStore(
    (state) => state.setActiveSectionId,
  );
  const setActiveSectionIndex = useBetaPortfolioStore(
    (state) => state.setActiveSectionIndex,
  );
  const setSelectedProjectId = useBetaPortfolioStore(
    (state) => state.setSelectedProjectId,
  );
  const updateSection = useBetaPortfolioStore((state) => state.updateSection);
  const updateProject = useBetaPortfolioStore((state) => state.updateProject);

  return (
    <section
      data-testid="beta-studio-canvas"
      data-selected-project-id={selectedProjectId ?? ''}
      className="min-w-0 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs lg:col-span-8"
    >
      <BetaTemplateRenderer
        doc={document}
        editable
        activeSectionIndex={activeSectionIndex}
        activeSectionType={activeSectionId}
        selectedProjectId={selectedProjectId}
        onSelectSection={(type, index) => {
          setActiveSectionId(type);
          if (typeof index === 'number') {
            setActiveSectionIndex(index);
          }
        }}
        onSelectProject={(projectId) => {
          setSelectedProjectId(projectId);
          setActiveSectionId('projects');
        }}
        onUpdateSection={updateSection}
        onUpdateProject={updateProject}
        replayKey={replayKey}
      />
    </section>
  );
}
