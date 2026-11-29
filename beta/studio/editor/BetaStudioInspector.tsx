'use client';

import React from 'react';
import { useBetaPortfolioStore } from '@beta/core/store';
import { AboutInspectorPanel } from './AboutInspectorPanel';
import { ConclusionInspectorPanel } from './ConclusionInspectorPanel';
import { EducationExperienceInspectorPanel } from './EducationExperienceInspectorPanel';
import { HeroInspectorPanel } from './HeroInspectorPanel';
import { MotionInspectorPanel } from './MotionInspectorPanel';
import { ProjectsInspectorPanel } from './ProjectsInspectorPanel';
import { SkillsInspectorPanel } from './SkillsInspectorPanel';

const SECTION_TABS: ReadonlyArray<{ type: string; label: string }> = [
  { type: 'hero', label: 'Mở đầu' },
  { type: 'about', label: 'Giới thiệu' },
  { type: 'skills', label: 'Kỹ năng' },
  { type: 'projects', label: 'Bài tập' },
  { type: 'contact', label: 'Lời kết & LH' },
];

export function BetaStudioInspector() {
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

  const setActiveSectionId = useBetaPortfolioStore(
    (state) => state.setActiveSectionId,
  );
  const setSelectedProjectId = useBetaPortfolioStore(
    (state) => state.setSelectedProjectId,
  );
  const updateSection = useBetaPortfolioStore((state) => state.updateSection);
  const updateProject = useBetaPortfolioStore((state) => state.updateProject);

  const resolvedIndex = (() => {
    const byType = document.base.sections.findIndex(
      (sec) => sec.type === activeSectionId,
    );
    if (byType >= 0) return byType;
    if (
      typeof activeSectionIndex === 'number' &&
      activeSectionIndex >= 0 &&
      activeSectionIndex < document.base.sections.length
    ) {
      return activeSectionIndex;
    }
    return 0;
  })();

  const activeSection = document.base.sections[resolvedIndex];

  return (
    <aside
      data-testid="beta-studio-inspector"
      data-active-section={activeSectionId}
      className="min-w-0 space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto"
    >
      {/* Always-accessible Motion & Transition panel (`T1-STU-06`) */}
      <MotionInspectorPanel />

      {/* Section Switcher Tabs */}
      <div className="flex flex-wrap gap-1.5 border-y border-stone-100 py-2.5">
        {SECTION_TABS.map((tab) => {
          const exists = document.base.sections.some((s) => s.type === tab.type);
          if (!exists) return null;
          const active = activeSectionId === tab.type;
          return (
            <button
              key={tab.type}
              type="button"
              onClick={() => setActiveSectionId(tab.type)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                active
                  ? 'bg-stone-900 text-white'
                  : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Section Inspector */}
      {activeSection?.type === 'hero' && (
        <HeroInspectorPanel
          section={activeSection}
          onChange={(next) => updateSection(resolvedIndex, next)}
        />
      )}

      {activeSection?.type === 'about' && (
        <AboutInspectorPanel
          section={activeSection}
          onChange={(next) => updateSection(resolvedIndex, next)}
        />
      )}

      {activeSection?.type === 'skills' && (
        <SkillsInspectorPanel
          section={activeSection}
          onChange={(next) => updateSection(resolvedIndex, next)}
        />
      )}

      {activeSection?.type === 'projects' && (
        <ProjectsInspectorPanel
          section={activeSection}
          selectedProjectId={selectedProjectId}
          onSelectProject={setSelectedProjectId}
          onUpdateProject={updateProject}
        />
      )}

      {activeSection?.type === 'contact' && (
        <ConclusionInspectorPanel
          section={activeSection}
          onChange={(next) => updateSection(resolvedIndex, next)}
        />
      )}

      {(activeSection?.type === 'education' ||
        activeSection?.type === 'experience') && (
        <EducationExperienceInspectorPanel
          section={activeSection}
          onChange={(next) => updateSection(resolvedIndex, next)}
        />
      )}
    </aside>
  );
}
