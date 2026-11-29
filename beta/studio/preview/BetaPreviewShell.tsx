'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Monitor,
  RotateCw,
  Smartphone,
  Tablet,
} from 'lucide-react';
import {
  getAdjacentBetaTemplateId,
  getBetaTemplateById,
} from '@beta/core/catalog';
import { setSelectedBetaTemplateId } from '@beta/core/storage';
import {
  useBetaPortfolioStore,
  type BetaResolutionPreset,
  type BetaViewportMode,
} from '@beta/core/store';
import { BetaArchetypeIdSchema, type BetaArchetypeId } from '@beta/core/types';
import { BetaMotionProvider, HorizontalScrollStrip } from '@beta/effects';
import { BetaTemplateRenderer } from '@beta/templates';
import { hydrateBetaStudioFromStorage } from '../hooks/useBetaStudioHydration';
import { BetaNavHeader } from '../shared/BetaNavHeader';

const DEVICE_OPTIONS: ReadonlyArray<{
  mode: BetaViewportMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { mode: 'desktop', label: 'Máy tính', icon: Monitor },
  { mode: 'tablet', label: 'Tablet', icon: Tablet },
  { mode: 'mobile', label: 'Điện thoại', icon: Smartphone },
];

const RESOLUTION_PRESETS: ReadonlyArray<{
  id: BetaResolutionPreset;
  label: string;
  width: number;
  height: number;
}> = [
  { id: '1440x900', label: '1440×900', width: 1440, height: 900 },
  { id: '1920x1080', label: '1920×1080', width: 1920, height: 1080 },
  { id: '1280x800', label: '1280×800', width: 1280, height: 800 },
];

const SECTION_CHIP_LABELS: Record<string, string> = {
  hero: 'Mở đầu',
  about: 'Giới thiệu',
  skills: 'Kỹ năng',
  education: 'Học vấn',
  experience: 'Kinh nghiệm',
  projects: 'Bài tập',
  conclusion: 'Lời kết',
  contact: 'Liên hệ',
};

