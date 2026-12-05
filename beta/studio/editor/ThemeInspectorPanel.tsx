'use client';

import React from 'react';
import { Palette } from 'lucide-react';
import {
  BackgroundIllustrationConfigSchema,
  TableOfContentsConfigSchema,
  type BackgroundIllustrationConfig,
  type TableOfContentsConfig,
} from '@beta/core/types';
import { useBetaPortfolioStore } from '@beta/core/store';

const FONT_OPTIONS = [
  'Be Vietnam Pro',
  'Playfair Display',
  'Lora',
  'Merriweather',
  'Plus Jakarta Sans',
  'Space Grotesk',
];

const BACKGROUND_PRESETS = [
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
] as const;

const BACKGROUND_MODES = [
  ['none', 'Không dùng'],
  ['preset', 'Mẫu có sẵn'],
  ['custom', 'Ảnh tùy chỉnh'],
] as const;

const BACKGROUND_POSITIONS = [
  ['cover', 'Phủ toàn trang'],
  ['pattern-repeat', 'Lặp lại'],
  ['top-right', 'Góc trên phải'],
  ['bottom-left', 'Góc dưới trái'],
  ['center', 'Chính giữa'],
] as const;

const FONT_CONTROL_CLASS =
  'mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none';

type SelectOption = readonly [string, string];

