'use client';

import React from 'react';
import type { EducationSection, ExperienceSection } from '@beta/core/types';

export function EducationExperienceInspectorPanel({
  section,
  onChange,
}: {
  section: EducationSection | ExperienceSection;
  onChange: (next: EducationSection | ExperienceSection) => void;
}) {
  return (
    <div className="space-y-3 text-xs">
      <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-stone-500">
        {section.type === 'education' ? 'Học vấn' : 'Kinh nghiệm & Hoạt động'}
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

      {section.type === 'education' ? (
        <div className="space-y-2">
          {section.items.map((item, idx) => (
            <div
              key={`${item.school}-${idx}`}
              className="space-y-1.5 rounded-xl border border-stone-200 bg-stone-50 p-2.5"
            >
              <input
                type="text"
                value={item.school}
                onChange={(e) => {
                  const items = section.items.map((it, i) =>
                    i === idx ? { ...it, school: e.target.value } : it,
                  );
                  onChange({ ...section, items });
                }}
                className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs"
              />
              <input
                type="text"
                value={item.degree}
                onChange={(e) => {
                  const items = section.items.map((it, i) =>
                    i === idx ? { ...it, degree: e.target.value } : it,
                  );
                  onChange({ ...section, items });
                }}
                className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {section.items.map((item, idx) => (
            <div
              key={item.id}
              className="space-y-1.5 rounded-xl border border-stone-200 bg-stone-50 p-2.5"
            >
              <input
                type="text"
                value={item.role}
                onChange={(e) => {
                  const items = section.items.map((it, i) =>
                    i === idx ? { ...it, role: e.target.value } : it,
                  );
                  onChange({ ...section, items });
                }}
                className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs"
              />
              <textarea
                rows={2}
                value={item.description}
                onChange={(e) => {
                  const items = section.items.map((it, i) =>
                    i === idx ? { ...it, description: e.target.value } : it,
                  );
                  onChange({ ...section, items });
                }}
                className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
