'use client';

import React from 'react';
import type { HeroSection } from '@beta/core/types';

export interface HeroInspectorPanelProps {
  section: HeroSection;
  onChange: (next: HeroSection) => void;
}

export function HeroInspectorPanel({
  section,
  onChange,
}: HeroInspectorPanelProps) {
  return (
    <div className="space-y-3 text-xs">
      <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-stone-500">
        Phần Mở đầu (Hero)
      </h3>

      <label className="block">
        <span className="font-semibold text-stone-700">Tiêu đề phụ (Eyebrow)</span>
        <input
          type="text"
          value={section.headline}
          onChange={(e) => onChange({ ...section, headline: e.target.value })}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Họ và tên</span>
        <input
          type="text"
          value={section.fullName}
          onChange={(e) => onChange({ ...section, fullName: e.target.value })}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Vai trò / Chức danh</span>
        <input
          type="text"
          value={section.roleTitle}
          onChange={(e) => onChange({ ...section, roleTitle: e.target.value })}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Giới thiệu ngắn</span>
        <textarea
          rows={3}
          value={section.shortBio}
          onChange={(e) => onChange({ ...section, shortBio: e.target.value })}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="flex cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          checked={section.showAvatar !== false}
          onChange={(e) =>
            onChange({ ...section, showAvatar: e.target.checked })
          }
          className="h-4 w-4 rounded border-stone-300 text-amber-800"
        />
        <span className="font-medium text-stone-700">Hiển thị ảnh đại diện Hero</span>
      </label>
    </div>
  );
}
