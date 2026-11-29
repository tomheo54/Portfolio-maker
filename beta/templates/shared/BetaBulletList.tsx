'use client';

import React from 'react';
import { Check, Star } from 'lucide-react';

export type BetaBulletShape =
  | 'none'
  | 'circle'
  | 'square'
  | 'hyphen'
  | 'star'
  | 'check'
  | 'diamond';

export interface BetaBulletListProps {
  items: string[];
  shape?: BetaBulletShape;
  accentColor?: string;
  textColor?: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
  itemClassName?: string;
  textStyle?: React.CSSProperties;
}

function BetaBulletMarker({
  shape,
  color,
}: {
  shape: Exclude<BetaBulletShape, 'none'>;
  color: string;
}) {
  switch (shape) {
    case 'hyphen':
      return (
        <span
          className="mt-0.5 inline-block shrink-0 font-bold leading-none select-none"
          style={{ color }}
          aria-hidden="true"
        >
          —
        </span>
      );
    case 'square':
      return (
        <span
          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-none select-none"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
      );
    case 'star':
      return (
        <Star
          className="mt-1 h-3.5 w-3.5 shrink-0 select-none"
          style={{ color, fill: color }}
          aria-hidden="true"
        />
      );
    case 'check':
      return (
        <Check
          className="mt-1 h-3.5 w-3.5 shrink-0 select-none"
          style={{ color }}
          aria-hidden="true"
        />
      );
    case 'diamond':
      return (
        <span
          className="mt-2 h-2 w-2 shrink-0 rotate-45 select-none"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
      );
    case 'circle':
    default:
      return (
        <span
          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full select-none"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
      );
  }
}

export function BetaBulletList({
  items,
  shape = 'none',
  accentColor = 'var(--primary, #735340)',
  textColor,
  align = 'left',
  className = '',
  itemClassName = '',
  textStyle,
}: BetaBulletListProps) {
  const cleanItems = items.map((item) => item.trim()).filter(Boolean);
  const resolvedShape: BetaBulletShape = shape ?? 'none';

  const alignClass =
    align === 'center'
      ? 'text-center'
      : align === 'right'
        ? 'text-right'
        : 'text-left';

  const flexAlignClass =
    align === 'center'
      ? 'justify-center'
      : align === 'right'
        ? 'justify-end'
        : 'justify-start';

  if (cleanItems.length === 0) {
    return (
      <div
        data-bullet-shape={resolvedShape}
        className={`hidden ${className}`}
        aria-hidden="true"
      />
    );
  }

  if (resolvedShape === 'none') {
    return (
      <div
        data-bullet-shape="none"
        className={`space-y-2 ${alignClass} ${className}`}
        style={textColor ? { color: textColor, ...textStyle } : textStyle}
      >
        {cleanItems.map((item, idx) => (
          <p
            key={idx}
            className={`whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed ${itemClassName}`}
          >
            {item}
          </p>
        ))}
      </div>
    );
  }

  return (
    <ul
      data-bullet-shape={resolvedShape}
      className={`space-y-2 ${alignClass} ${className}`}
      style={textColor ? { color: textColor, ...textStyle } : textStyle}
    >
      {cleanItems.map((item, idx) => (
        <li
          key={idx}
          className={`flex items-start gap-2.5 text-sm leading-relaxed ${flexAlignClass} ${itemClassName}`}
        >
          <BetaBulletMarker shape={resolvedShape} color={accentColor} />
          <span className="min-w-0 whitespace-pre-line break-words [overflow-wrap:anywhere]">
            {item}
          </span>
        </li>
      ))}
    </ul>
  );
}
