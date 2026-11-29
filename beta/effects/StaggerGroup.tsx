'use client';

import React, { createContext, useMemo } from 'react';
import { useBetaMotion } from './BetaMotionProvider';

export const BetaStaggerSlotContext = createContext<number | undefined>(
  undefined,
);

export interface StaggerGroupProps {
  children: React.ReactNode;
  staggerMs?: number;
  baseDelayMs?: number;
  maxStaggerSteps?: number;
  className?: string;
  style?: React.CSSProperties;
  as?: keyof React.JSX.IntrinsicElements;
}

export function StaggerGroup({
  children,
  staggerMs,
  baseDelayMs = 0,
  maxStaggerSteps = 8,
  className,
  style,
  as,
}: StaggerGroupProps) {
  const { config, prefersReducedMotion } = useBetaMotion();

  const resolvedStaggerMs = useMemo(() => {
    if (prefersReducedMotion || config.revealStyle === 'none') {
      return 0;
    }
    const raw = staggerMs ?? config.staggerMs;
    const num = Number(raw);
    if (!Number.isFinite(num)) return config.staggerMs;
    return Math.max(0, Math.min(300, Math.round(num)));
  }, [prefersReducedMotion, config.revealStyle, config.staggerMs, staggerMs]);

  const safeBaseDelayMs = useMemo(() => {
    if (prefersReducedMotion || config.revealStyle === 'none') {
      return 0;
    }
    const num = Number(baseDelayMs);
    if (!Number.isFinite(num)) return 0;
    return Math.max(0, Math.min(1200, Math.round(num)));
  }, [prefersReducedMotion, config.revealStyle, baseDelayMs]);

  const safeMaxSteps = useMemo(() => {
    const num = Number(maxStaggerSteps);
    if (!Number.isFinite(num)) return 8;
    return Math.max(0, Math.min(50, Math.floor(num)));
  }, [maxStaggerSteps]);

  const staggeredChildren = useMemo(() => {
    const items = React.Children.toArray(children);
    let elementIdx = 0;

    return items.map((child, arrayIdx) => {
      if (!React.isValidElement(child)) {
        return child;
      }

      const step = Math.min(elementIdx, safeMaxSteps);
      const itemDelay = safeBaseDelayMs + step * resolvedStaggerMs;
      elementIdx += 1;

      const key = child.key ?? `stagger-slot-${arrayIdx}`;
      return (
        <BetaStaggerSlotContext.Provider key={key} value={itemDelay}>
          {child}
        </BetaStaggerSlotContext.Provider>
      );
    });
  }, [children, safeBaseDelayMs, safeMaxSteps, resolvedStaggerMs]);

  if (as || className || style) {
    const Tag = as ?? 'div';
    return React.createElement(Tag, { className, style }, staggeredChildren);
  }

  return <>{staggeredChildren}</>;
}
