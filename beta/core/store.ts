'use client';

import { create } from 'zustand';
import { arrayMove } from '@dnd-kit/sortable';
import { getArchetypeDefaultVariants } from '@/templates/archetypes/archetypeStyles';
import {
  BETA_SAMPLE_ASSIGNMENT_PORTFOLIO,
  getRecommendedThemeForBetaArchetype,
} from './catalog';
import {
  applyDocxSummaryToBetaDoc,
  type ApplyDocxSummaryOptions,
} from './docx-adapter';
import {
  deleteBetaDraft,
  getActiveBetaDraftId,
  listBetaDrafts,
  MAX_BETA_HISTORY_SNAPSHOTS,
  pruneFutureSnapshots,
  pruneHistorySnapshots,
  readBetaDraft,
  setSelectedBetaTemplateId,
  writeBetaDraft,
  type BetaDraftMetadata,
  type BetaDraftRecord,
} from './storage';
import {
  resolveBaseTemplateId,
  type BetaArchetypeId,
  type BetaMotionConfig,
  type BetaPortfolioDocument,
  type PortfolioSection,
  type ProfileOwner,
  type ProjectItem,
  type ProjectMediaItem,
  type ThemeConfig,
} from './types';

export type BetaViewportMode = 'desktop' | 'tablet' | 'mobile';
export type BetaResolutionPreset = '1440x900' | '1920x1080' | '1280x800';
export type BetaAutoSaveStatus =
  | 'idle'
  | 'pending'
  | 'saving'
  | 'saved'
  | 'error';

function extractDocxPoolFromBetaDoc(
  doc: BetaPortfolioDocument,
): Record<string, ProjectMediaItem[]> {
  const pool: Record<string, ProjectMediaItem[]> = {};
  for (const sec of doc.base.sections) {
    if (sec.type !== 'projects') continue;
    for (const proj of sec.projects) {
      const docxMedia = proj.media.filter(
        (item) => item.sourceType === 'docx-extracted',
      );
      if (docxMedia.length > 0) {
        pool[proj.id] = docxMedia;
      }
    }
  }
  return pool;
}

function getFirstProjectId(doc: BetaPortfolioDocument): string | null {
  const projectsSec = doc.base.sections.find((s) => s.type === 'projects');
  if (!projectsSec || projectsSec.type !== 'projects') return null;
  return projectsSec.projects[0]?.id ?? null;
}

function getSectionIdAtIndex(
  doc: BetaPortfolioDocument,
  index: number | null,
): string {
  if (index === null || index < 0 || index >= doc.base.sections.length) {
    return doc.base.sections[0]?.type ?? 'hero';
  }
  return doc.base.sections[index].type;
}

let lastEditKey = '';
let lastEditTimestamp = 0;

function pushBetaHistory(
  state: BetaPortfolioStoreState,
  nextDoc: BetaPortfolioDocument,
  coalesceKey?: string,
): Pick<
  BetaPortfolioStoreState,
  'document' | 'betaArchetype' | 'motion' | 'history' | 'future' | 'autoSaveStatus'
> {
  const now = Date.now();
  const stampedDoc: BetaPortfolioDocument = {
    ...nextDoc,
    updatedAt: new Date(now).toISOString(),
  };

  if (
    coalesceKey &&
    coalesceKey === lastEditKey &&
    now - lastEditTimestamp < 800 &&
    state.history.length > 0
  ) {
    lastEditTimestamp = now;
    return {
      document: stampedDoc,
      betaArchetype: stampedDoc.betaArchetype,
      motion: stampedDoc.motion,
      history: pruneHistorySnapshots(state.history),
      future: [],
      autoSaveStatus: 'pending',
    };
  }

  lastEditKey = coalesceKey ?? '';
  lastEditTimestamp = now;

  return {
    document: stampedDoc,
    betaArchetype: stampedDoc.betaArchetype,
    motion: stampedDoc.motion,
    history: [...state.history, state.document].slice(
      -MAX_BETA_HISTORY_SNAPSHOTS,
    ),
    future: [],
    autoSaveStatus: 'pending',
  };
}

