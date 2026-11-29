import {
  BetaArchetypeIdSchema,
  BetaPortfolioDocumentSchema,
  type BetaArchetypeId,
  type BetaDraftCompletionReason,
  type BetaDraftStatus,
  type BetaDraftSummary,
  type BetaPortfolioDocument,
} from './types';

export type {
  BetaDraftCompletionReason,
  BetaDraftStatus,
  BetaDraftSummary,
};

export const BETA_DB_NAME = 'portfolio_v2_beta_drafts_db';
export const BETA_DB_VERSION = 1;
export const BETA_STORE_NAME = 'beta_v2_drafts';
export const BETA_ACTIVE_DRAFT_KEY = 'portfolio_v2_beta_active_draft';
export const BETA_SELECTED_TEMPLATE_KEY = 'portfolio_v2_beta_selected_template';
export const MAX_BETA_HISTORY_SNAPSHOTS = 5;

export interface BetaDraftRecord {
  id: string;
  name: string;
  status: BetaDraftStatus;
  completionReason?: BetaDraftCompletionReason;
  completedAt?: string;
  doc: BetaPortfolioDocument;
  history: BetaPortfolioDocument[];
  future: BetaPortfolioDocument[];
  updatedAt: string;
}

export interface BetaDraftMetadata {
  name?: string;
  status?: BetaDraftStatus;
  completionReason?: BetaDraftCompletionReason;
  completedAt?: string;
  activate?: boolean;
}

interface StoredBetaDraft {
  formatVersion: 1;
  id: string;
  name: string;
  status: BetaDraftStatus;
  completionReason?: BetaDraftCompletionReason;
  completedAt?: string;
  doc: unknown;
  history: unknown[];
  future: unknown[];
  updatedAt: string;
}

function ensureIndexedDbAvailable(): IDBFactory {
  if (typeof indexedDB === 'undefined') {
    throw new Error(
      'IndexedDB không khả dụng trong môi trường hiện tại để lưu bản nháp v2.',
    );
  }
  return indexedDB;
}

function normalizeStorageError(err: unknown, fallbackMessage: string): Error {
  if (err instanceof DOMException && err.name === 'QuotaExceededError') {
    const quotaError = new Error(
      'Bộ nhớ trình duyệt đã đầy (QuotaExceededError). Hãy xóa bớt bản nháp cũ hoặc giảm dung lượng ảnh.',
    );
    quotaError.name = 'QuotaExceededError';
    return quotaError;
  }
  if (err instanceof Error) {
    if (/QuotaExceededError/i.test(err.name) || /quota/i.test(err.message)) {
      const quotaError = new Error(
        `Bộ nhớ trình duyệt đã đầy (QuotaExceededError): ${err.message}`,
      );
      quotaError.name = 'QuotaExceededError';
      return quotaError;
    }
    return err;
  }
  return new Error(fallbackMessage);
}

function openBetaDraftDatabase(): Promise<IDBDatabase> {
  const idb = ensureIndexedDbAvailable();
  return new Promise((resolve, reject) => {
    const request = idb.open(BETA_DB_NAME, BETA_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(BETA_STORE_NAME)) {
        db.createObjectStore(BETA_STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        normalizeStorageError(
          request.error,
          'Không mở được kho bản nháp Portfolio v2.',
        ),
      );
    request.onblocked = () =>
      reject(new Error('Kết nối kho bản nháp Portfolio v2 đang bị chặn.'));
  });
}

function requestResult<T>(request: IDBRequest<T>, fallbackMsg: string): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(normalizeStorageError(request.error, fallbackMsg));
  });
}

function parseBetaDocument(value: unknown): BetaPortfolioDocument | null {
  const parsed = BetaPortfolioDocumentSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export function pruneHistorySnapshots(
  history: BetaPortfolioDocument[],
): BetaPortfolioDocument[] {
  return history.slice(-MAX_BETA_HISTORY_SNAPSHOTS);
}

export function pruneFutureSnapshots(
  future: BetaPortfolioDocument[],
): BetaPortfolioDocument[] {
  return future.slice(0, MAX_BETA_HISTORY_SNAPSHOTS);
}

function parseStoredBetaDraft(
  value: unknown,
  fallbackId: string,
  options?: { skipHistory?: boolean },
): BetaDraftRecord | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Partial<StoredBetaDraft>;
  const doc = parseBetaDocument(candidate.doc);
  if (!doc) return null;

  const history = options?.skipHistory
    ? []
    : Array.isArray(candidate.history)
      ? pruneHistorySnapshots(
          candidate.history
            .slice(-MAX_BETA_HISTORY_SNAPSHOTS)
            .map(parseBetaDocument)
            .filter((item): item is BetaPortfolioDocument => Boolean(item)),
        )
      : [];

  const future = options?.skipHistory
    ? []
    : Array.isArray(candidate.future)
      ? pruneFutureSnapshots(
          candidate.future
            .slice(0, MAX_BETA_HISTORY_SNAPSHOTS)
            .map(parseBetaDocument)
            .filter((item): item is BetaPortfolioDocument => Boolean(item)),
        )
      : [];

  return {
    id: typeof candidate.id === 'string' && candidate.id.trim() ? candidate.id : fallbackId,
    name:
      typeof candidate.name === 'string' && candidate.name.trim()
        ? candidate.name
        : doc.base.profileOwner?.fullName || doc.base.slug,
    status: candidate.status === 'completed' ? 'completed' : 'draft',
    ...(candidate.status === 'completed' &&
    (candidate.completionReason === 'published' ||
      candidate.completionReason === 'zip-exported')
      ? { completionReason: candidate.completionReason }
      : {}),
    ...(candidate.status === 'completed' &&
    typeof candidate.completedAt === 'string'
      ? { completedAt: candidate.completedAt }
      : {}),
    doc,
    history,
    future,
    updatedAt:
      typeof candidate.updatedAt === 'string'
        ? candidate.updatedAt
        : doc.updatedAt || new Date().toISOString(),
  };
}

