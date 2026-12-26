'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import * as m from 'motion/react-m';

export const CONTOUR_EASE = [0.16, 1, 0.3, 1] as const;

export function useNearestScrollContainer(
  targetRef: React.RefObject<HTMLElement | null>,
) {
  const [scrollContainer, setScrollContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    let parent = targetRef.current?.parentElement ?? null;
    while (parent) {
      const { overflowY } = window.getComputedStyle(parent);
      const isScrollableStyle = /(auto|scroll|overlay)/.test(overflowY);
      if (isScrollableStyle && parent.scrollHeight > parent.clientHeight + 2) {
        setScrollContainer(parent);
        return;
      }
      parent = parent.parentElement;
    }
    setScrollContainer(null);
  }, [targetRef]);

  return scrollContainer;
}

export function ContourScrollProgress({
  scrollContainer,
}: {
  scrollContainer: HTMLElement | null;
}) {
  const reduceMotion = useReducedMotion();
  const containerRef = useMemo(
    () => (scrollContainer ? { current: scrollContainer } : undefined),
    [scrollContainer],
  );

  const { scrollYProgress } = useScroll(
    containerRef ? { container: containerRef } : undefined,
  );
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  if (reduceMotion) return null;

  return (
    <m.div
      aria-hidden="true"
      className="ct-scroll-progress"
      style={{ scaleX }}
    />
  );
}

export function ContourParallax({
  children,
  scrollContainer,
  offset = 32,
  className,
}: {
  children: ReactNode;
  scrollContainer: HTMLElement | null;
  offset?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const containerRef = useMemo(
    () => (scrollContainer ? { current: scrollContainer } : undefined),
    [scrollContainer],
  );

  const { scrollYProgress } = useScroll({
    target: ref,
    container: containerRef,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div ref={ref} style={{ y }} className={className}>
      {children}
    </m.div>
  );
}

export function ContourReveal({
  children,
  root,
  className,
  delay = 0,
  direction = 'up',
  amount = 0.01,
  effect = 'reveal',
  once = true,
  immediate = false,
}: {
  children: ReactNode;
  root: Element | null;
  className?: string;
  delay?: number;
  direction?: 'up' | 'left' | 'right';
  amount?: number;
  effect?: 'reveal' | 'pop' | 'fade' | 'coverflow';
  once?: boolean;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(immediate);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (immediate) {
      setVisible(true);
      return;
    }
    const node = ref.current;
    if (!node || reduceMotion || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          if (once) observer.unobserve(node);
        } else if (!once) {
          setVisible(false);
        }
      },
      { root, threshold: amount, rootMargin: '0px 0px 40px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [amount, immediate, once, reduceMotion, root]);

  const offset =
    direction === 'left' ? { x: 24 } : direction === 'right' ? { x: -24 } : { y: 28 };
  const coverflowOffset = direction === 'left' ? 28 : -28;

  const hiddenState =
    effect === 'coverflow'
      ? { opacity: 0, scale: 0.92, rotateY: coverflowOffset }
      : effect === 'pop'
        ? { opacity: 0, scale: 0.94, y: 14 }
        : effect === 'fade'
          ? { opacity: 0 }
          : { opacity: 0, ...offset };

  const visibleState =
    effect === 'coverflow'
      ? { opacity: 1, scale: 1, rotateY: 0 }
      : effect === 'pop'
        ? { opacity: 1, scale: 1, y: 0 }
        : effect === 'fade'
          ? { opacity: 1 }
          : { opacity: 1, x: 0, y: 0 };

  const duration =
    reduceMotion ? 0 : effect === 'fade' ? 0.9 : effect === 'pop' ? 0.72 : 0.85;

  return (
    <m.div
      ref={ref}
      className={className}
      style={effect === 'coverflow' ? { transformStyle: 'preserve-3d' } : undefined}
      initial={reduceMotion ? false : hiddenState}
      animate={reduceMotion || visible ? visibleState : hiddenState}
      transition={{
        duration,
        delay: reduceMotion ? 0 : delay,
        ease: CONTOUR_EASE,
      }}
    >
      {children}
    </m.div>
  );
}
