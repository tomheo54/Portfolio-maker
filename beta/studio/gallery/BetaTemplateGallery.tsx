'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { RotateCcw, Search, Sparkles } from 'lucide-react';
import {
  BETA_TEMPLATE_CATALOG,
  filterBetaTemplates,
} from '@beta/core/catalog';
import { useBetaPortfolioStore } from '@beta/core/store';
import {
  BETA_LAYOUT_STYLES,
  BETA_TEMPLATE_CATEGORIES,
  type BetaLayoutStyle,
  type BetaTemplateCategory,
} from '@beta/core/types';
import { BetaMotionProvider, HorizontalScrollStrip } from '@beta/effects';
import { BetaTemplateMiniature } from '@beta/templates';
import {
  applyTemplateFromGallery,
  useBetaStudioHydration,
} from '../hooks/useBetaStudioHydration';
import { BetaNavHeader } from '../shared/BetaNavHeader';

const CATEGORY_LABELS: Record<BetaTemplateCategory, string> = {
  all: 'Tất cả',
  academic: 'Học thuật',
  medical: 'Y Dược',
  education: 'Sư phạm',
  creative: 'Sáng tạo',
  tech: 'Công nghệ',
};

const LAYOUT_LABELS: Record<BetaLayoutStyle, string> = {
  all: 'Tất cả bố cục',
  editorial: 'Editorial',
  bento: 'Bento',
  dossier: 'Dossier',
  swiss: 'Swiss',
  cv: 'CV',
};

