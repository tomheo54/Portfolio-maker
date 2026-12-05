'use client';

import React from 'react';
import {
  SectionMotifSchema,
  type PortfolioSection,
  type SectionMotif,
  type ThemeConfig,
} from '@beta/core/types';

const FONT_OPTIONS = [
  'Be Vietnam Pro',
  'Playfair Display',
  'Lora',
  'Merriweather',
  'Plus Jakarta Sans',
  'Space Grotesk',
];

const CONTROL_CLASS =
  'mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none';

const MOTIF_OPTIONS: readonly [SectionMotif, string][] = [
  ['none', 'Không có'],
  ['canva-musical', 'Canva âm nhạc'],
  ['botanical-leaves', 'Lá thực vật'],
  ['cyber-mesh', 'Lưới công nghệ'],
  ['geometric-dots', 'Chấm hình học'],
  ['abstract-blobs', 'Hình trừu tượng'],
  ['celestial-sparkles', 'Ánh sao'],
  ['vintage-parchment', 'Giấy cổ điển'],
  ['minimalist-contour', 'Đường nét tối giản'],
  ['halftone-field', 'Halftone'],
  ['editorial-arcs', 'Cung biên tập'],
  ['soft-paper-waves', 'Sóng giấy'],
  ['quiet-starburst', 'Tia sáng nhẹ'],
];

function ColorControl({
  label,
  testId,
  value,
  onChange,
}: {
  label: string;
  testId: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="font-semibold text-stone-700">{label}</span>
      <input
        type="color"
        data-testid={testId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-9 w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-1"
      />
    </label>
  );
}

function normalizeHex(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const resolved = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(resolved)) return resolved;
  if (/^#[0-9a-f]{3}$/i.test(resolved)) {
    return `#${resolved[1]}${resolved[1]}${resolved[2]}${resolved[2]}${resolved[3]}${resolved[3]}`;
  }
  return undefined;
}

function toInputColor(value: string | undefined, fallback: string): string {
  return normalizeHex(value) ?? normalizeHex(fallback) ?? '#000000';
}

export function SectionAppearanceInspectorPanel({
  section,
  theme,
  onChange,
}: {
  section: PortfolioSection;
  theme: ThemeConfig;
  onChange: (section: PortfolioSection) => void;
}) {
  const tags = section.tags ?? [];
  const headingFont = section.headingFont ?? theme.headingFont;
  const bodyFont = section.bodyFont ?? theme.bodyFont;
  const headingFonts = Array.from(new Set([headingFont, ...FONT_OPTIONS]));
  const bodyFonts = Array.from(new Set([bodyFont, ...FONT_OPTIONS]));

  return (
    <section
      data-testid="beta-inspector-section-appearance-panel"
      className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5"
    >
      <h3 className="mb-2.5 font-heading text-xs font-bold uppercase tracking-wider text-stone-900">
        Giao diện mục
      </h3>

      <div className="space-y-2.5 text-xs">
        <label className="block">
          <span className="font-semibold text-stone-700">Họa tiết riêng</span>
          <select
            data-testid="beta-section-appearance-motif"
            value={section.motif ?? 'none'}
            onChange={(event) => {
              const motif = SectionMotifSchema.safeParse(event.target.value);
              if (motif.success) onChange({ ...section, motif: motif.data });
            }}
            className={CONTROL_CLASS}
          >
            {MOTIF_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <ColorControl
            label="Màu nhấn"
            testId="beta-section-appearance-accent-color"
            value={toInputColor(section.accentColor, theme.primaryColor)}
            onChange={(accentColor) => onChange({ ...section, accentColor })}
          />
          <ColorControl
            label="Màu nền mục"
            testId="beta-section-appearance-background-color"
            value={toInputColor(section.backgroundColor, theme.backgroundColor)}
            onChange={(backgroundColor) =>
              onChange({ ...section, backgroundColor })
            }
          />
          <ColorControl
            label="Nền thẻ"
            testId="beta-section-appearance-surface-color"
            value={toInputColor(section.surfaceColor, theme.surfaceColor)}
            onChange={(surfaceColor) => onChange({ ...section, surfaceColor })}
          />
          <ColorControl
            label="Màu chữ"
            testId="beta-section-appearance-text-color"
            value={toInputColor(section.textColor, theme.textColor)}
            onChange={(textColor) => onChange({ ...section, textColor })}
          />
          <ColorControl
            label="Màu tiêu đề"
            testId="beta-section-appearance-heading-color"
            value={toInputColor(section.headingColor, theme.textColor)}
            onChange={(headingColor) =>
              onChange({ ...section, headingColor })
            }
          />
        </div>

        <label className="block">
          <span className="font-semibold text-stone-700">Phông tiêu đề</span>
          <select
            data-testid="beta-section-appearance-heading-font"
            value={headingFont}
            onChange={(event) =>
              onChange({ ...section, headingFont: event.target.value })
            }
            className={CONTROL_CLASS}
          >
            {headingFonts.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Phông nội dung</span>
          <select
            data-testid="beta-section-appearance-body-font"
            value={bodyFont}
            onChange={(event) =>
              onChange({ ...section, bodyFont: event.target.value })
            }
            className={CONTROL_CLASS}
          >
            {bodyFonts.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Thẻ nội dung</span>
          <textarea
            data-testid="beta-section-appearance-tags"
            value={tags.join('\n')}
            onChange={(event) =>
              onChange({
                ...section,
                tags: event.target.value
                  .split('\n')
                  .map((tag) => tag.trim())
                  .filter(Boolean),
              })
            }
            rows={3}
            placeholder="Mỗi thẻ trên một dòng"
            className={CONTROL_CLASS}
          />
        </label>
      </div>
    </section>
  );
}
