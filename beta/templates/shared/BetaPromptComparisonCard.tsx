'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import type { ProjectItem, ThemeConfig } from '@beta/core/types';

export interface BetaPromptComparisonCardProps {
  comparison: NonNullable<ProjectItem['promptComparison']>;
  theme: ThemeConfig;
  variant?: 'default' | 'swiss';
  className?: string;
}

export function BetaPromptComparisonCard({
  comparison,
  theme,
  variant = 'default',
  className = '',
}: BetaPromptComparisonCardProps) {
  const isSwiss = variant === 'swiss';

  return (
    <div
      data-testid="beta-prompt-comparison"
      className={`min-w-0 space-y-3 rounded-xl border p-4 ${isSwiss ? 'rounded-none border-stone-900/20' : ''} ${className}`}
      style={{
        borderColor: isSwiss ? `${theme.secondaryColor}40` : `${theme.primaryColor}30`,
        backgroundColor: `${theme.primaryColor}08`,
      }}
    >
      <div
        className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
        style={{ color: theme.primaryColor }}
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>So sánh Prompt AI (Trước → Sau cải tiến)</span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div
          className="min-w-0 rounded-lg border p-3"
          style={{
            borderColor: isSwiss ? '#DC262645' : `${theme.textColor}1F`,
            backgroundColor: theme.surfaceColor,
          }}
        >
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider opacity-70">
            Prompt ban đầu
          </div>
          <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-xs leading-relaxed opacity-90">
            {comparison.initialPrompt}
          </div>
        </div>

        <div
          className="min-w-0 rounded-lg border p-3"
          style={{
            borderColor: isSwiss ? '#05966955' : `${theme.primaryColor}45`,
            backgroundColor: theme.surfaceColor,
          }}
        >
          <div
            className="mb-1 text-[10px] font-bold uppercase tracking-wider"
            style={{ color: theme.primaryColor }}
          >
            Prompt cải tiến
          </div>
          <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-xs leading-relaxed">
            {comparison.improvedPrompt}
          </div>
        </div>
      </div>

      {comparison.aiOutput && (
        <div
          className="min-w-0 rounded-lg border p-3"
          style={{
            borderColor: `${theme.secondaryColor}28`,
            backgroundColor: theme.surfaceColor,
          }}
        >
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider opacity-75">
            Kết quả AI đầu ra
          </div>
          <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-xs leading-relaxed opacity-95">
            {comparison.aiOutput}
          </div>
        </div>
      )}
    </div>
  );
}
