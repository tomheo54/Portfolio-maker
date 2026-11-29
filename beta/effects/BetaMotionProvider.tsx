'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DEFAULT_BETA_MOTION_CONFIG,
  type BetaMotionConfig,
  type BetaRevealStyle,
  type BetaTransitionPreset,
} from '@beta/core/types';
import './beta-effects.css';

export interface BetaMotionContextValue {
  config: BetaMotionConfig;
  replayKey: number;
  prefersReducedMotion: boolean;
  triggerReplay: () => void;
}

export interface BetaMotionProviderProps {
  config?: Partial<BetaMotionConfig>;
  replayKey?: number;
  onReplay?: () => void;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

const VALID_REVEAL_STYLES: readonly BetaRevealStyle[] = [
  'blur-fade',
  'slide-up',
  'none',
];

const VALID_TRANSITION_PRESETS: readonly BetaTransitionPreset[] = [
  'smooth-scroll',
  'fade-morph',
  'slide-deck',
];

function normalizeMotionConfig(
  input?: Partial<BetaMotionConfig>,
): BetaMotionConfig {
  const revealStyle: BetaRevealStyle =
    input?.revealStyle && VALID_REVEAL_STYLES.includes(input.revealStyle)
      ? input.revealStyle
      : DEFAULT_BETA_MOTION_CONFIG.revealStyle;

  const transitionPreset: BetaTransitionPreset =
    input?.transitionPreset &&
    VALID_TRANSITION_PRESETS.includes(input.transitionPreset)
      ? input.transitionPreset
      : DEFAULT_BETA_MOTION_CONFIG.transitionPreset;

  const rawStagger = Number(input?.staggerMs);
  const staggerMs = Number.isFinite(rawStagger)
    ? Math.max(0, Math.min(300, Math.round(rawStagger)))
    : DEFAULT_BETA_MOTION_CONFIG.staggerMs;

  return {
    revealStyle,
    staggerMs,
    transitionPreset,
    cardElevation:
      typeof input?.cardElevation === 'boolean'
        ? input.cardElevation
        : DEFAULT_BETA_MOTION_CONFIG.cardElevation,
    enableReplay:
      typeof input?.enableReplay === 'boolean'
        ? input.enableReplay
        : DEFAULT_BETA_MOTION_CONFIG.enableReplay,
    enableHswControls:
      typeof input?.enableHswControls === 'boolean'
        ? input.enableHswControls
        : DEFAULT_BETA_MOTION_CONFIG.enableHswControls,
  };
}

const DEFAULT_CONTEXT_VALUE: BetaMotionContextValue = {
  config: DEFAULT_BETA_MOTION_CONFIG,
  replayKey: 0,
  prefersReducedMotion: false,
  triggerReplay: () => {},
};

const BetaMotionContext = createContext<BetaMotionContextValue>(
  DEFAULT_CONTEXT_VALUE,
);

export function BetaMotionProvider({
  config,
  replayKey = 0,
  onReplay,
  className,
  style,
  children,
}: BetaMotionProviderProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [localReplayKey, setLocalReplayKey] = useState(0);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }

    // Legacy Safari/WebKit fallback
    const legacyMq = mediaQuery as MediaQueryList & {
      addListener?: (cb: (e: MediaQueryListEvent) => void) => void;
      removeListener?: (cb: (e: MediaQueryListEvent) => void) => void;
    };
    if (typeof legacyMq.addListener === 'function') {
      legacyMq.addListener(handleChange);
      return () => legacyMq.removeListener?.(handleChange);
    }
  }, []);

  const normalizedConfig = useMemo(
    () => normalizeMotionConfig(config),
    [
      config?.revealStyle,
      config?.staggerMs,
      config?.transitionPreset,
      config?.cardElevation,
      config?.enableReplay,
      config?.enableHswControls,
    ],
  );

  const effectiveReplayKey =
    (Number.isFinite(replayKey) ? replayKey : 0) + localReplayKey;

  const triggerReplay = useCallback(() => {
    if (!normalizedConfig.enableReplay) return;
    if (onReplay) {
      onReplay();
    } else {
      setLocalReplayKey((prev) => prev + 1);
    }
  }, [normalizedConfig.enableReplay, onReplay]);

  const contextValue = useMemo<BetaMotionContextValue>(
    () => ({
      config: normalizedConfig,
      replayKey: effectiveReplayKey,
      prefersReducedMotion,
      triggerReplay,
    }),
    [normalizedConfig, effectiveReplayKey, prefersReducedMotion, triggerReplay],
  );

  const effectiveRevealStyle: BetaRevealStyle = prefersReducedMotion
    ? 'none'
    : normalizedConfig.revealStyle;

  return (
    <BetaMotionContext.Provider value={contextValue}>
      <div
        data-beta-motion-root=""
        data-reveal-style={effectiveRevealStyle}
        data-transition-preset={normalizedConfig.transitionPreset}
        data-card-elevation={
          normalizedConfig.cardElevation && !prefersReducedMotion
            ? 'enabled'
            : 'disabled'
        }
        data-replay-key={String(effectiveReplayKey)}
        className={className}
        style={style}
      >
        {children}
      </div>
    </BetaMotionContext.Provider>
  );
}

export function useBetaMotion(): BetaMotionContextValue {
  return useContext(BetaMotionContext);
}
