'use client';

import React, { useEffect, useState } from 'react';
import {
  Download,
  FileCode2,
  Globe,
  History,
  Palette,
  Printer,
  Redo2,
  RotateCw,
  Save,
  Undo2,
} from 'lucide-react';
import { getBetaTemplateById } from '@beta/core/catalog';
import {
  exportBetaPortfolioHtml,
  exportBetaPortfolioZip,
} from '@beta/core/export-v2';
import { useBetaPortfolioStore } from '@beta/core/store';
import { buildBetaStandaloneMotionAssets } from '@beta/effects/motion-assets';
import {
  redoBetaWithSync,
  saveBetaDraftWithSync,
  undoBetaWithSync,
} from '../hooks/useBetaStudioHydration';
import { sanitizeSlug } from '@/utils/slug';

export interface BetaStudioToolbarProps {
  onOpenTemplatePicker: () => void;
  onOpenDraftHistory: () => void;
  onExportMessage: (msg: string | null, isError?: boolean) => void;
}

const STATUS_LABELS: Record<string, string> = {
  idle: 'Chưa lưu',
  pending: 'Chưa lưu thay đổi',
  saving: 'Đang lưu...',
  saved: 'Đã lưu',
  error: 'Lỗi lưu trữ',
};

export function BetaStudioToolbar({
  onOpenTemplatePicker,
  onOpenDraftHistory,
  onExportMessage,
}: BetaStudioToolbarProps) {
  const document = useBetaPortfolioStore((state) => state.document);
  const betaArchetype = useBetaPortfolioStore((state) => state.betaArchetype);
  const history = useBetaPortfolioStore((state) => state.history);
  const future = useBetaPortfolioStore((state) => state.future);
  const autoSaveStatus = useBetaPortfolioStore((state) => state.autoSaveStatus);
  const triggerReplay = useBetaPortfolioStore((state) => state.triggerReplay);
  const setDocument = useBetaPortfolioStore((state) => state.setDocument);

  const [exporting, setExporting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishSlug, setPublishSlug] = useState(
    sanitizeSlug(document.base.slug),
  );

  const templateMeta = getBetaTemplateById(betaArchetype);

  useEffect(() => {
    setPublishSlug(sanitizeSlug(document.base.slug));
  }, [document.base.slug]);

  function commitPublishSlug() {
    const slug = sanitizeSlug(publishSlug);
    setPublishSlug(slug);
    if (slug !== document.base.slug) {
      setDocument({
        ...document,
        base: { ...document.base, slug },
      });
    }
  }

  function handleExportHtml() {
    onExportMessage(null);
    try {
      const motionAssets = buildBetaStandaloneMotionAssets(document.motion);
      const html = exportBetaPortfolioHtml(document, {
        inlineCss: true,
        motionAssets,
      });
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = window.document.createElement('a');
      anchor.href = url;
      anchor.download = `${document.base.slug || 'portfolio-v2'}.html`;
      anchor.click();
      URL.revokeObjectURL(url);
      onExportMessage('Đã xuất tệp HTML Portfolio v2 thành công.');
    } catch (err) {
      onExportMessage(
        err instanceof Error ? err.message : 'Lỗi khi xuất HTML v2.',
        true,
      );
    }
  }

  async function handleExportZip() {
    setExporting(true);
    onExportMessage(null);
    try {
      const motionAssets = buildBetaStandaloneMotionAssets(document.motion);
      const blob = await exportBetaPortfolioZip(document, { motionAssets });
      const url = URL.createObjectURL(blob);
      const anchor = window.document.createElement('a');
      anchor.href = url;
      anchor.download = `${document.base.slug || 'portfolio-v2'}.zip`;
      anchor.click();
      URL.revokeObjectURL(url);
      onExportMessage(
        'Đã lưu gói website. Giải nén để đưa lên GitHub Pages.',
      );
    } catch (err) {
      onExportMessage(
        err instanceof Error ? err.message : 'Lỗi khi xuất ZIP v2.',
        true,
      );
    } finally {
      setExporting(false);
    }
  }

  async function handlePublishWeb() {
    setPublishing(true);
    onExportMessage(null);
    const slug = sanitizeSlug(publishSlug);
    const publishDocument = {
      ...document,
      base: { ...document.base, slug },
    };
    setPublishSlug(slug);
    if (slug !== document.base.slug) setDocument(publishDocument);

    try {
      const motionAssets = buildBetaStandaloneMotionAssets(document.motion);
      const blob = await exportBetaPortfolioZip(publishDocument, {
        motionAssets,
        rootDirectory: slug,
      });
      const response = await fetch(
        `/beta/api/publish?slug=${encodeURIComponent(slug)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/zip' },
          body: blob,
        },
      );
      const result = (await response.json()) as {
        error?: unknown;
        previewUrl?: unknown;
      };
      if (!response.ok) {
        throw new Error(
          typeof result.error === 'string'
            ? result.error
            : 'Không thể Publish website.',
        );
      }
      if (typeof result.previewUrl !== 'string') {
        throw new Error('API Publish trả về đường dẫn xem trước không hợp lệ.');
      }
      window.location.assign(result.previewUrl);
    } catch (err) {
      onExportMessage(
        err instanceof Error ? err.message : 'Lỗi khi tạo gói Publish web.',
        true,
      );
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="mb-4 rounded-2xl border border-stone-200 bg-white p-3 shadow-xs sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Studio v2 • {templateMeta?.name ?? betaArchetype}
            </span>
            <span
              data-testid="beta-studio-autosave-status"
              data-status={autoSaveStatus}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                autoSaveStatus === 'error'
                  ? 'bg-rose-100 text-rose-800'
                  : autoSaveStatus === 'saved'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-stone-100 text-stone-700'
              }`}
            >
              {STATUS_LABELS[autoSaveStatus] ?? autoSaveStatus}
            </span>
          </div>
          <h1 className="truncate font-heading text-base font-bold text-stone-900 sm:text-lg">
            {document.base.profileOwner?.fullName ?? document.base.seo.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="beta-studio-undo"
            onClick={undoBetaWithSync}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>Hoàn tác ({history.length}/5)</span>
          </button>

          <button
            type="button"
            data-testid="beta-studio-redo"
            onClick={redoBetaWithSync}
            disabled={future.length === 0}
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
            <span>Làm lại ({future.length})</span>
          </button>

          <button
            type="button"
            data-testid="beta-studio-save-draft"
            onClick={() => void saveBetaDraftWithSync()}
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Lưu nháp</span>
          </button>

          <button
            type="button"
            data-testid="beta-studio-replay"
            onClick={triggerReplay}
            className="inline-flex items-center gap-1 rounded-full border border-amber-700/40 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Chạy lại hiệu ứng</span>
          </button>

          <button
            type="button"
            data-testid="beta-studio-open-template-picker"
            onClick={onOpenTemplatePicker}
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
          >
            <Palette className="h-3.5 w-3.5" />
            <span>Đổi mẫu giao diện</span>
          </button>

          <button
            type="button"
            data-testid="beta-studio-draft-history"
            onClick={onOpenDraftHistory}
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
          >
            <History className="h-3.5 w-3.5" />
            <span>Lịch sử bản nháp</span>
          </button>

          <button
            type="button"
            data-testid="beta-studio-print-pdf"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>In / PDF</span>
          </button>

          <button
            type="button"
            data-testid="beta-studio-export-html"
            onClick={handleExportHtml}
            className="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-900 transition hover:bg-stone-100"
          >
            <FileCode2 className="h-3.5 w-3.5" />
            <span>Xuất HTML</span>
          </button>

          <button
            type="button"
            data-testid="beta-studio-export-zip"
            disabled={exporting || publishing}
            onClick={() => void handleExportZip()}
            className="inline-flex items-center gap-1 rounded-full bg-amber-800 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-900 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting ? 'Đang lưu website...' : 'Lưu web vào máy'}</span>
          </button>
          <button
            type="button"
            data-testid="beta-studio-publish"
            disabled={publishing || exporting}
            onClick={() => void handlePublishWeb()}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-900 disabled:opacity-50"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{publishing ? 'Đang Publish...' : 'Publish web'}</span>
          </button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
        <label
          htmlFor="beta-studio-publish-slug"
          className="text-xs font-semibold text-stone-700"
        >
          Tên đường dẫn
        </label>
        <div className="flex items-center rounded-full border border-stone-200 bg-stone-50 px-3 py-1.5 focus-within:ring-2 focus-within:ring-emerald-700">
          <span aria-hidden="true" className="text-xs text-stone-500">
            /
          </span>
          <input
            id="beta-studio-publish-slug"
            data-testid="beta-studio-publish-slug"
            value={publishSlug}
            onChange={(event) => setPublishSlug(event.target.value)}
            onBlur={commitPublishSlug}
            maxLength={80}
            aria-label="Tên đường dẫn portfolio"
            aria-describedby="beta-studio-publish-path"
            className="w-40 bg-transparent px-1 text-xs font-semibold text-stone-900 outline-none"
          />
        </div>
        <span
          id="beta-studio-publish-path"
          className="text-xs text-stone-500"
        >
          URL: /{sanitizeSlug(publishSlug)}
        </span>
      </div>
    </div>
  );
}