export interface BetaPortfolioStoreState {
  document: BetaPortfolioDocument;
  betaArchetype: BetaArchetypeId;
  motion: BetaMotionConfig;
  activeSectionId: string;
  activeSectionIndex: number | null;
  selectedProjectId: string | null;
  viewportMode: BetaViewportMode;
  resolutionPreset: BetaResolutionPreset;
  replayKey: number;
  history: BetaPortfolioDocument[];
  future: BetaPortfolioDocument[];
  activeDraftId: string | null;
  autoSaveStatus: BetaAutoSaveStatus;
  lastSavedAt: string | null;
  lastError: string | null;
  docxExtractedPool: Record<string, ProjectMediaItem[]>;

  setDocument: (doc: BetaPortfolioDocument) => void;
  undo: () => void;
  redo: () => void;
  resetToSample: () => void;
  setActiveSectionId: (sectionId: string) => void;
  setActiveSectionIndex: (index: number | null) => void;
  setSelectedProjectId: (projectId: string | null) => void;
  setViewportMode: (mode: BetaViewportMode) => void;
  setResolutionPreset: (preset: BetaResolutionPreset) => void;
  triggerReplay: () => void;
  switchTemplatePreserveContent: (
    archetypeId: BetaArchetypeId,
    options?: { applyRecommendedPalette?: boolean },
  ) => void;
  updateMotionConfig: (partial: Partial<BetaMotionConfig>) => void;
  updateTheme: (partial: Partial<ThemeConfig>) => void;
  updateSection: (index: number, nextSection: PortfolioSection) => void;
  updateProject: (projectId: string, partial: Partial<ProjectItem>) => void;
  reorderSections: (oldIdx: number, newIdx: number) => void;
  reorderProjects: (secIdx: number, oldIdx: number, newIdx: number) => void;
  swapProjectLayout: (projectId: string) => void;
  updateProfileOwner: (partial: Partial<ProfileOwner>) => void;
  applyDocxSummary: (options: ApplyDocxSummaryOptions) => void;
  saveCurrentDraft: (metadata?: BetaDraftMetadata) => Promise<string | null>;
  loadDraftById: (id?: string | null) => Promise<BetaDraftRecord | null>;
  listDrafts: () => Promise<BetaDraftRecord[]>;
  deleteDraft: (id: string) => Promise<void>;
}

const INITIAL_DOC = BETA_SAMPLE_ASSIGNMENT_PORTFOLIO;

