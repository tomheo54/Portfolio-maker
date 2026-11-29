'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import { useBetaPortfolioStore } from '@beta/core/store';
import type { BetaRevealStyle, BetaTransitionPreset } from '@beta/core/types';

export function MotionInspectorPanel() {
  const motion = useBetaPortfolioStore((state) => state.motion);
  const updateMotionConfig = useBetaPortfolioStore(
    (state) => state.updateMotionConfig,
  );

  return (
    <section
      data-testid="beta-inspector-motion-panel"
      className="rounded-2xl border border-amber-700/20 bg-amber-50/40 p-3.5"
    >
      <div className="mb-2.5 flex items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5 text-amber-800" />
        <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-amber-950">
          Hiệu ứng & Chuyển cảnh
        </h3>
      </div>

      <div className="space-y-2.5 text-xs">
        <label className="block">
          <span className="font-semibold text-stone-700">Kiểu xuất hiện (Reveal)</span>
          <select
            data-testid="beta-inspector-reveal-style"
            value={motion.revealStyle}
            onChange={(e) =>
              updateMotionConfig({
                revealStyle: e.target.value as BetaRevealStyle,
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          >
            <option value="blur-fade">Blur Fade (Mờ sang nét)</option>
            <option value="slide-up">Slide Up (Trượt nhẹ lên)</option>
            <option value="none">Không hiệu ứng (Hiển thị ngay)</option>
          </select>
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Chuyển cảnh trang</span>
          <select
            data-testid="beta-inspector-transition-preset"
            value={motion.transitionPreset}
            onChange={(e) =>
              updateMotionConfig({
                transitionPreset: e.target.value as BetaTransitionPreset,
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          >
            <option value="smooth-scroll">Smooth Scroll</option>
            <option value="fade-morph">Fade Morph</option>
            <option value="slide-deck">Slide Deck</option>
          </select>
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">
            Độ trễ nối tiếp (Stagger ms: 0–300)
          </span>
          <input
            type="number"
            min={0}
            max={300}
            step={10}
            data-testid="beta-inspector-stagger-ms"
            value={motion.staggerMs}
            onChange={(e) => {
              const raw = Number(e.target.value);
              const clamped = Number.isFinite(raw)
                ? Math.max(0, Math.min(300, Math.round(raw)))
                : 0;
              updateMotionConfig({ staggerMs: clamped });
            }}
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          />
        </label>

        <label className="flex cursor-pointer items-center gap-2 pt-0.5">
          <input
            type="checkbox"
            data-testid="beta-inspector-card-elevation"
            checked={motion.cardElevation}
            onChange={(e) =>
              updateMotionConfig({ cardElevation: e.target.checked })
            }
            className="h-4 w-4 rounded border-stone-300 text-amber-800"
          />
          <span className="font-medium text-stone-700">
            Nâng thẻ khi di chuột (Card Elevation)
          </span>
        </label>
      </div>
    </section>
  );
}