export function toBetaDraftSummary(record: BetaDraftRecord): BetaDraftSummary {
  return {
    id: record.id,
    name: record.name,
    status: record.status,
    ...(record.completionReason
      ? { completionReason: record.completionReason }
      : {}),
    ...(record.completedAt ? { completedAt: record.completedAt } : {}),
    betaArchetype: record.doc.betaArchetype,
    updatedAt: record.updatedAt,
  };
}

export function getActiveBetaDraftId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(BETA_ACTIVE_DRAFT_KEY);
}

export function setActiveBetaDraftId(id: string | null): void {
  if (typeof window === 'undefined') return;
  if (!id) {
    window.localStorage.removeItem(BETA_ACTIVE_DRAFT_KEY);
    return;
  }
  window.localStorage.setItem(BETA_ACTIVE_DRAFT_KEY, id);
}

export function getSelectedBetaTemplateId(): BetaArchetypeId | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(BETA_SELECTED_TEMPLATE_KEY);
  if (!raw) return null;
  const parsed = BetaArchetypeIdSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function setSelectedBetaTemplateId(id: BetaArchetypeId | null): void {
  if (typeof window === 'undefined') return;
  if (!id) {
    window.localStorage.removeItem(BETA_SELECTED_TEMPLATE_KEY);
    return;
  }
  window.localStorage.setItem(BETA_SELECTED_TEMPLATE_KEY, id);
}

export async function listBetaDrafts(): Promise<BetaDraftRecord[]> {
  const db = await openBetaDraftDatabase();
  try {
    const tx = db.transaction(BETA_STORE_NAME, 'readwrite');
    const store = tx.objectStore(BETA_STORE_NAME);
    const records: BetaDraftRecord[] = [];

    const txDone = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(
          normalizeStorageError(
            tx.error,
            'Lỗi giao dịch khi đọc danh sách bản nháp v2.',
          ),
        );
      tx.onabort = () =>
        reject(
          normalizeStorageError(
            tx.error,
            'Giao dịch đọc danh sách bản nháp v2 bị hủy.',
          ),
        );
    });

    await new Promise<void>((resolve, reject) => {
      const cursorRequest = store.openCursor();
      let index = 0;
      cursorRequest.onsuccess = () => {
        const cursor = cursorRequest.result;
        if (!cursor) {
          resolve();
          return;
        }
        const raw = cursor.value as Record<string, unknown> | undefined;
        if (raw && typeof raw === 'object') {
          const rawHistory = Array.isArray(raw.history) ? raw.history : [];
          const rawFuture = Array.isArray(raw.future) ? raw.future : [];
          if (
            rawHistory.length > MAX_BETA_HISTORY_SNAPSHOTS ||
            rawFuture.length > MAX_BETA_HISTORY_SNAPSHOTS
          ) {
            cursor.update({
              ...raw,
              history: rawHistory.slice(-MAX_BETA_HISTORY_SNAPSHOTS),
              future: rawFuture.slice(0, MAX_BETA_HISTORY_SNAPSHOTS),
            });
          }
        }
        const record = parseStoredBetaDraft(raw, `beta-draft-${++index}`, {
          skipHistory: true,
        });
        if (record) {
          records.push(record);
        }
        cursor.continue();
      };
      cursorRequest.onerror = () =>
        reject(
          normalizeStorageError(
            cursorRequest.error,
            'Không duyệt được danh sách bản nháp v2.',
          ),
        );
    });

    await txDone;
    return records.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } finally {
    db.close();
  }
}

export async function listBetaDraftSummaries(): Promise<BetaDraftSummary[]> {
  const records = await listBetaDrafts();
  return records.map(toBetaDraftSummary);
}

export async function readBetaDraft(
  id?: string | null,
): Promise<BetaDraftRecord | null> {
  const db = await openBetaDraftDatabase();
  try {
    const targetId = id || getActiveBetaDraftId();
    if (targetId) {
      const tx = db.transaction(BETA_STORE_NAME, 'readonly');
      const stored = await requestResult(
        tx.objectStore(BETA_STORE_NAME).get(targetId),
        'Không đọc được bản nháp v2.',
      );
      const parsed = parseStoredBetaDraft(stored, targetId);
      if (parsed) return parsed;
      return null;
    }
  } finally {
    db.close();
  }

  const all = await listBetaDrafts();
  if (all.length === 0) return null;
  return readBetaDraft(all[0].id);
}

