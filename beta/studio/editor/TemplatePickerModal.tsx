'use client';

import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  BETA_TEMPLATE_CATALOG,
  filterBetaTemplates,
} from '@beta/core/catalog';
import { useBetaPortfolioStore } from '@beta/core/store';
import { BETA_TEMPLATE_CATEGORIES, type BetaTemplateCategory } from '@beta/core/types';
import { BetaTemplateMiniature } from '@beta/templates';

export interface TemplatePickerModalProps {
  open: boolean;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<BetaTemplateCategory, string> = {
  all: 'Tất cả',
  academic: 'Học thuật',
  medical: 'Y Dược',
  education: 'Sư phạm',
  creative: 'Sáng tạo',
  tech: 'Công nghệ',
};

export function TemplatePickerModal({
  open,
  onClose,
}: TemplatePickerModalProps) {
  const betaArchetype = useBetaPortfolioStore((state) => state.betaArchetype);
  const switchTemplatePreserveContent = useBetaPortfolioStore(
    (state) => state.switchTemplatePreserveContent,
  );

  const [category, setCategory] = useState<BetaTemplateCategory>('all');
  const [query, setQuery] = useState('');

  const templates = useMemo(
    () => filterBetaTemplates({ category, query }),
    [category, query],
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đổi mẫu giao diện Portfolio v2"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-3 backdrop-blur-xs sm:p-6"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="font-heading text-base font-bold text-stone-900 sm:text-lg">
              Đổi mẫu giao diện ({BETA_TEMPLATE_CATALOG.length} mẫu)
            </h2>
            <p className="text-xs text-stone-500">
              Toàn bộ bài tập, file DOCX, video và lời kết của bạn được giữ nguyên.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại chọn mẫu"
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-stone-50 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap gap-1.5">
            {BETA_TEMPLATE_CATEGORIES.map((catId) => (
              <button
                key={catId}
                type="button"
                onClick={() => setCategory(catId)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  category === catId
                    ? 'bg-stone-900 text-white'
                    : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                }`}
              >
                {CATEGORY_LABELS[catId]}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm mẫu..."
            className="w-full rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs focus:border-amber-700 focus:outline-none sm:w-52"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
          {templates.map((tpl) => {
            const active = tpl.id === betaArchetype;
            return (
              <div
                key={tpl.id}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 transition ${
                  active
                    ? 'border-amber-700 bg-amber-50/50 ring-2 ring-amber-700/20'
                    : 'border-stone-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-stone-900">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: tpl.accentHex }}
                      />
                      {tpl.name}
                    </span>
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                      {tpl.isOriginalTemp ? 'Nền gốc' : 'TopFolio v2'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-stone-600">
                    {tpl.subtitle}
                  </p>
                  <div className="mt-3">
                    <BetaTemplateMiniature meta={tpl} />
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-stone-500">
                    {tpl.description}
                  </p>
                </div>

                <div className="mt-3 border-t border-stone-100 pt-2.5">
                  <button
                    type="button"
                    data-testid={`beta-template-use-${tpl.id}`}
                    aria-label={`${active ? 'Đang chọn' : 'Dùng mẫu này'}: ${tpl.name}`}
                    aria-pressed={active}
                    onClick={() => {
                      switchTemplatePreserveContent(tpl.id);
                      onClose();
                    }}
                    className={`w-full rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-amber-800 text-white'
                        : 'bg-stone-900 text-white hover:bg-stone-800'
                    }`}
                  >
                    {active ? 'Đang chọn' : 'Dùng mẫu này'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
