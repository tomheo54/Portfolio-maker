'use client';

import { useMemo, useRef, type ReactNode } from 'react';
import { useReducedMotion, useScroll, useTransform } from 'motion/react';
import * as m from 'motion/react-m';

const revealEase = [0.22, 1, 0.36, 1] as const;

export function findNearestScrollContainer(
  element: HTMLElement | null,
): HTMLElement | null {
  if (typeof window === 'undefined') return null;

  let ancestor = element?.parentElement ?? null;
  while (ancestor && ancestor !== document.body) {
    const overflowY = window.getComputedStyle(ancestor).overflowY;
    const canScrollVertically = ancestor.scrollHeight > ancestor.clientHeight + 1;
    if (
      canScrollVertically &&
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay')
    ) {
      return ancestor;
    }
    ancestor = ancestor.parentElement;
  }

  return null;
}

function useScrollContainerRef(container: HTMLElement | null) {
  return useMemo(() => (container ? { current: container } : undefined), [container]);
}

export function AtelierReveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <m.div
      className={className}
      initial={reducedMotion ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: reducedMotion ? 0 : 0.72,
        delay: reducedMotion ? 0 : delay,
        ease: revealEase,
      }}
    >
      {children}
    </m.div>
  );
}

export function AtelierStagger({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <m.div
      className={className}
      initial={reducedMotion ? false : 'hidden'}
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: reducedMotion ? 0 : 0.08,
            delayChildren: reducedMotion ? 0 : 0.04,
          },
        },
      }}
    >
      {children}
    </m.div>
  );
}

export function AtelierStaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <m.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: reducedMotion ? 0 : 22 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: reducedMotion ? 0 : 0.62,
            ease: revealEase,
          },
        },
      }}
      whileHover={reducedMotion ? undefined : { y: -4 }}
      transition={{ duration: 0.3, ease: revealEase }}
    >
      {children}
    </m.div>
  );
}

export function AtelierParallaxLayer({
  container,
  children,
  className,
}: {
  container: HTMLElement | null;
  children: ReactNode;
  className?: string;
}) {
  const targetRef = useRef<HTMLDivElement>(null);
  const containerRef = useScrollContainerRef(container);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    container: containerRef,
    target: targetRef,
    offset: ['start start', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, -72]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);

  return (
    <div ref={targetRef} className={className}>
      <m.div
        className="h-full w-full"
        style={reducedMotion ? undefined : { y, scale }}
      >
        {children}
      </m.div>
    </div>
  );
}
