'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';

const revealEase = [0.16, 1, 0.3, 1] as const;

export function useNearestScrollContainer(
  targetRef: React.RefObject<HTMLElement | null>,
) {
  const [scrollContainer, setScrollContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    let parent = targetRef.current?.parentElement ?? null;
    while (parent) {
      const { overflowY } = window.getComputedStyle(parent);
      if (/(auto|scroll|overlay)/.test(overflowY)) {
        setScrollContainer(parent);
        return;
      }
      parent = parent.parentElement;
    }
    setScrollContainer(null);
  }, [targetRef]);

  return scrollContainer;
}

export function ContourReveal({
  children,
  root,
  className,
  delay = 0,
  direction = 'up',
  amount = 0.12,
  effect = 'reveal',
  once = true,
}: {
  children: ReactNode;
  root: Element | null;
  className?: string;
  delay?: number;
  direction?: 'up' | 'left' | 'right';
  amount?: number;
  effect?: 'reveal' | 'coverflow';
  once?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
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
      { root, threshold: amount, rootMargin: '0px 0px -5% 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [amount, once, reduceMotion, root]);

  const offset =
    direction === 'left' ? { x: 24 } : direction === 'right' ? { x: -24 } : { y: 28 };
  const coverflowOffset = direction === 'left' ? 38 : -38;
  const hiddenState =
    effect === 'coverflow'
      ? { opacity: 0.6, scale: 0.88, rotateY: coverflowOffset }
      : { opacity: 0, ...offset };
  const visibleState =
    effect === 'coverflow'
      ? { opacity: 1, scale: 1, rotateY: 0 }
      : { opacity: 1, x: 0, y: 0 };

  return (
    <m.div
      ref={ref}
      className={className}
      style={effect === 'coverflow' ? { transformStyle: 'preserve-3d' } : undefined}
      initial={reduceMotion ? false : hiddenState}
      animate={reduceMotion || visible ? visibleState : hiddenState}
      transition={{
        duration: reduceMotion ? 0 : 0.82,
        delay: reduceMotion ? 0 : delay,
        ease: revealEase,
      }}
    >
      {children}
    </m.div>
  );
}
