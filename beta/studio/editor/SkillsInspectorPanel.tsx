'use client';

import React from 'react';
import type { SkillsSection } from '@beta/core/types';

export interface SkillsInspectorPanelProps {
  section: SkillsSection;
  onChange: (next: SkillsSection) => void;
}

export function SkillsInspectorPanel({
  section,
  onChange,
}: SkillsInspectorPanelProps) {
  return (
    <div className="space-y-3 text-xs">
      <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-stone-500">
        Kỹ năng & Năng lực (R1 Card Controls)
      </h3>

      <label className="block">
        <span className="font-semibold text-stone-700">Tiêu đề mục</span>
        <input
          type="text"
          value={section.title}
          onChange={(e) => onChange({ ...section, title: e.target.value })}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="block">
          <span className="font-semibold text-stone-700">Rộng thẻ (Width)</span>
          <input
            type="text"
            data-testid="beta-inspector-skills-width"
            value={section.cardWidth ?? ''}
            placeholder="Ví dụ: 280px"
            onChange={(e) =>
              onChange({
                ...section,
                cardWidth: e.target.value || undefined,
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Cao thẻ (Height)</span>
          <input
            type="text"
            data-testid="beta-inspector-skills-height"
            value={section.cardHeight ?? ''}
            placeholder="Ví dụ: 180px"
            onChange={(e) =>
              onChange({
                ...section,
                cardHeight: e.target.value || undefined,
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Số cột (Columns)</span>
          <select
            data-testid="beta-inspector-skills-columns"
            value={String(section.cardColumns ?? 2)}
            onChange={(e) =>
              onChange({
                ...section,
                cardColumns: Number(e.target.value) as 1 | 2 | 3 | 4,
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          >
            <option value="1">1 cột</option>
            <option value="2">2 cột</option>
            <option value="3">3 cột</option>
            <option value="4">4 cột</option>
          </select>
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Căn thẻ (Align)</span>
          <select
            data-testid="beta-inspector-skills-align"
            value={section.cardAlign ?? 'left'}
            onChange={(e) =>
              onChange({
                ...section,
                cardAlign: e.target.value as 'left' | 'center' | 'right',
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          >
            <option value="left">Trái</option>
            <option value="center">Giữa</option>
            <option value="right">Phải</option>
          </select>
        </label>
      </div>
    </div>
  );
}
