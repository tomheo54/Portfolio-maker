'use client';

import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { BetaRevealStyle } from '@beta/core/types';
import { useBetaMotion } from './BetaMotionProvider';
import { BetaStaggerSlotContext } from './StaggerGroup';
import './beta-effects.css';

export interface BlurFadeRevealProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  delayMs?: number;
  as?: keyof React.JSX.IntrinsicElements;
  className?: string;
  replayKey?: number;
  revealStyle?: BetaRevealStyle;
  style?: React.CSSProperties;
  threshold?: number;
  rootMargin?: string;
  fallbackTimeoutMs?: number;
}

const DEFAULT_THRESHOLD = 0.05;
const DEFAULT_ROOT_MARGIN = '0px 0px -16px 0px';
const DEFAULT_FALLBACK_TIMEOUT_MS = 1500;

function isNearOrAboveViewport(node: Element): boolean {
  if (typeof window === 'undefined') return false;
  const rect = node.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    return false;
  }
  const vh =
    window.innerHeight || document.documentElement?.clientHeight || 0;
  return rect.top <= vh + 24;
}

export function BlurFadeReveal({
  children,
  delayMs,
  as = 'div',
  className,
  replayKey: propReplayKey,
  revealStyle,
  style,
  threshold = DEFAULT_THRESHOLD,
  rootMargin = DEFAULT_ROOT_MARGIN,
  fallbackTimeoutMs = DEFAULT_FALLBACK_TIMEOUT_MS,
  ...rest
}: BlurFadeRevealProps) {
  const {
    config,
    replayKey: contextReplayKey,
    prefersReducedMotion,
  } = useBetaMotion();
  const staggerSlotDelay = useContext(BetaStaggerSlotContext);

  const effectiveStyle: BetaRevealStyle = prefersReducedMotion
    ? 'none'
    : (revealStyle ?? config.revealStyle);

  const effectiveDelayMs = useMemo(() => {
    if (effectiveStyle === 'none') return 0;
    const raw = delayMs ?? staggerSlotDelay ?? 0;
    const num = Number(raw);
    if (!Number.isFinite(num)) return 0;
    return Math.max(0, Math.min(1200, Math.round(num)));
  }, [effectiveStyle, delayMs, staggerSlotDelay]);

  const effectiveReplayKey =
    (Number.isFinite(contextReplayKey) ? contextReplayKey : 0) +
    (typeof propReplayKey === 'number' && Number.isFinite(propReplayKey)
      ? propReplayKey
      : 0);

  const elementRef = useRef<Element | null>(null);
  const prevReplayKeyRef = useRef<number>(effectiveReplayKey);

  const [isIn, setIsIn] = useState<boolean>(effectiveStyle === 'none');
  const [isResetting, setIsResetting] = useState<boolean>(false);

  useEffect(() => {
    if (effectiveStyle === 'none') {
      prevReplayKeyRef.current = effectiveReplayKey;
      setIsResetting(false);
      setIsIn(true);
      return;
    }

    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
    let observer: IntersectionObserver | undefined;
    let scrollListenerAttached = false;

    const cleanupObservers = () => {
      if (observer) {
        observer.disconnect();
        observer = undefined;
      }
      if (scrollListenerAttached && typeof window !== 'undefined') {
        window.removeEventListener('scroll', handleScroll);
        scrollListenerAttached = false;
      }
      if (fallbackTimer !== undefined) {
        clearTimeout(fallbackTimer);
        fallbackTimer = undefined;
      }
    };

    const markRevealed = () => {
      if (cancelled) return;
      setIsIn(true);
      cleanupObservers();
    };

    const handleScroll = () => {
      const node = elementRef.current;
      if (!node) return;
      if (isNearOrAboveViewport(node)) {
        markRevealed();
      }
    };

    const startRevealCycle = () => {
      if (cancelled) return;
      const node = elementRef.current;
      if (!node) {
        markRevealed();
        return;
      }

      if (
        isNearOrAboveViewport(node) ||
        typeof IntersectionObserver === 'undefined'
      ) {
        markRevealed();
        return;
      }

      observer = new IntersectionObserver(
        (entries) => {
          for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            if (entry.isIntersecting) {
              markRevealed();
              return;
            }
            const rect = entry.boundingClientRect;
            const vh =
              window.innerHeight || document.documentElement?.clientHeight || 0;
            if ((rect.width > 0 || rect.height > 0) && rect.top <= vh + 24) {
              markRevealed();
              return;
            }
          }
        },
        { threshold, rootMargin },
      );

      observer.observe(node);

      if (typeof window !== 'undefined') {
        window.addEventListener('scroll', handleScroll, { passive: true });
        scrollListenerAttached = true;
      }

      const safeFallbackMs = Math.max(
        200,
        (Number.isFinite(fallbackTimeoutMs)
          ? fallbackTimeoutMs
          : DEFAULT_FALLBACK_TIMEOUT_MS) + Math.min(effectiveDelayMs, 600),
      );
      fallbackTimer = setTimeout(markRevealed, safeFallbackMs);
    };

    if (prevReplayKeyRef.current !== effectiveReplayKey) {
      setIsResetting(true);
      setIsIn(false);

      if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
        raf1 = window.requestAnimationFrame(() => {
          if (cancelled) return;
          raf2 = window.requestAnimationFrame(() => {
            if (cancelled) return;
            prevReplayKeyRef.current = effectiveReplayKey;
            setIsResetting(false);
            startRevealCycle();
          });
        });
      } else {
        prevReplayKeyRef.current = effectiveReplayKey;
        setIsResetting(false);
        startRevealCycle();
      }
    } else {
      setIsResetting(false);
      startRevealCycle();
    }

    return () => {
      cancelled = true;
      if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        if (raf1) window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
      }
      cleanupObservers();
    };
  }, [
    effectiveStyle,
    effectiveReplayKey,
    effectiveDelayMs,
    threshold,
    rootMargin,
    fallbackTimeoutMs,
  ]);

  const revealed = isIn || effectiveStyle === 'none';

  const mergedClassName = [
    className,
    revealed ? 'is-in is-revealed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const mergedStyle = {
    ...style,
    '--beta-reveal-delay': `${effectiveDelayMs}ms`,
  } as React.CSSProperties;

  const elementProps: Record<string, unknown> = {
    ...rest,
    ref: elementRef,
    className: mergedClassName || undefined,
    style: mergedStyle,
    'data-beta-reveal': effectiveStyle,
    'data-beta-resetting': isResetting ? 'true' : undefined,
  };

  return React.createElement(as as string, elementProps, children);
}
