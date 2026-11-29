'use client';

import React, { useState } from 'react';
import { useBetaPortfolioStore } from '@beta/core/store';
import { useBetaStudioHydration } from '../hooks/useBetaStudioHydration';
import { BetaNavHeader } from '../shared/BetaNavHeader';
import { BetaStudioCanvas } from './BetaStudioCanvas';
import { BetaStudioInspector } from './BetaStudioInspector';
import { BetaStudioToolbar } from './BetaStudioToolbar';
import { DraftHistoryModal } from './DraftHistoryModal';
import { TemplatePickerModal } from './TemplatePickerModal';

export function BetaStudioWorkspace() {
  useBetaStudioHydration();

  const lastError = useBetaPortfolioStore((state) => state.lastError);

  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [draftHistoryOpen, setDraftHistoryOpen] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-stone-100 text-stone-900">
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
            onExportMessage={setExportMessage}
          />
        </div>

        {(lastError || exportMessage) && (
          <div
            role={lastError ? 'alert' : 'status'}
            className={`no-print mb-4 rounded-2xl border px-4 py-3 text-xs font-medium sm:text-sm ${
              lastError
                ? 'border-rose-300 bg-rose-50 text-rose-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            {lastError || exportMessage}
          </div>
        )}

        <div
          data-testid="beta-studio"
          className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
        >
          <BetaStudioCanvas />
          <div className="no-print lg:col-span-4">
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
