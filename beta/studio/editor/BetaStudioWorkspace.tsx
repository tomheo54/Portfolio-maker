'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useBetaPortfolioStore } from '@beta/core/store';
import {
  saveBetaDraftWithSync,
  useBetaStudioHydration,
} from '../hooks/useBetaStudioHydration';
import { BetaNavHeader } from '../shared/BetaNavHeader';
import { BetaStudioCanvas } from './BetaStudioCanvas';
import { BetaStudioInspector } from './BetaStudioInspector';
import { BetaStudioToolbar } from './BetaStudioToolbar';
import { DraftHistoryModal } from './DraftHistoryModal';
import { TemplatePickerModal } from './TemplatePickerModal';

export function BetaStudioWorkspace() {
  const hydrated = useBetaStudioHydration();

  const autoSaveStatus = useBetaPortfolioStore((state) => state.autoSaveStatus);
  const lastError = useBetaPortfolioStore((state) => state.lastError);

  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [draftHistoryOpen, setDraftHistoryOpen] = useState(false);
  const [exportMessage, setExportMessage] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);

  const handleExportMessage = useCallback(
    (message: string | null, isError = false) => {
      setExportMessage(message ? { message, isError } : null);
    },
    [],
  );

  useEffect(() => {
    const previousBodyOverflowX = document.body.style.overflowX;
    document.body.style.overflowX = 'clip';
    return () => {
      document.body.style.overflowX = previousBodyOverflowX;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || autoSaveStatus !== 'pending') return;
    const timer = window.setTimeout(() => {
      void saveBetaDraftWithSync();
    }, 500);
    return () => window.clearTimeout(timer);
  }, [autoSaveStatus, hydrated]);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-stone-100 text-stone-900">
      <div className="no-print">
        <BetaNavHeader
          activeRoute="studio"
          subtitle="Trình chỉnh sửa Split-Screen Canvas – Inspector v2"
        />
      </div>

      <main
        data-testid="beta-studio-main"
        className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-6"
      >
        <div className="no-print">
          <BetaStudioToolbar
            onOpenTemplatePicker={() => setTemplatePickerOpen(true)}
            onOpenDraftHistory={() => setDraftHistoryOpen(true)}
            onExportMessage={handleExportMessage}
          />
        </div>

        {(lastError || exportMessage) && (
          <div
            role={lastError || exportMessage?.isError ? 'alert' : 'status'}
            className={`no-print mb-4 rounded-2xl border px-4 py-3 text-xs font-medium sm:text-sm ${
              lastError || exportMessage?.isError
                ? 'border-rose-300 bg-rose-50 text-rose-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            {lastError || exportMessage?.message}
          </div>
        )}

        <div
          data-testid="beta-studio"
          className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
        >
          <BetaStudioCanvas />
          <div className="no-print lg:col-span-4 lg:self-stretch">
            <BetaStudioInspector />
          </div>
        </div>
      </main>

      <TemplatePickerModal
        open={templatePickerOpen}
        onClose={() => setTemplatePickerOpen(false)}
      />
      <DraftHistoryModal
        open={draftHistoryOpen}
        onClose={() => setDraftHistoryOpen(false)}
      />
    </div>
  );
}
