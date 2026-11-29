'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useBetaMotion } from './BetaMotionProvider';
import './beta-effects.css';

export interface HorizontalScrollStripProps {
  children: React.ReactNode;
  className?: string;
  trackClassName?: string;
  ariaLabel?: string;
  showControls?: boolean;
  scrollStepPx?: number;
}

interface ScrollMetrics {
  isOverflowing: boolean;
  canLeft: boolean;
  canRight: boolean;
}

const INITIAL_METRICS: ScrollMetrics = {
  isOverflowing: false,
  canLeft: false,
  canRight: false,
};

export function HorizontalScrollStrip({
  children,
  className,
  trackClassName,
  ariaLabel = 'Thanh cuộn ngang',
  showControls,
  scrollStepPx,
}: HorizontalScrollStripProps) {
  const { config, prefersReducedMotion } = useBetaMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [metrics, setMetrics] = useState<ScrollMetrics>(INITIAL_METRICS);

  const controlsEnabled = (showControls ?? true) && config.enableHswControls;

  const updateMetrics = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;

    const isOverflowing = el.scrollWidth > el.clientWidth + 1;
    const canLeft = isOverflowing && el.scrollLeft > 1;
    const canRight =
      isOverflowing && el.scrollLeft + el.clientWidth < el.scrollWidth - 1;

    setMetrics((prev) => {
      if (
        prev.isOverflowing === isOverflowing &&
        prev.canLeft === canLeft &&
        prev.canRight === canRight
      ) {
        return prev;
      }
      return { isOverflowing, canLeft, canRight };
    });
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    updateMetrics();

    const handleScroll = () => {
      updateMetrics();
    };

    const handleResize = () => {
      updateMetrics();
    };

    const handleWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 1) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      if (event.deltaY === 0) return;

      const atLeftEdge = el.scrollLeft <= 0;
      const atRightEdge = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;

      if ((event.deltaY < 0 && !atLeftEdge) || (event.deltaY > 0 && !atRightEdge)) {
        event.preventDefault();
        el.scrollLeft += event.deltaY;
        updateMetrics();
      }
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    el.addEventListener('wheel', handleWheel, { passive: false });

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize);
    }

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        updateMetrics();
      });
      resizeObserver.observe(el);
    }

    let mutationObserver: MutationObserver | undefined;
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(() => {
        updateMetrics();
      });
      mutationObserver.observe(el, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    return () => {
      el.removeEventListener('scroll', handleScroll);
      el.removeEventListener('wheel', handleWheel);
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', handleResize);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (mutationObserver) {
        mutationObserver.disconnect();
      }
    };
  }, [updateMetrics]);

  const scrollByDirection = useCallback(
    (direction: -1 | 1) => {
      const el = trackRef.current;
      if (!el) return;

      const resolvedStep =
        typeof scrollStepPx === 'number' &&
        Number.isFinite(scrollStepPx) &&
        scrollStepPx > 0
          ? scrollStepPx
          : Math.max(160, Math.round(el.clientWidth * 0.65));

      const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
      if (typeof el.scrollBy === 'function') {
        el.scrollBy({
          left: direction * resolvedStep,
          behavior,
        });
      } else {
        el.scrollLeft += direction * resolvedStep;
      }
    },
    [scrollStepPx, prefersReducedMotion],
  );

  const rootClassName = [
    'hsw',
    'beta-hsw',
    metrics.isOverflowing ? 'has-overflow' : '',
    metrics.canLeft ? 'can-left' : '',
    metrics.canRight ? 'can-right' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const resolvedTrackClassName = ['hsw-track', trackClassName]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={rootClassName}
      data-beta-hsw=""
      data-hsw-controls={controlsEnabled ? 'true' : 'false'}
      data-can-scroll-left={metrics.canLeft ? 'true' : 'false'}
      data-can-scroll-right={metrics.canRight ? 'true' : 'false'}
    >
      <div
        ref={trackRef}
        className={resolvedTrackClassName}
        role="region"
        aria-label={ariaLabel}
      >
        {children}
      </div>

      {controlsEnabled && (
        <>
          <button
            type="button"
            className="hsw-b l"
            aria-label="Cuộn sang trái"
            hidden={!metrics.canLeft}
            onClick={() => scrollByDirection(-1)}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="hsw-b r"
            aria-label="Cuộn sang phải"
            hidden={!metrics.canRight}
            onClick={() => scrollByDirection(1)}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
