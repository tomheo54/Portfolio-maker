'use client';

import React from 'react';
import type {
  PortfolioSection,
  TableOfContentsConfig,
} from '@beta/core/types';

const SECTION_LABELS: Record<PortfolioSection['type'], string> = {
  hero: 'Mở đầu',
  about: 'Giới thiệu',
  skills: 'Kỹ năng',
  education: 'Học vấn',
  experience: 'Kinh nghiệm',
  projects: 'Bài tập',
  contact: 'Liên hệ',
};

const LINK_STYLES = {
  pill: 'rounded-full bg-stone-900 text-white hover:bg-stone-800',
  outline: 'rounded-full border border-stone-300 bg-white text-stone-800 hover:border-amber-700',
  minimal: 'rounded-md text-stone-700 hover:bg-stone-100 hover:text-amber-900',
};

export function BetaTableOfContents({
  sections,
  config,
}: {
  sections: PortfolioSection[];
  config: TableOfContentsConfig;
}) {
  const seen = new Set<PortfolioSection['type']>();
  const items = sections.flatMap((section) => {
    if (seen.has(section.type)) return [];
    seen.add(section.type);
    const label =
      'title' in section && section.title.trim()
        ? section.title.trim()
        : SECTION_LABELS[section.type];
    return [{ id: `beta-sec-${section.type}`, label }];
  });

  if (items.length === 0) return null;

  const links = items.map(({ id, label }) => (
    <li key={id} className="min-w-0">
      <a
        href={`#${id}`}
        className={`block max-w-full break-words px-3 py-1.5 text-xs font-semibold leading-5 transition ${LINK_STYLES[config.style]}`}
      >
        {label}
      </a>
    </li>
  ));
  const list = (
    <ul
      className={
        config.placement === 'top'
          ? 'flex min-w-0 flex-wrap gap-2'
          : 'grid min-w-0 gap-1'
      }
    >
      {links}
    </ul>
  );
  const nav = (
    <nav
      data-testid="beta-table-of-contents"
      data-placement={config.placement}
      data-side={config.side}
      data-style={config.style}
      aria-label="Mục lục portfolio"
      className={
        config.placement === 'top'
          ? 'mx-auto w-full max-w-6xl px-4 py-3'
          : `mt-2 max-h-[60vh] w-56 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl p-2 ${
              config.style === 'minimal'
                ? 'bg-white/90'
                : 'border border-stone-200 bg-white/95 shadow-sm'
            }`
      }
    >
      {list}
    </nav>
  );

  if (config.placement === 'top') {
    return <div className="relative z-30 border-b border-stone-200">{nav}</div>;
  }

  return (
    <details
      className={`sticky top-3 z-40 w-fit max-w-full ${
        config.side === 'left' ? 'mr-auto' : 'ml-auto'
      }`}
    >
      <summary className="cursor-pointer list-none rounded-full border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-800 shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-700">
        Mục lục
      </summary>
      {nav}
    </details>
  );
}
