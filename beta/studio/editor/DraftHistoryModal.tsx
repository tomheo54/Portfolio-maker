'use client';

import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { BetaDraftRecord } from '@beta/core/storage';
import { useBetaPortfolioStore } from '@beta/core/store';
import { loadBetaDraftWithSync } from '../hooks/useBetaStudioHydration';

export interface DraftHistoryModalProps {
  open: boolean;
  onClose: () => void;
}

export function DraftHistoryModal({ open, onClose }: DraftHistoryModalProps) {
  const activeDraftId = useBetaPortfolioStore((state) => state.activeDraftId);
  const listDrafts = useBetaPortfolioStore((state) => state.listDrafts);
  const deleteDraft = useBetaPortfolioStore((state) => state.deleteDraft);

  const [drafts, setDrafts] = useState<BetaDraftRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    listDrafts()
      .then((records) => {
        if (!cancelled) {
          setDrafts(records);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không thể tải danh sách bản nháp.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, listDrafts]);

  if (!open) return null;

  async function handleSelectDraft(id: string) {
    await loadBetaDraftWithSync(id);
    onClose();
  }

  async function handleDeleteDraft(id: string) {
    try {
      await deleteDraft(id);
      setDrafts((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể xóa bản nháp.',
      );
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lịch sử bản nháp Portfolio v2"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-3 backdrop-blur-xs sm:p-6"
    >
      <div className="flex max-h-[82vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="font-heading text-base font-bold text-stone-900">
              Lịch sử bản nháp Portfolio v2
            </h2>
            <p className="text-xs text-stone-500">
              Lưu cục bộ trong IndexedDB riêng (`portfolio_v2_beta_drafts_db`).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng lịch sử bản nháp"
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4 sm:p-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900"
            >
              {error}
            </div>
          )}

          {loading ? (
            <p className="py-8 text-center text-xs text-stone-500">
              Đang tải danh sách bản nháp...
            </p>
          ) : drafts.length === 0 ? (
            <p className="py-8 text-center text-xs text-stone-500">
              Chưa có bản nháp nào được lưu trong IndexedDB.
            </p>
          ) : (
            drafts.map((draft) => {
              const isActive = draft.id === activeDraftId;
              return (
                <div
                  key={draft.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border p-3 transition ${
                    isActive
                      ? 'border-amber-700 bg-amber-50/50'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <button
                    type="button"
                    data-testid={`beta-studio-draft-item-${draft.id}`}
                    onClick={() => void handleSelectDraft(draft.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate font-heading text-sm font-bold text-stone-900">
                      {draft.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-stone-500">
                      Mẫu: {draft.doc.betaArchetype} • Cập nhật:{' '}
                      {new Date(draft.updatedAt).toLocaleString('vi-VN')}
                    </p>
                  </button>

                  <button
                    type="button"
                    data-testid={`beta-studio-draft-delete-${draft.id}`}
                    aria-label={`Xóa bản nháp ${draft.name}`}
                    onClick={() => void handleDeleteDraft(draft.id)}
                    className="shrink-0 rounded-full border border-stone-200 p-2 text-stone-500 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
