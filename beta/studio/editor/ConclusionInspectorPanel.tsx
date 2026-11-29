'use client';

import React from 'react';
import type { ConclusionCard, ConclusionConfig, ContactSection } from '@beta/core/types';
import { DEFAULT_CONCLUSION_CONFIG } from '@/templates/blocks/conclusion-defaults';

export interface ConclusionInspectorPanelProps {
  section: ContactSection;
  onChange: (next: ContactSection) => void;
}

const CONCLUSION_LAYOUTS: ReadonlyArray<{
  value: ConclusionConfig['layout'];
  label: string;
}> = [
  { value: 'three-cards', label: '3 cột (Three Cards)' },
  { value: 'two-cards', label: '2 cột (Two Cards)' },
  { value: 'stacked', label: 'Xếp dọc (Stacked)' },
  { value: 'editorial', label: 'Tạp chí (Editorial)' },
  { value: 'masonry', label: 'Masonry' },
  { value: 'compact', label: 'Gọn (Compact)' },
  { value: 'timeline', label: 'Dòng thời gian (Timeline)' },
  { value: 'spotlight', label: 'Tiêu điểm (Spotlight)' },
];

const BULLET_SHAPES: ReadonlyArray<{
  value: NonNullable<ConclusionCard['bulletShape']>;
  label: string;
}> = [
  { value: 'none', label: 'Không dấu (Văn xuôi)' },
  { value: 'circle', label: 'Chấm tròn (•)' },
  { value: 'square', label: 'Ô vuông (■)' },
  { value: 'hyphen', label: 'Gạch ngang (—)' },
  { value: 'star', label: 'Ngôi sao (★)' },
  { value: 'check', label: 'Dấu tick (✔)' },
  { value: 'diamond', label: 'Hình thoi (◆)' },
];

export function ConclusionInspectorPanel({
  section,
  onChange,
}: ConclusionInspectorPanelProps) {
  const conclusion: ConclusionConfig =
    section.conclusion ?? DEFAULT_CONCLUSION_CONFIG;

  function updateConclusion(partial: Partial<ConclusionConfig>) {
    onChange({
      ...section,
      conclusion: {
        ...conclusion,
        ...partial,
      },
    });
  }

  function updateCard(idx: number, partial: Partial<ConclusionCard>) {
    const nextCards = conclusion.cards.map((card, i) =>
      i === idx ? { ...card, ...partial } : card,
    );
    updateConclusion({ cards: nextCards });
  }

  return (
    <div className="space-y-3.5 text-xs">
      <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-stone-500">
        Lời kết & Liên hệ (R1 Conclusion)
      </h3>

      <label className="block">
        <span className="font-semibold text-stone-700">Bố cục Lời kết</span>
        <select
          data-testid="beta-inspector-conclusion-layout"
          value={conclusion.layout}
          onChange={(e) =>
            updateConclusion({
              layout: e.target.value as ConclusionConfig['layout'],
            })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        >
          {CONCLUSION_LAYOUTS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <div className="space-y-3">
        {conclusion.cards.map((card, idx) => {
          const shape = card.bulletShape ?? 'none';
          return (
            <div
              key={card.id}
              className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5"
            >
              <p className="font-semibold text-stone-800">
                Thẻ {card.number || idx + 1}: {card.title}
              </p>

              <label className="block">
                <span className="font-semibold text-stone-700">
                  Kiểu bullet thẻ {idx + 1}
                </span>
                <select
                  data-testid={`beta-inspector-conclusion-bullet-shape-${idx}`}
                  value={shape}
                  onChange={(e) =>
                    updateCard(idx, {
                      bulletShape: e.target
                        .value as ConclusionCard['bulletShape'],
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
                >
                  {BULLET_SHAPES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="font-semibold text-stone-700">
                  Nội dung / Gạch đầu dòng (mỗi dòng 1 đoạn)
                </span>
                <textarea
                  rows={3}
                  data-testid={`beta-inspector-conclusion-bullets-${idx}`}
                  value={card.bullets.join('\n')}
                  onChange={(e) =>
                    updateCard(idx, {
                      bullets: e.target.value.split('\n'),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
                />
              </label>
            </div>
          );
        })}
      </div>

      <label className="block">
        <span className="font-semibold text-stone-700">Ghi chú kết thúc</span>
        <textarea
          rows={2}
          value={conclusion.closingNote}
          onChange={(e) => updateConclusion({ closingNote: e.target.value })}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Thông điệp cảm ơn</span>
        <input
          type="text"
          value={section.thankYouMessage}
          onChange={(e) =>
            onChange({ ...section, thankYouMessage: e.target.value })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>
    </div>
  );
}
