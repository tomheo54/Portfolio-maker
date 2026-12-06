'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { MotionPreferenceProvider } from './MotionPreferenceProvider';

const decelerationEase = [0.22, 1, 0.36, 1] as const;

interface PortfolioRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  testId?: string;
  style?: CSSProperties;
}

export function PortfolioReveal({
  children,
  className,
  delay = 0,
  distance = 32,
  testId,
  style,
}: PortfolioRevealProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <MotionPreferenceProvider>
      <m.div
        data-testid={testId}
        className={className}
        style={style}
        initial={prefersReducedMotion ? false : { opacity: 0, y: distance }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.72,
          delay: prefersReducedMotion ? 0 : delay,
          ease: decelerationEase,
        }}
      >
        {children}
      </m.div>
    </MotionPreferenceProvider>
  );
}

interface PortfolioStaggerProps {
  children: ReactNode;
  className?: string;
  testId?: string;
}

export function PortfolioStagger({
  children,
  className,
  testId,
}: PortfolioStaggerProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <MotionPreferenceProvider>
      <m.div
        data-testid={testId}
        className={className}
        initial={prefersReducedMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={{
          hidden: {},
          visible: {
            transition: {
              staggerChildren: prefersReducedMotion ? 0 : 0.08,
              delayChildren: prefersReducedMotion ? 0 : 0.04,
            },
          },
        }}
      >
        {children}
      </m.div>
    </MotionPreferenceProvider>
  );
}

export function PortfolioStaggerItem({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <MotionPreferenceProvider>
      <m.div
        className={className}
        style={style}
        variants={{
          hidden: { opacity: 0, y: prefersReducedMotion ? 0 : 24 },
          visible: {
            opacity: 1,
            y: 0,
            transition: {
              duration: prefersReducedMotion ? 0 : 0.62,
              ease: decelerationEase,
            },
          },
        }}
      >
        {children}
      </m.div>
    </MotionPreferenceProvider>
  );
}
