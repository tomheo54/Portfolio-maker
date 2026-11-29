'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { BetaTransitionPreset } from '@beta/core/types';
import { useBetaMotion } from './BetaMotionProvider';
import './beta-effects.css';

export interface PageTransitionShellProps {
  preset?: BetaTransitionPreset;
  activeKey: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

const VALID_PRESETS: readonly BetaTransitionPreset[] = [
  'smooth-scroll',
  'fade-morph',
  'slide-deck',
];

const SAFETY_TIMEOUT_MS = 480;

export function PageTransitionShell({
  preset,
  activeKey,
  className,
  style,
  children,
}: PageTransitionShellProps) {
  const { config, replayKey, prefersReducedMotion } = useBetaMotion();

  const candidatePreset = preset ?? config.transitionPreset;
  const resolvedPreset: BetaTransitionPreset = prefersReducedMotion
    ? 'smooth-scroll'
    : VALID_PRESETS.includes(candidatePreset)
      ? candidatePreset
      : 'smooth-scroll';

  const prevActiveKeyRef = useRef<string>(activeKey);
  const prevReplayKeyRef = useRef<number>(replayKey);
  const cycleRef = useRef<number>(0);

  const [enterState, setEnterState] = useState<{
    phase: 'a' | 'b' | null;
    cycle: number;
  }>({ phase: null, cycle: 0 });

  useEffect(() => {
    const keyChanged = prevActiveKeyRef.current !== activeKey;
    const replayChanged = prevReplayKeyRef.current !== replayKey;

    if (!keyChanged && !replayChanged) {
      return;
    }

    prevActiveKeyRef.current = activeKey;
    prevReplayKeyRef.current = replayKey;

    if (prefersReducedMotion) {
      setEnterState({ phase: null, cycle: cycleRef.current });
      return;
    }

    cycleRef.current += 1;
    const nextPhase: 'a' | 'b' = cycleRef.current % 2 === 1 ? 'a' : 'b';
    setEnterState({ phase: nextPhase, cycle: cycleRef.current });
  }, [activeKey, replayKey, prefersReducedMotion]);

  useEffect(() => {
    if (!enterState.phase) return;
    const timer = setTimeout(() => {
      setEnterState((prev) =>
        prev.cycle === enterState.cycle ? { ...prev, phase: null } : prev,
      );
    }, SAFETY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [enterState.phase, enterState.cycle]);

  const handleAnimationEnd = (event: React.AnimationEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    setEnterState((prev) => (prev.phase ? { ...prev, phase: null } : prev));
  };

  const enterClass =
    enterState.phase === 'a'
      ? 'is-entering-a'
      : enterState.phase === 'b'
        ? 'is-entering-b'
        : '';

  const shellClassName = ['beta-transition-shell', className]
    .filter(Boolean)
    .join(' ');

  const innerClassName = ['beta-transition-inner', enterClass]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={shellClassName}
      style={style}
      data-active-key={activeKey}
    >
      <div
        className={innerClassName}
        data-beta-transition={resolvedPreset}
        onAnimationEnd={handleAnimationEnd}
      >
        {children}
      </div>
    </div>
  );
}