export function BetaTemplateGallery() {
  useBetaStudioHydration();

  const betaArchetype = useBetaPortfolioStore((state) => state.betaArchetype);
  const document = useBetaPortfolioStore((state) => state.document);

  const [category, setCategory] = useState<BetaTemplateCategory>('all');
  const [layoutStyle, setLayoutStyle] = useState<BetaLayoutStyle>('all');
  const [query, setQuery] = useState('');

  const filteredTemplates = useMemo(
    () =>
      filterBetaTemplates({
        category,
        layoutStyle,
        query,
      }),
    [category, layoutStyle, query],
  );

  const newArchetypesCount = useMemo(
    () => BETA_TEMPLATE_CATALOG.filter((item) => !item.isOriginalTemp).length,
    [],
  );
  const originalTempCount = useMemo(
    () => BETA_TEMPLATE_CATALOG.filter((item) => item.isOriginalTemp).length,
    [],
  );

  function handleResetFilters() {
    setCategory('all');
    setLayoutStyle('all');
    setQuery('');
  }

  return (
    <BetaMotionProvider config={{ enableHswControls: true }}>
      <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-stone-50 text-stone-900">
        <BetaNavHeader
          activeRoute="gallery"
          subtitle="Thư viện mẫu Portfolio Bài tập Cá nhân"
        />

        <main
          data-testid="beta-gallery-main"
          className="mx-auto w-full max-w-7xl px-3 py-6 sm:px-6 sm:py-8"
        >
          {/* TopFolio-inspired hero header tailored for student assignment portfolios */}
          <section className="relative mb-6 overflow-hidden rounded-3xl border border-stone-800/15 bg-gradient-to-br from-stone-950 via-stone-900 to-amber-950 p-5 text-stone-50 shadow-sm sm:p-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-amber-200">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  {BETA_TEMPLATE_CATALOG.length} mẫu bài tập ({newArchetypesCount} TopFolio
                  v2 + {originalTempCount} nền mẫu gốc)
                </span>
                <h1 className="mt-3 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Chọn mẫu Portfolio cho Bài tập Cá nhân
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">
                  Lọc theo lĩnh vực học phần và bố cục trình bày. Đổi mẫu bất kỳ lúc nào mà
                  không làm mất nội dung bài tập, file DOCX, video hoặc lời kết đã soạn.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                <Link
                  href="/beta/create"
                  className="inline-flex items-center rounded-full bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 transition hover:bg-amber-400 sm:text-sm"
                >
                  Tạo hồ sơ 3 bước →
                </Link>
                <Link
                  href="/beta/studio"
                  className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20 sm:text-sm"
                >
                  Mở Studio v2
                </Link>
              </div>
            </div>
          </section>

          {/* Filter & Search Workspace */}
          <section
            data-testid="beta-gallery"
            aria-label="Bộ lọc và danh sách mẫu Portfolio v2"
            className="space-y-5"
          >
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div
                    data-testid="beta-gallery-category-filters"
                    className="min-w-0 flex-1"
                  >
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      Lĩnh vực bài tập
                    </p>
                    <HorizontalScrollStrip
                      showControls
                      ariaLabel="Bộ lọc lĩnh vực bài tập"
                    >
                      <div className="flex items-center gap-2 py-0.5">
                        {BETA_TEMPLATE_CATEGORIES.map((catId) => {
                          const active = category === catId;
                          return (
                            <button
                              key={catId}
                              type="button"
                              data-testid={`beta-filter-category-${catId}`}
                              aria-pressed={active}
                              onClick={() => setCategory(catId)}
                              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                active
                                  ? 'bg-stone-900 text-white shadow-xs'
                                  : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                              }`}
                            >
                              {CATEGORY_LABELS[catId]}
                            </button>
                          );
                        })}
                      </div>
                    </HorizontalScrollStrip>
                  </div>

                  <div className="relative w-full shrink-0 lg:w-72">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      data-testid="beta-gallery-search"
                      aria-label="Tìm kiếm mẫu portfolio"
                      placeholder="Tìm theo tên, phong cách, thẻ..."
                      className="w-full rounded-full border border-stone-200 bg-stone-50 py-2 pl-9 pr-4 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-700 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div
                  data-testid="beta-gallery-layout-filters"
                  className="min-w-0 border-t border-stone-100 pt-3"
                >
                  <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    Bố cục trình bày
                  </p>
                  <HorizontalScrollStrip
                    showControls
                    ariaLabel="Bộ lọc bố cục trình bày"
                  >
                    <div className="flex items-center gap-2 py-0.5">
                      {BETA_LAYOUT_STYLES.map((layoutId) => {
                        const active = layoutStyle === layoutId;
                        return (
                          <button
                            key={layoutId}
                            type="button"
                            data-testid={`beta-filter-layout-${layoutId}`}
                            aria-pressed={active}
                            onClick={() => setLayoutStyle(layoutId)}
                            className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition ${
                              active
                                ? 'bg-amber-800 text-white'
                                : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                            }`}
                          >
                            {LAYOUT_LABELS[layoutId]}
                          </button>
                        );
                      })}
                    </div>
                  </HorizontalScrollStrip>
                </div>
              </div>
            </div>

            {filteredTemplates.length === 0 ? (
              <div
                data-testid="beta-gallery-empty-state"
                className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center"
              >
                <p className="font-heading text-base font-bold text-stone-900">
                  Không tìm thấy mẫu phù hợp với bộ lọc hiện tại
                </p>
                <p className="mt-1 text-sm text-stone-500">
                  Hãy thử đặt lại bộ lọc để xem toàn bộ {BETA_TEMPLATE_CATALOG.length} mẫu
                  Portfolio bài tập.
                </p>
                <button
                  type="button"
                  data-testid="beta-gallery-reset-filters"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Xem tất cả mẫu
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTemplates.map((template) => {
                  const isSelected = template.id === betaArchetype;
                  return (
                    <article
                      key={template.id}
                      data-testid={`beta-template-card-${template.id}`}
                      data-template-id={template.id}
                      data-is-original-temp={String(template.isOriginalTemp)}
                      className={`group flex min-w-0 flex-col justify-between rounded-[22px] border bg-white p-4 transition duration-200 hover:-translate-y-1 hover:shadow-md ${
                        isSelected
                          ? 'border-amber-700 ring-2 ring-amber-700/20'
                          : 'border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="relative">
                          <BetaTemplateMiniature
                            meta={template}
                            sampleDoc={document}
                          />
                          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                            <span className="rounded-full bg-stone-950/85 px-3 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-sm">
                              Xem thử ↗
                            </span>
                          </div>
                        </div>

                        <div className="mt-3.5 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: template.accentHex }}
                                aria-hidden="true"
                              />
                              <h2 className="truncate font-heading text-base font-bold text-stone-900">
                                {template.name}
                              </h2>
                            </div>
                            <p className="mt-0.5 truncate text-xs font-medium text-stone-600">
                              {template.subtitle}
                            </p>
                          </div>
                        </div>

                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-stone-500">
                          {template.description}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {template.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-semibold text-stone-600"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                        <button
                          type="button"
                          data-testid={`beta-template-use-${template.id}`}
                          onClick={() => applyTemplateFromGallery(template.id)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            isSelected
                              ? 'bg-amber-800 text-white'
                              : 'bg-stone-900 text-white hover:bg-stone-800'
                          }`}
                        >
                          {isSelected ? 'Đang chọn' : 'Dùng mẫu này'}
                        </button>
                        <Link
                          href={`/beta/preview?template=${encodeURIComponent(template.id)}`}
                          data-testid={`beta-template-preview-${template.id}`}
                          className="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-amber-700 hover:text-amber-800"
                        >
                          Xem thử ↗
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    </BetaMotionProvider>
  );
}
