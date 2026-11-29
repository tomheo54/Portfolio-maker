'use client';

import React from 'react';
import { ArrowLeftRight } from 'lucide-react';
import type { AboutSection } from '@beta/core/types';

export interface AboutInspectorPanelProps {
  section: AboutSection;
  onChange: (next: AboutSection) => void;
}

export function AboutInspectorPanel({
  section,
  onChange,
}: AboutInspectorPanelProps) {
  const currentPos =
    section.mediaPosition ?? (section.layoutInverted ? 'left' : 'right');

  function handleSwapMedia() {
    const nextPos: 'left' | 'right' = currentPos === 'left' ? 'right' : 'left';
    onChange({
      ...section,
      mediaPosition: nextPos,
      layoutInverted: nextPos === 'left',
    });
  }

  return (
    <div className="space-y-3 text-xs">
      <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-stone-500">
        Giới thiệu & Mục tiêu học tập
      </h3>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5">
        <button
          type="button"
          data-testid="beta-inspector-about-swap-media"
          onClick={handleSwapMedia}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          <span>Đổi bên ảnh ({currentPos === 'left' ? 'Trái' : 'Phải'})</span>
        </button>

        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            data-testid="beta-inspector-about-show-avatar"
            checked={section.showAvatar !== false}
            onChange={(e) =>
              onChange({ ...section, showAvatar: e.target.checked })
            }
            className="h-4 w-4 rounded border-stone-300 text-amber-800"
          />
          <span className="font-medium text-stone-700">Hiện ảnh chân dung</span>
        </label>
      </div>

      <label className="block">
        <span className="font-semibold text-stone-700">Tiêu đề mục</span>
        <input
          type="text"
          value={section.title}
          onChange={(e) => onChange({ ...section, title: e.target.value })}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Tiểu sử / Giới thiệu</span>
        <textarea
          rows={4}
          value={section.biography}
          onChange={(e) => onChange({ ...section, biography: e.target.value })}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Mục tiêu học tập</span>
        <textarea
          rows={2}
          value={section.learningGoals ?? ''}
          onChange={(e) =>
            onChange({ ...section, learningGoals: e.target.value })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Mục tiêu Portfolio</span>
        <textarea
          rows={2}
          value={section.portfolioObjective ?? ''}
          onChange={(e) =>
            onChange({ ...section, portfolioObjective: e.target.value })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>
    </div>
  );
}
