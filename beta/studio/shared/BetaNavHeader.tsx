'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Compass, Eye, Layers, Sparkles } from 'lucide-react';

export type BetaRouteKey = 'gallery' | 'create' | 'preview' | 'studio';

export interface BetaNavHeaderProps {
  activeRoute: BetaRouteKey;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

const NAV_ITEMS: ReadonlyArray<{
  key: BetaRouteKey;
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'gallery', href: '/beta', label: 'Thư viện mẫu', icon: Compass },
  { key: 'create', href: '/beta/create', label: 'Tạo bài tập', icon: Sparkles },
  { key: 'preview', href: '/beta/preview', label: 'Xem thử', icon: Eye },
  { key: 'studio', href: '/beta/studio', label: 'Studio v2', icon: Layers },
];

export function BetaNavHeader({
  activeRoute,
  subtitle = 'Assignment Portfolio v2',
  rightSlot,
}: BetaNavHeaderProps) {
  return (
    <header className="sticky top-0 z-40 w-full max-w-full border-b border-stone-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <a
            href="/"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
            title="Quay về bản chính"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Bản chính</span>
          </a>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-gradient-to-tr from-amber-700 via-rose-500 to-cyan-500"
              />
              <span className="truncate font-heading text-sm font-bold text-stone-900 sm:text-base">
                Portfolio v2
              </span>
              <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 sm:inline-block">
                BETA
              </span>
            </div>
            <p className="truncate text-[11px] text-stone-500">{subtitle}</p>
          </div>
        </div>

        <nav
          aria-label="Điều hướng Portfolio v2"
          className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.key === activeRoute;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'border border-stone-200/90 bg-white/90 text-stone-700 hover:border-stone-300 hover:bg-stone-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          {rightSlot}
        </nav>
      </div>
    </header>
  );
}