function SelectControl({
  label,
  testId,
  value,
  options,
  onChange,
}: {
  label: string;
  testId: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="font-semibold text-stone-700">{label}</span>
      <select
        data-testid={testId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={FONT_CONTROL_CLASS}
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

function ColorControl({
  label,
  testId,
  value,
  className = '',
  onChange,
}: {
  label: string;
  testId: string;
  value: string;
  className?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={`block ${className}`}>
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

function BackgroundSettings({
  config,
  onChange,
}: {
  config: BackgroundIllustrationConfig;
  onChange: (partial: Partial<BackgroundIllustrationConfig>) => void;
}) {
  return (
    <details className="border-t border-stone-200 pt-2">
      <summary className="cursor-pointer font-semibold text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-700">
        Nền minh họa
      </summary>
      <div className="mt-2 space-y-2.5">
        <SelectControl
          label="Kiểu nền"
          testId="beta-theme-background-mode"
          value={config.mode}
          options={BACKGROUND_MODES}
          onChange={(value) =>
            onChange({
              mode: value as BackgroundIllustrationConfig['mode'],
            })
          }
        />
        {config.mode === 'preset' && (
          <SelectControl
            label="Mẫu nền"
            testId="beta-theme-background-preset"
            value={config.presetId}
            options={BACKGROUND_PRESETS}
            onChange={(value) =>
              onChange({
                presetId: value as BackgroundIllustrationConfig['presetId'],
              })
            }
          />
        )}
        {config.mode === 'custom' && (
          <label className="block">
            <span className="font-semibold text-stone-700">URL ảnh nền</span>
            <input
              type="url"
              data-testid="beta-theme-background-url"
              value={config.customUrl ?? ''}
              onChange={(event) => onChange({ customUrl: event.target.value })}
              className={FONT_CONTROL_CLASS}
            />
          </label>
        )}
        <label className="block">
          <span className="font-semibold text-stone-700">
            Độ mờ ({config.opacity})
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            data-testid="beta-theme-background-opacity"
            value={config.opacity}
            onChange={(event) =>
              onChange({ opacity: Number(event.target.value) })
            }
            className="mt-1 w-full accent-amber-800"
          />
        </label>
        <label className="block">
          <span className="font-semibold text-stone-700">Làm mờ (px)</span>
          <input
            type="number"
            min={0}
            max={20}
            data-testid="beta-theme-background-blur"
            value={config.blur}
            onChange={(event) =>
              onChange({ blur: Number(event.target.value) })
            }
            className={FONT_CONTROL_CLASS}
          />
        </label>
        <SelectControl
          label="Vị trí nền"
          testId="beta-theme-background-position"
          value={config.position}
          options={BACKGROUND_POSITIONS}
          onChange={(value) =>
            onChange({
              position: value as BackgroundIllustrationConfig['position'],
            })
          }
        />
      </div>
    </details>
  );
}

function NavigationSettings({
  enabled,
  config,
  onToggle,
  onChange,
}: {
  enabled: boolean;
  config: TableOfContentsConfig;
  onToggle: (enabled: boolean) => void;
  onChange: (partial: Partial<TableOfContentsConfig>) => void;
}) {
  return (
    <details className="border-t border-stone-200 pt-2">
      <summary className="cursor-pointer font-semibold text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-700">
        Mục lục điều hướng
      </summary>
      <div className="mt-2 space-y-2.5">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            data-testid="beta-theme-toc-enabled"
            aria-label="Hiển thị mục lục"
            checked={enabled}
            onChange={(event) => onToggle(event.target.checked)}
            className="h-4 w-4 rounded border-stone-300 text-amber-800"
          />
          <span className="font-medium text-stone-700">Hiển thị mục lục</span>
        </label>
        {enabled && (
          <>
            <SelectControl
              label="Vị trí"
              testId="beta-theme-toc-placement"
              value={config.placement}
              options={[
                ['floating', 'Nổi'],
                ['top', 'Phía trên'],
              ]}
              onChange={(value) =>
                onChange({
                  placement: value as TableOfContentsConfig['placement'],
                })
              }
            />
            <SelectControl
              label="Cạnh"
              testId="beta-theme-toc-side"
              value={config.side}
              options={[
                ['left', 'Trái'],
                ['right', 'Phải'],
              ]}
              onChange={(value) =>
                onChange({ side: value as TableOfContentsConfig['side'] })
              }
            />
            <SelectControl
              label="Kiểu hiển thị"
              testId="beta-theme-toc-style"
              value={config.style}
              options={[
                ['pill', 'Viên tròn'],
                ['outline', 'Viền'],
                ['minimal', 'Tối giản'],
              ]}
              onChange={(value) =>
                onChange({ style: value as TableOfContentsConfig['style'] })
              }
            />
          </>
        )}
      </div>
    </details>
  );
}

export function ThemeInspectorPanel() {
  const theme = useBetaPortfolioStore((state) => state.document.base.theme);
  const updateTheme = useBetaPortfolioStore((state) => state.updateTheme);

  const background = BackgroundIllustrationConfigSchema.parse(
    theme.backgroundIllustration ?? { mode: 'none' },
  );
  const tableOfContents = TableOfContentsConfigSchema.parse(
    theme.tableOfContents ?? {},
  );
  const headingFonts = Array.from(new Set([theme.headingFont, ...FONT_OPTIONS]));
  const bodyFonts = Array.from(new Set([theme.bodyFont, ...FONT_OPTIONS]));

  function updateBackground(partial: Partial<BackgroundIllustrationConfig>) {
    updateTheme({
      backgroundIllustration: BackgroundIllustrationConfigSchema.parse({
        ...background,
        ...partial,
      }),
    });
  }

  function updateTableOfContents(partial: Partial<TableOfContentsConfig>) {
    updateTheme({
      tableOfContents: TableOfContentsConfigSchema.parse({
        ...tableOfContents,
        ...partial,
      }),
    });
  }

  const colors = [
    {
      label: 'Màu chủ đạo',
      testId: 'beta-theme-primary-color',
      value: theme.primaryColor,
      onChange: (value: string) => updateTheme({ primaryColor: value }),
    },
    {
      label: 'Màu phụ',
      testId: 'beta-theme-secondary-color',
      value: theme.secondaryColor,
      onChange: (value: string) => updateTheme({ secondaryColor: value }),
    },
    {
      label: 'Nền trang',
      testId: 'beta-theme-background-color',
      value: theme.backgroundColor,
      onChange: (value: string) => updateTheme({ backgroundColor: value }),
    },
    {
      label: 'Nền thẻ',
      testId: 'beta-theme-surface-color',
      value: theme.surfaceColor,
      onChange: (value: string) => updateTheme({ surfaceColor: value }),
    },
    {
      label: 'Màu chữ',
      testId: 'beta-theme-text-color',
      value: theme.textColor,
      className: 'col-span-2',
      onChange: (value: string) => updateTheme({ textColor: value }),
    },
  ];

  return (
    <section
      data-testid="beta-inspector-theme-panel"
      className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5"
    >
      <div className="mb-2.5 flex items-center gap-1.5">
        <Palette className="h-3.5 w-3.5 text-amber-800" />
        <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-stone-900">
          Giao diện tổng thể
        </h3>
      </div>

      <div className="space-y-2.5 text-xs">
        <div className="grid grid-cols-2 gap-2">
          {colors.map((color) => (
            <ColorControl key={color.testId} {...color} />
          ))}
        </div>

        <SelectControl
          label="Phông tiêu đề"
          testId="beta-theme-heading-font"
          value={theme.headingFont}
          options={headingFonts.map((font) => [font, font] as const)}
          onChange={(headingFont) => updateTheme({ headingFont })}
        />
        <SelectControl
          label="Phông nội dung"
          testId="beta-theme-body-font"
          value={theme.bodyFont}
          options={bodyFonts.map((font) => [font, font] as const)}
          onChange={(bodyFont) => updateTheme({ bodyFont })}
        />

        <BackgroundSettings
          config={background}
          onChange={updateBackground}
        />
        <NavigationSettings
          enabled={Boolean(theme.tableOfContents)}
          config={tableOfContents}
          onToggle={(enabled) =>
            updateTheme({
              tableOfContents: enabled ? tableOfContents : undefined,
            })
          }
          onChange={updateTableOfContents}
        />
      </div>
    </section>
  );
}