export async function writeBetaDraft(
  doc: BetaPortfolioDocument,
  history: BetaPortfolioDocument[] = [],
  future: BetaPortfolioDocument[] = [],
  id?: string,
  metadata: BetaDraftMetadata = {},
): Promise<string> {
  const validatedDoc = BetaPortfolioDocumentSchema.parse(doc);
  const safeId =
    id?.trim() ||
    validatedDoc.base.slug ||
    `beta-draft-${Date.now()}`;
  const prunedHistory = pruneHistorySnapshots(history);
  const prunedFuture = pruneFutureSnapshots(future);

  const db = await openBetaDraftDatabase();
  try {
    const tx = db.transaction(BETA_STORE_NAME, 'readwrite');
    const store = tx.objectStore(BETA_STORE_NAME);
    let capturedError: Error | null = null;
    let rejectTxDone: ((reason?: unknown) => void) | null = null;

    const txDone = new Promise<void>((resolve, reject) => {
      rejectTxDone = reject;
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(
          capturedError ??
            normalizeStorageError(
              tx.error,
              'Không lưu được bản nháp Portfolio v2.',
            ),
        );
      tx.onabort = () =>
        reject(
          capturedError ??
            normalizeStorageError(
              tx.error,
              'Lưu bản nháp Portfolio v2 bị hủy.',
            ),
        );
    });

    const previousRequest = store.get(safeId);
    previousRequest.onsuccess = () => {
      const previous = parseStoredBetaDraft(previousRequest.result, safeId, {
        skipHistory: true,
      });
      const status: BetaDraftStatus =
        metadata.status ?? previous?.status ?? 'draft';
      const nowIso = new Date().toISOString();
      const record: StoredBetaDraft = {
        formatVersion: 1,
        id: safeId,
        name:
          metadata.name?.trim() ||
          previous?.name ||
          validatedDoc.base.profileOwner?.fullName ||
          validatedDoc.base.slug,
        status,
        ...(status === 'completed'
          ? {
              ...(metadata.completionReason ?? previous?.completionReason
                ? {
                    completionReason:
                      metadata.completionReason ?? previous?.completionReason,
                  }
                : {}),
              completedAt:
                metadata.completedAt ?? previous?.completedAt ?? nowIso,
            }
          : {}),
        doc: validatedDoc,
        history: prunedHistory,
        future: prunedFuture,
        updatedAt: nowIso,
      };
      try {
        const putRequest = store.put(record);
        if (putRequest && typeof putRequest === 'object') {
          putRequest.onerror = () => {
            if (!capturedError) {
              capturedError = normalizeStorageError(
                putRequest.error ?? tx.error,
                'Không thể ghi bản nháp vào IndexedDB.',
              );
            }
          };
        }
      } catch (err) {
        capturedError = normalizeStorageError(
          err,
          'Không thể ghi bản nháp vào IndexedDB.',
        );
        try {
          tx.abort();
        } catch {
          // Ignore secondary abort errors if transaction is already closed
        }
        rejectTxDone?.(capturedError);
      }
    };
    previousRequest.onerror = () => {
      if (!capturedError) {
        capturedError = normalizeStorageError(
          previousRequest.error ?? tx.error,
          'Không đọc được bản nháp hiện có trước khi ghi.',
        );
      }
      try {
        tx.abort();
      } catch {
        // Ignore secondary abort errors if transaction is already closed
      }
      rejectTxDone?.(capturedError);
    };

    await txDone;
    if (metadata.activate !== false) {
      setActiveBetaDraftId(safeId);
    }
    return safeId;
  } finally {
    db.close();
  }
}

export async function renameBetaDraft(id: string, name: string): Promise<void> {
  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error('Tên bản nháp v2 không được để trống.');
  }
  const existing = await readBetaDraft(id);
  if (!existing) {
    throw new Error('Không tìm thấy bản nháp v2 cần đổi tên.');
  }
  await writeBetaDraft(
    existing.doc,
    existing.history,
    existing.future,
    existing.id,
    { name: cleanName, activate: false },
  );
}

export async function deleteBetaDraft(id: string): Promise<void> {
  const activeId = getActiveBetaDraftId();
  const db = await openBetaDraftDatabase();
  try {
    const tx = db.transaction(BETA_STORE_NAME, 'readwrite');
    const txDone = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(
          normalizeStorageError(
            tx.error,
            'Không xóa được bản nháp Portfolio v2.',
          ),
        );
      tx.onabort = () =>
        reject(
          normalizeStorageError(
            tx.error,
            'Xóa bản nháp Portfolio v2 bị hủy.',
          ),
        );
    });
    tx.objectStore(BETA_STORE_NAME).delete(id);
    await txDone;
    if (activeId === id) {
      setActiveBetaDraftId(null);
    }
  } finally {
    db.close();
  }
}