export const useBetaPortfolioStore = create<BetaPortfolioStoreState>(
  (set, get) => ({
    document: INITIAL_DOC,
    betaArchetype: INITIAL_DOC.betaArchetype,
    motion: INITIAL_DOC.motion,
    activeSectionId: getSectionIdAtIndex(INITIAL_DOC, 0),
    activeSectionIndex: 0,
    selectedProjectId: getFirstProjectId(INITIAL_DOC),
    viewportMode: 'desktop',
    resolutionPreset: '1440x900',
    replayKey: 0,
    history: [],
    future: [],
    activeDraftId: getActiveBetaDraftId(),
    autoSaveStatus: 'idle',
    lastSavedAt: null,
    lastError: null,
    docxExtractedPool: extractDocxPoolFromBetaDoc(INITIAL_DOC),

    setDocument: (doc) =>
      set((state) => {
        const nextIndex =
          state.activeSectionIndex !== null
            ? Math.min(
                state.activeSectionIndex,
                Math.max(doc.base.sections.length - 1, 0),
              )
            : null;
        return {
          ...pushBetaHistory(state, doc, 'set-document'),
          activeSectionIndex: nextIndex,
          activeSectionId: getSectionIdAtIndex(doc, nextIndex),
          selectedProjectId: getFirstProjectId(doc),
          docxExtractedPool: extractDocxPoolFromBetaDoc(doc),
          lastError: null,
        };
      }),

    undo: () =>
      set((state) => {
        if (state.history.length === 0) return state;
        lastEditKey = '';
        const previous = state.history[state.history.length - 1];
        const clampedIndex =
          state.activeSectionIndex !== null
            ? Math.min(
                state.activeSectionIndex,
                Math.max(previous.base.sections.length - 1, 0),
              )
            : null;
        return {
          document: previous,
          betaArchetype: previous.betaArchetype,
          motion: previous.motion,
          history: pruneHistorySnapshots(state.history.slice(0, -1)),
          future: pruneFutureSnapshots([state.document, ...state.future]),
          activeSectionIndex: clampedIndex,
          activeSectionId: getSectionIdAtIndex(previous, clampedIndex),
          autoSaveStatus: 'pending',
        };
      }),

    redo: () =>
      set((state) => {
        if (state.future.length === 0) return state;
        lastEditKey = '';
        const next = state.future[0];
        const clampedIndex =
          state.activeSectionIndex !== null
            ? Math.min(
                state.activeSectionIndex,
                Math.max(next.base.sections.length - 1, 0),
              )
            : null;
        return {
          document: next,
          betaArchetype: next.betaArchetype,
          motion: next.motion,
          history: pruneHistorySnapshots([...state.history, state.document]),
          future: pruneFutureSnapshots(state.future.slice(1)),
          activeSectionIndex: clampedIndex,
          activeSectionId: getSectionIdAtIndex(next, clampedIndex),
          autoSaveStatus: 'pending',
        };
      }),

    resetToSample: () =>
      set((state) => {
        const freshSample: BetaPortfolioDocument = {
          ...BETA_SAMPLE_ASSIGNMENT_PORTFOLIO,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...pushBetaHistory(state, freshSample),
          activeSectionIndex: 0,
          activeSectionId: getSectionIdAtIndex(freshSample, 0),
          selectedProjectId: getFirstProjectId(freshSample),
          docxExtractedPool: extractDocxPoolFromBetaDoc(freshSample),
          lastError: null,
        };
      }),

    setActiveSectionId: (sectionId) =>
      set((state) => {
        const idx = state.document.base.sections.findIndex(
          (sec) => sec.type === sectionId,
        );
        return {
          activeSectionId: sectionId,
          activeSectionIndex: idx >= 0 ? idx : state.activeSectionIndex,
        };
      }),

    setActiveSectionIndex: (index) =>
      set((state) => ({
        activeSectionIndex: index,
        activeSectionId: getSectionIdAtIndex(state.document, index),
      })),

    setSelectedProjectId: (projectId) => set({ selectedProjectId: projectId }),

    setViewportMode: (mode) => set({ viewportMode: mode }),

    setResolutionPreset: (preset) => set({ resolutionPreset: preset }),

    triggerReplay: () =>
      set((state) => ({ replayKey: state.replayKey + 1 })),

    switchTemplatePreserveContent: (archetypeId, options) => {
      setSelectedBetaTemplateId(archetypeId);
      set((state) => {
        const current = state.document;
        const baseTemplateId = resolveBaseTemplateId(archetypeId);
        const defaultVariants = getArchetypeDefaultVariants(baseTemplateId);
        const applyPalette = options?.applyRecommendedPalette !== false;
        const recommendedTheme = applyPalette
          ? getRecommendedThemeForBetaArchetype(archetypeId)
          : current.base.theme;

        const nextTheme: ThemeConfig = applyPalette
          ? {
              ...recommendedTheme,
              ...(current.base.theme.tableOfContents
                ? { tableOfContents: current.base.theme.tableOfContents }
                : {}),
              ...(current.base.theme.effects
                ? { effects: current.base.theme.effects }
                : {}),
              ...(current.base.theme.backgroundIllustration
                ? {
                    backgroundIllustration:
                      current.base.theme.backgroundIllustration,
                  }
                : {}),
            }
          : current.base.theme;

        const nextSections = current.base.sections.map((section) => {
          if (section.type === 'hero') {
            return { ...section, variant: defaultVariants.hero };
          }
          if (section.type === 'about') {
            return { ...section, variant: defaultVariants.about };
          }
          if (section.type === 'projects') {
            return { ...section, variant: defaultVariants.projects };
          }
          return section;
        });

        const nextDoc: BetaPortfolioDocument = {
          ...current,
          betaArchetype: archetypeId,
          base: {
            ...current.base,
            templateId: baseTemplateId,
            theme: nextTheme,
            sections: nextSections,
          },
        };

        return {
          ...pushBetaHistory(state, nextDoc, `template-${archetypeId}`),
          lastError: null,
        };
      });
    },

    updateMotionConfig: (partial) =>
      set((state) => {
        const nextMotion: BetaMotionConfig = {
          ...state.document.motion,
          ...partial,
        };
        const nextDoc: BetaPortfolioDocument = {
          ...state.document,
          motion: nextMotion,
        };
        return pushBetaHistory(state, nextDoc, 'motion-config');
      }),

    updateTheme: (partial) =>
      set((state) => {
        const nextDoc: BetaPortfolioDocument = {
          ...state.document,
          base: {
            ...state.document.base,
            theme: {
              ...state.document.base.theme,
              ...partial,
            },
          },
        };
        return pushBetaHistory(state, nextDoc, 'theme-config');
      }),

    updateSection: (index, nextSection) =>
      set((state) => {
        if (index < 0 || index >= state.document.base.sections.length) {
          return state;
        }
        const nextSections = state.document.base.sections.map((sec, idx) =>
          idx === index ? nextSection : sec,
        );
        const nextDoc: BetaPortfolioDocument = {
          ...state.document,
          base: {
            ...state.document.base,
            sections: nextSections,
          },
        };
        return pushBetaHistory(state, nextDoc, `section-${index}`);
      }),

    updateProject: (projectId, partial) =>
      set((state) => {
        const nextSections = state.document.base.sections.map((section) => {
          if (section.type !== 'projects') return section;
          return {
            ...section,
            projects: section.projects.map((project) =>
              project.id === projectId ? { ...project, ...partial } : project,
            ),
          };
        });
        const nextDoc: BetaPortfolioDocument = {
          ...state.document,
          base: {
            ...state.document.base,
            sections: nextSections,
          },
        };
        return pushBetaHistory(state, nextDoc, `project-${projectId}`);
      }),

    reorderSections: (oldIdx, newIdx) =>
      set((state) => {
        const len = state.document.base.sections.length;
        if (
          oldIdx < 0 ||
          newIdx < 0 ||
          oldIdx >= len ||
          newIdx >= len ||
          oldIdx === newIdx
        ) {
          return state;
        }
        const reordered = arrayMove(state.document.base.sections, oldIdx, newIdx);
        const nextDoc: BetaPortfolioDocument = {
          ...state.document,
          base: {
            ...state.document.base,
            sections: reordered,
          },
        };
        return {
          ...pushBetaHistory(state, nextDoc),
          activeSectionIndex: newIdx,
          activeSectionId: getSectionIdAtIndex(nextDoc, newIdx),
        };
      }),

    reorderProjects: (secIdx, oldIdx, newIdx) =>
      set((state) => {
        const section = state.document.base.sections[secIdx];
        if (!section || section.type !== 'projects') return state;
        const len = section.projects.length;
        if (
          oldIdx < 0 ||
          newIdx < 0 ||
          oldIdx >= len ||
          newIdx >= len ||
          oldIdx === newIdx
        ) {
          return state;
        }
        const reorderedProjects = arrayMove(section.projects, oldIdx, newIdx);
        const nextSections = state.document.base.sections.map((sec, idx) =>
          idx === secIdx && sec.type === 'projects'
            ? { ...sec, projects: reorderedProjects }
            : sec,
        );
        const nextDoc: BetaPortfolioDocument = {
          ...state.document,
          base: {
            ...state.document.base,
            sections: nextSections,
          },
        };
        return pushBetaHistory(state, nextDoc);
      }),

    swapProjectLayout: (projectId) =>
      set((state) => {
        const nextSections = state.document.base.sections.map((section) => {
          if (section.type !== 'projects') return section;
          return {
            ...section,
            projects: section.projects.map((project) => {
              if (project.id !== projectId) return project;
              const currentPos =
                project.mediaPosition ??
                (project.layoutInverted ? 'left' : 'right');
              const nextPos: 'left' | 'right' =
                currentPos === 'left' ? 'right' : 'left';
              return {
                ...project,
                mediaPosition: nextPos,
                layoutInverted: nextPos === 'left',
              };
            }),
          };
        });
        const nextDoc: BetaPortfolioDocument = {
          ...state.document,
          base: {
            ...state.document.base,
            sections: nextSections,
          },
        };
        return pushBetaHistory(state, nextDoc, `swap-${projectId}`);
      }),

    updateProfileOwner: (partial) =>
      set((state) => {
        const existingOwner = state.document.base.profileOwner ?? {
          fullName: 'Họ và Tên',
          roleTitle: 'Hồ sơ Học tập & Năng lực số',
          avatarUrl: '/presets/avatar-mau-01.svg',
          avatarSourceType: 'user-uploaded' as const,
          frameStyle: 'arch-window' as const,
          aspectRatio: '3/4' as const,
        };
        const nextDoc: BetaPortfolioDocument = {
          ...state.document,
          base: {
            ...state.document.base,
            profileOwner: {
              ...existingOwner,
              ...partial,
            },
          },
        };
        return pushBetaHistory(state, nextDoc, 'profile-owner');
      }),

    applyDocxSummary: (options) =>
      set((state) => {
        const nextDoc = applyDocxSummaryToBetaDoc(state.document, options);
        const projectsSecIdx = nextDoc.base.sections.findIndex(
          (s) => s.type === 'projects',
        );
        const nextActiveIdx = projectsSecIdx >= 0 ? projectsSecIdx : 0;
        return {
          ...pushBetaHistory(state, nextDoc),
          docxExtractedPool: {
            ...state.docxExtractedPool,
            ...(options.docxImagesPool ?? {}),
          },
          selectedProjectId:
            options.summary.projects[0]?.id ?? getFirstProjectId(nextDoc),
          activeSectionIndex: nextActiveIdx,
          activeSectionId: getSectionIdAtIndex(nextDoc, nextActiveIdx),
          lastError: null,
        };
      }),

    saveCurrentDraft: async (metadata) => {
      const state = get();
      set({ autoSaveStatus: 'saving', lastError: null });
      try {
        const savedId = await writeBetaDraft(
          state.document,
          state.history,
          state.future,
          state.activeDraftId ?? undefined,
          metadata,
        );
        set({
          activeDraftId: savedId,
          autoSaveStatus: 'saved',
          lastSavedAt: new Date().toISOString(),
          lastError: null,
        });
        return savedId;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Không thể lưu bản nháp Portfolio v2.';
        set({
          autoSaveStatus: 'error',
          lastError: message,
        });
        return null;
      }
    },

    loadDraftById: async (id) => {
      set({ lastError: null });
      try {
        const record = await readBetaDraft(id);
        if (!record) return null;
        const clampedHistory = pruneHistorySnapshots(record.history);
        const clampedFuture = pruneFutureSnapshots(record.future);
        set({
          document: record.doc,
          betaArchetype: record.doc.betaArchetype,
          motion: record.doc.motion,
          history: clampedHistory,
          future: clampedFuture,
          activeDraftId: record.id,
          activeSectionIndex: 0,
          activeSectionId: getSectionIdAtIndex(record.doc, 0),
          selectedProjectId: getFirstProjectId(record.doc),
          docxExtractedPool: extractDocxPoolFromBetaDoc(record.doc),
          autoSaveStatus: 'saved',
          lastSavedAt: record.updatedAt,
          lastError: null,
        });
        return record;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Không thể tải bản nháp Portfolio v2.';
        set({ lastError: message, autoSaveStatus: 'error' });
        return null;
      }
    },

    listDrafts: async () => {
      try {
        return await listBetaDrafts();
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Không thể liệt kê bản nháp Portfolio v2.';
        set({ lastError: message });
        throw err;
      }
    },

    deleteDraft: async (id) => {
      try {
        await deleteBetaDraft(id);
        set((state) => ({
          activeDraftId: state.activeDraftId === id ? null : state.activeDraftId,
          lastError: null,
        }));
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Không thể xóa bản nháp Portfolio v2.';
        set({ lastError: message });
        throw err;
      }
    },
  }),
);
