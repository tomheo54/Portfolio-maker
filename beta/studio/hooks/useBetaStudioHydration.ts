'use client';

import { useEffect, useState } from 'react';
import {
  BETA_DB_NAME,
  getActiveBetaDraftId,
  getSelectedBetaTemplateId,
  pruneFutureSnapshots,
  pruneHistorySnapshots,
  readBetaDraft,
  setActiveBetaDraftId,
  setSelectedBetaTemplateId,
  type BetaDraftMetadata,
  type BetaDraftRecord,
} from '@beta/core/storage';
import { useBetaPortfolioStore } from '@beta/core/store';
import type {
  BetaArchetypeId,
  BetaPortfolioDocument,
  ProjectMediaItem,
} from '@beta/core/types';

const BETA_FORK_SOURCE_DRAFT_KEY = 'portfolio_v2_beta_fork_source_draft';

let hasHydratedModule = false;
let hydrationInFlight: Promise<void> | null = null;

function extractDocxPoolFromDoc(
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

function hasProjectId(
  doc: BetaPortfolioDocument,
  projectId: string | null,
): boolean {
  if (!projectId) return false;
  const projectsSec = doc.base.sections.find((s) => s.type === 'projects');
  if (!projectsSec || projectsSec.type !== 'projects') return false;
  return projectsSec.projects.some((p) => p.id === projectId);
}

async function hasBetaDraftDatabase(): Promise<boolean> {
  if (typeof indexedDB === 'undefined') return false;
  if (getActiveBetaDraftId()) return true;
  if (typeof indexedDB.databases === 'function') {
    try {
      const dbs = await indexedDB.databases();
      return dbs.some((db) => db.name === BETA_DB_NAME);
    } catch {
      return true;
    }
  }
  return true;
}

/**
 * Module-coalesced one-time IDB + localStorage hydration across `/beta*` routes.
 * Read-only when IndexedDB is empty (`T1-ISO-02` safe).
 */
export async function hydrateBetaStudioFromStorage(options?: {
  force?: boolean;
}): Promise<void> {
  if (typeof window === 'undefined') return;
  if (hasHydratedModule && !options?.force) return;
  if (hydrationInFlight && !options?.force) {
    return hydrationInFlight;
  }

  const run = (async () => {
    try {
      const forkSourceId = window.localStorage.getItem(
        BETA_FORK_SOURCE_DRAFT_KEY,
      );
      if (forkSourceId) {
        window.localStorage.removeItem(BETA_FORK_SOURCE_DRAFT_KEY);
      }

      let record: BetaDraftRecord | null = null;
      if (forkSourceId) {
        record = await readBetaDraft(forkSourceId);
      } else if (await hasBetaDraftDatabase()) {
        record = await readBetaDraft();
      }

      const selectedTemplate = getSelectedBetaTemplateId();

      if (record) {
        const clampedHistory = pruneHistorySnapshots(record.history);
        const clampedFuture = pruneFutureSnapshots(record.future);

        useBetaPortfolioStore.setState((prev) => {
          const prevSecId = prev.activeSectionId;
          const matchedSecIdx = record!.doc.base.sections.findIndex(
            (s) => s.type === prevSecId,
          );
          const nextIdx =
            matchedSecIdx >= 0
              ? matchedSecIdx
              : Math.min(
                  prev.activeSectionIndex ?? 0,
                  Math.max(record!.doc.base.sections.length - 1, 0),
                );
          const nextSecType =
            record!.doc.base.sections[nextIdx]?.type ?? 'hero';

          return {
            document: record!.doc,
            betaArchetype: record!.doc.betaArchetype,
            motion: record!.doc.motion,
            history: forkSourceId ? [] : clampedHistory,
            future: forkSourceId ? [] : clampedFuture,
            // When forked from Gallery, leave activeDraftId null so next save creates a new draft without overwriting archive
            activeDraftId: forkSourceId ? null : record!.id,
            activeSectionIndex: nextIdx,
            activeSectionId: nextSecType,
            selectedProjectId: hasProjectId(record!.doc, prev.selectedProjectId)
              ? prev.selectedProjectId
              : getFirstProjectId(record!.doc),
            docxExtractedPool: extractDocxPoolFromDoc(record!.doc),
            autoSaveStatus: forkSourceId ? 'pending' : 'saved',
            lastSavedAt: forkSourceId ? null : record!.updatedAt,
            lastError: null,
          };
        });

        if (
          selectedTemplate &&
          selectedTemplate !== record.doc.betaArchetype
        ) {
          useBetaPortfolioStore
            .getState()
            .switchTemplatePreserveContent(selectedTemplate);
        }
      } else if (selectedTemplate) {
        const currentArchetype = useBetaPortfolioStore.getState().betaArchetype;
        if (selectedTemplate !== currentArchetype) {
          useBetaPortfolioStore
            .getState()
            .switchTemplatePreserveContent(selectedTemplate);
        }
      }

      hasHydratedModule = true;
    } catch {
      // Non-fatal read error during initial hydration; keep in-memory state intact
      hasHydratedModule = true;
    } finally {
      hydrationInFlight = null;
    }
  })();

  hydrationInFlight = run;
  return run;
}

function clearForkSourceDraftKey(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(BETA_FORK_SOURCE_DRAFT_KEY);
  }
}