export function BetaPreviewShell() {
  const router = useRouter();
  const shellRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  const betaArchetype = useBetaPortfolioStore((state) => state.betaArchetype);
  const document = useBetaPortfolioStore((state) => state.document);
  const viewportMode = useBetaPortfolioStore((state) => state.viewportMode);
  const resolutionPreset = useBetaPortfolioStore(
    (state) => state.resolutionPreset,
  );
  const replayKey = useBetaPortfolioStore((state) => state.replayKey);

  const setViewportMode = useBetaPortfolioStore(
    (state) => state.setViewportMode,
  );
  const setResolutionPreset = useBetaPortfolioStore(
    (state) => state.setResolutionPreset,
  );
  const triggerReplay = useBetaPortfolioStore((state) => state.triggerReplay);
  const switchTemplatePreserveContent = useBetaPortfolioStore(
    (state) => state.switchTemplatePreserveContent,
  );

  const [isFullscreen, setIsFullscreen] = useState(false);

  // Hydrate IDB first, then apply `?template=` without a `[betaArchetype]` dependency loop.
  useEffect(() => {
    let cancelled = false;
    async function init() {
      await hydrateBetaStudioFromStorage();
      if (cancelled || typeof window === 'undefined') return;
      const param = new URLSearchParams(window.location.search).get('template');
      if (!param) return;
      const parsed = BetaArchetypeIdSchema.safeParse(param);
      if (parsed.success) {
        const current = useBetaPortfolioStore.getState().betaArchetype;
        if (parsed.data !== current) {
          useBetaPortfolioStore
            .getState()
            .switchTemplatePreserveContent(parsed.data);
        }
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFullscreen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const activeMeta = getBetaTemplateById(betaArchetype);

  const sectionChips = useMemo(() => {
    const orderedIds = ['hero', 'about', 'skills', 'education', 'experience', 'projects', 'conclusion', 'contact'];
    const present = new Set<string>(
      document.base.sections.map((sec) => sec.type),
    );
    if (present.has('contact')) {
      present.add('conclusion');
    }
    return orderedIds
      .filter((id) => present.has(id))
      .map((id) => ({
        id,
        label: SECTION_CHIP_LABELS[id] ?? id,
      }));
  }, [document.base.sections]);

  const activeResolution =
    RESOLUTION_PRESETS.find((r) => r.id === resolutionPreset) ??
    RESOLUTION_PRESETS[0];

  const frameStyle = useMemo<React.CSSProperties>(() => {
    if (viewportMode === 'mobile') {
      return {
        width: '390px',
        maxWidth: '100%',
        minHeight: '760px',
      };
    }
    if (viewportMode === 'tablet') {
      return {
        width: '768px',
        maxWidth: '100%',
        minHeight: '840px',
      };
    }
    return {
      width: `${activeResolution.width}px`,
      maxWidth: '100%',
      minHeight: `${activeResolution.height}px`,
    };
  }, [viewportMode, activeResolution]);

  function handleCycleTemplate(direction: -1 | 1) {
    const nextId: BetaArchetypeId = getAdjacentBetaTemplateId(
      betaArchetype,
      direction,
    );
    switchTemplatePreserveContent(nextId);
    if (typeof window !== 'undefined') {
      window.history.replaceState(
        null,
        '',
        `/beta/preview?template=${encodeURIComponent(nextId)}`,
      );
    }
  }

  function handleToggleFullscreen() {
    setIsFullscreen((prev) => !prev);
  }

  function handleJumpToSection(sectionId: string) {
    const container = frameRef.current;
    if (!container) return;
    const target =
      container.querySelector(`[data-section-type="${sectionId}"]`) ??
      container.querySelector(`#${sectionId}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleUseInStudio() {
    setSelectedBetaTemplateId(betaArchetype);
    router.push('/beta/studio');
  }

  return (
    <BetaMotionProvider config={{ enableHswControls: true }}>
      <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-stone-100 text-stone-900">
        {!isFullscreen && (
          <BetaNavHeader
            activeRoute="preview"
            subtitle={`Xem thử tương tác • ${activeMeta?.name ?? betaArchetype}`}
          />
        )}

        <main
          data-testid="beta-preview-main"
          className="w-full max-w-full overflow-x-hidden py-4 sm:py-6"
        >
          <div
            ref={shellRef}
            data-testid="beta-preview-shell"
            data-fullscreen={isFullscreen ? 'true' : 'false'}
            className={
              isFullscreen
                ? 'fixed inset-0 z-50 flex flex-col overflow-y-auto overflow-x-hidden bg-stone-100'
                : 'mx-auto flex w-full max-w-full flex-col gap-4'
            }
          >
            {/* Primary & Secondary Interactive Preview Toolbar */}
            <div className="mx-auto w-full max-w-7xl px-2 sm:px-6">
              <div className="rounded-2xl border border-stone-200 bg-white/95 p-3 shadow-xs backdrop-blur sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <Link
                      href="/beta"
                      className="inline-flex shrink-0 items-center rounded-full border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                    >
                      ← Thư viện
                    </Link>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-heading text-sm font-bold text-stone-900 sm:text-base">
                          {activeMeta?.name ?? betaArchetype}
                        </span>
                        <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 sm:inline-block">
                          XEM TRƯỚC
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Device switcher */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {DEVICE_OPTIONS.map(({ mode, label, icon: Icon }) => {
                      const active = viewportMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          data-testid={`beta-preview-device-${mode}`}
                          aria-pressed={active}
                          onClick={() => setViewportMode(mode)}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'bg-stone-900 text-white'
                              : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Actions: Replay, Fullscreen, Prev/Next, Use CTA */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="beta-preview-replay"
                      onClick={triggerReplay}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/40 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                    >
                      <RotateCw className="h-3.5 w-3.5 shrink-0" />
                      <span>Chạy lại hiệu ứng</span>
                    </button>

                    <button
                      type="button"
                      data-testid="beta-preview-fullscreen"
                      aria-pressed={isFullscreen}
                      onClick={handleToggleFullscreen}
                      className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
                    >
                      {isFullscreen ? (
                        <>
                          <Minimize2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Thoát toàn màn hình</span>
                        </>
                      ) : (
                        <>
                          <Maximize2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Toàn màn hình</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      data-testid="beta-preview-prev-template"
                      onClick={() => handleCycleTemplate(-1)}
                      className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
                      aria-label="Mẫu trước"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Mẫu trước</span>
                    </button>

                    <button
                      type="button"
                      data-testid="beta-preview-next-template"
                      onClick={() => handleCycleTemplate(1)}
                      className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
                      aria-label="Mẫu sau"
                    >
                      <span className="hidden sm:inline">Mẫu sau</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      data-testid="beta-preview-use-in-studio"
                      onClick={handleUseInStudio}
                      className="inline-flex items-center rounded-full bg-amber-800 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-900"
                    >
                      Dùng mẫu này
                    </button>
                  </div>
                </div>

                {/* Secondary Bar: Desktop Resolution Presets + Section Jump Chips (.hsw) */}
                <div className="mt-3 flex flex-col gap-2.5 border-t border-stone-100 pt-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-semibold text-stone-500">
                      Khung hình:
                    </span>
                    {RESOLUTION_PRESETS.map((preset) => {
                      const active =
                        viewportMode === 'desktop' &&
                        resolutionPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`beta-preview-res-${preset.id}`}
                          aria-pressed={active}
                          onClick={() => {
                            setViewportMode('desktop');
                            setResolutionPreset(preset.id);
                          }}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'bg-stone-900 text-white'
                              : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    data-testid="beta-preview-section-chips"
                    className="min-w-0 flex-1"
                  >
                    <HorizontalScrollStrip
                      showControls
                      ariaLabel="Chuyển nhanh đến phần trong hồ sơ"
                    >
                      <div className="flex items-center gap-1.5 py-0.5">
                        {sectionChips.map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            data-testid={`beta-section-chip-${chip.id}`}
                            onClick={() => handleJumpToSection(chip.id)}
                            className="shrink-0 whitespace-nowrap rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-700 transition hover:border-amber-700 hover:bg-amber-50 hover:text-amber-900"
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    </HorizontalScrollStrip>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Rendered Preview Stage */}
            <div className="w-full max-w-full overflow-x-hidden px-2 pb-10 sm:px-4">
              <div
                ref={frameRef}
                data-testid="beta-preview-frame"
                data-viewport-mode={viewportMode}
                data-resolution-preset={resolutionPreset}
                data-beta-archetype={betaArchetype}
                data-replay-key={String(replayKey)}
                data-transition-preset={document.motion.transitionPreset}
                style={frameStyle}
                className="mx-auto overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-md"
              >
                <BetaTemplateRenderer
                  doc={document}
                  previewMode
                  replayKey={replayKey}
                />
              </div>
            </div>
          </div>
        </main>
      </div>
    </BetaMotionProvider>
  );
}
