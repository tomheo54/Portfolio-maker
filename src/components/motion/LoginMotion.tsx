'use client';

import type { ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { MotionPreferenceProvider } from './MotionPreferenceProvider';

export function LoginMotion({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <MotionPreferenceProvider>
      <m.div
        data-testid="login-entry-motion"
        initial={prefersReducedMotion ? false : { opacity: 1, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.4,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {children}
      </m.div>
    </MotionPreferenceProvider>
  );
}