export function useBetaStudioHydration(): boolean {
  const [hydrated, setHydrated] = useState(hasHydratedModule);

  useEffect(() => {
    let cancelled = false;
    if (
      hasHydratedModule &&
      useBetaPortfolioStore.getState().activeDraftId !== null
    ) {
      clearForkSourceDraftKey();
    }
    void hydrateBetaStudioFromStorage().then(() => {
      if (!cancelled) {
        setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return hydrated;
}

/**
 * Selects a template from `/beta` Gallery:
 * - Clean slate (empty IDB): switches in memory + `BETA_SELECTED_TEMPLATE_KEY` without polluting IDB (`T1-ISO-01`).
 * - Existing IDB draft present: synchronously marks `BETA_FORK_SOURCE_DRAFT_KEY` and clears `BETA_ACTIVE_DRAFT_KEY`
 *   so immediate navigation to `/beta/studio` hydrates the seeded content and forks a new draft on save,
 *   preserving pre-existing archive drafts (`T1-GAL-06`, `T4-E2E-02`).
 */
export function applyTemplateFromGallery(archetypeId: BetaArchetypeId): void {
  if (typeof window !== 'undefined') {
    const activeId = getActiveBetaDraftId();
    if (activeId) {
      window.localStorage.setItem(BETA_FORK_SOURCE_DRAFT_KEY, activeId);
      setActiveBetaDraftId(null);
      useBetaPortfolioStore.setState({ activeDraftId: null });
    }
  }
  setSelectedBetaTemplateId(archetypeId);
  useBetaPortfolioStore.getState().switchTemplatePreserveContent(archetypeId);
}

export function syncBetaTemplateKeyFromStore(): void {
  const { betaArchetype } = useBetaPortfolioStore.getState();
  setSelectedBetaTemplateId(betaArchetype);
}

export function undoBetaWithSync(): void {
  useBetaPortfolioStore.getState().undo();
  syncBetaTemplateKeyFromStore();
  if (useBetaPortfolioStore.getState().activeDraftId !== null) {
    clearForkSourceDraftKey();
  }
}

export function redoBetaWithSync(): void {
  useBetaPortfolioStore.getState().redo();
  syncBetaTemplateKeyFromStore();
  if (useBetaPortfolioStore.getState().activeDraftId !== null) {
    clearForkSourceDraftKey();
  }
}

export async function saveBetaDraftWithSync(
  metadata?: BetaDraftMetadata,
): Promise<string | null> {
  const savedId = await useBetaPortfolioStore.getState().saveCurrentDraft(metadata);
  if (savedId) {
    syncBetaTemplateKeyFromStore();
    clearForkSourceDraftKey();
  }
  return savedId;
}

export async function loadBetaDraftWithSync(
  id?: string | null,
): Promise<BetaDraftRecord | null> {
  const record = await useBetaPortfolioStore.getState().loadDraftById(id);
  if (record) {
    clearForkSourceDraftKey();
    setActiveBetaDraftId(record.id);
    setSelectedBetaTemplateId(record.doc.betaArchetype);
  }
  return record;
}
