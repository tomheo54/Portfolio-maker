'use client';

import React, { useRef } from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  type DragEndEvent,
  useDraggable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowLeftRight, ArrowUp, GripVertical } from 'lucide-react';
import {
  AboutSectionSchema,
  type AboutSection,
} from '@beta/core/types';

type AboutCardId =
  | 'contact'
  | 'education'
  | 'learningGoals'
  | 'portfolioObjective';
type AboutCardPosition = NonNullable<AboutSection['cardPositions']>[string];

const ABOUT_CARD_IDS: AboutCardId[] = [
  'contact',
  'education',
  'learningGoals',
  'portfolioObjective',
];

const DEFAULT_ABOUT_CARD_POSITIONS: Record<
  AboutCardId,
  AboutCardPosition
> = {
  contact: { column: 0, row: 0, width: 7, height: 5 },
  education: { column: 7, row: 0, width: 5, height: 3 },
  learningGoals: { column: 7, row: 3, width: 5, height: 4 },
  portfolioObjective: { column: 0, row: 5, width: 7, height: 3 },
};

const ABOUT_LAYOUT_OPTIONS = [
  ['story-card', 'Thẻ câu chuyện'],
  ['two-column-bio', 'Tiểu sử hai cột'],
  ['bento-facts', 'Bento thông tin'],
  ['editorial-poster', 'Poster biên tập'],
  ['profile-dashboard', 'Bảng hồ sơ'],
  ['spotlight', 'Điểm nhấn'],
  ['tabs', 'Thẻ tab'],
  ['grid', 'Lưới thẻ'],
  ['timeline', 'Dòng thời gian'],
  ['cards', 'Bộ thẻ'],
  ['organic', 'Hình khối mềm'],
  ['medical-license', 'Hồ sơ chuyên môn'],
  ['clinical-dossier', 'Hồ sơ lâm sàng'],
  ['creator-profile', 'Hồ sơ sáng tạo'],
  ['academic-cv', 'Hồ sơ học thuật'],
  ['pedagogical-journal', 'Nhật ký sư phạm'],
] as const;

const ABOUT_FRAME_OPTIONS = [
  ['template', 'Theo mẫu'],
  ['soft', 'Mềm'],
  ['glass', 'Kính mờ'],
  ['outline', 'Viền nổi'],
  ['editorial', 'Biên tập'],
  ['elevated', 'Nổi khối'],
  ['dashed', 'Nét đứt'],
] as const;

const FONT_OPTIONS = [
  'Be Vietnam Pro',
  'Playfair Display',
  'Lora',
  'Merriweather',
  'Plus Jakarta Sans',
  'Space Grotesk',
];

const CONTROL_CLASS =
  'mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none';

function clampPosition(position: AboutCardPosition): AboutCardPosition {
  const width = Math.max(1, Math.min(12, position.width));
  const height = Math.max(1, Math.min(12, position.height));
  return {
    column: Math.max(0, Math.min(12 - width, position.column)),
    row: Math.max(0, Math.min(100 - height, position.row)),
    width,
    height,
  };
}

function resolveCardPositions(
  positions: Record<AboutCardId, AboutCardPosition>,
  order: AboutCardId[],
  priorityCard?: AboutCardId,
): Record<AboutCardId, AboutCardPosition> {
  const placementOrder = priorityCard
    ? [priorityCard, ...order.filter((id) => id !== priorityCard)]
    : order;
  const placed: Partial<Record<AboutCardId, AboutCardPosition>> = {};

  for (const id of placementOrder) {
    const position = clampPosition(positions[id]);
    while (
      Object.values(placed).some(
        (other) =>
          position.column < other.column + other.width &&
          position.column + position.width > other.column &&
          position.row < other.row + other.height &&
          position.row + position.height > other.row,
      ) &&
      position.row < 100 - position.height
    ) {
      position.row += 1;
    }
    placed[id] = position;
  }

  return placed as Record<AboutCardId, AboutCardPosition>;
}

function AboutLayoutCard({
  id,
  position,
}: {
  id: AboutCardId;
  position: AboutCardPosition;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id });

  return (
    <div
      ref={setNodeRef}
      data-testid={`beta-about-layout-card-${id}`}
      data-about-column={position.column}
      data-about-row={position.row}
      style={{
        gridColumn: `${position.column + 1} / span ${position.width}`,
        gridRow: `${position.row + 1} / span ${position.height}`,
        transform: CSS.Transform.toString(transform),
        opacity: isDragging ? 0.6 : 1,
        zIndex: isDragging ? 1 : undefined,
      }}
      className="flex min-w-0 items-start gap-1 overflow-hidden rounded-lg border border-stone-200 bg-white p-1 text-[9px] text-stone-600"
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        data-testid={`beta-about-layout-drag-${id}`}
        aria-label={`Kéo ô ${id} đến vị trí khác`}
        className="flex min-w-0 touch-none cursor-grab items-start gap-1 text-left active:cursor-grabbing"
      >
        <GripVertical className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
        <span className="truncate">{id}</span>
      </button>
    </div>
  );
}

export interface AboutInspectorPanelProps {
  section: AboutSection;
  onChange: (next: AboutSection) => void;
}

export function AboutInspectorPanel({
  section,
  onChange,
}: AboutInspectorPanelProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const currentPos =
    section.mediaPosition ?? (section.layoutInverted ? 'left' : 'right');
  const isFreeLayout = Boolean(section.cardPositions);
  const cardOrder = [...ABOUT_CARD_IDS].sort((first, second) => {
    const firstIndex = section.cardOrder?.indexOf(first) ?? -1;
    const secondIndex = section.cardOrder?.indexOf(second) ?? -1;
    if (firstIndex < 0 && secondIndex < 0) {
      return ABOUT_CARD_IDS.indexOf(first) - ABOUT_CARD_IDS.indexOf(second);
    }
    if (firstIndex < 0) return 1;
    if (secondIndex < 0) return -1;
    return firstIndex - secondIndex;
  });
  const cardPositions: Record<AboutCardId, AboutCardPosition> = {
    contact: {
      ...DEFAULT_ABOUT_CARD_POSITIONS.contact,
      ...section.cardPositions?.contact,
    },
    education: {
      ...DEFAULT_ABOUT_CARD_POSITIONS.education,
      ...section.cardPositions?.education,
    },
    learningGoals: {
      ...DEFAULT_ABOUT_CARD_POSITIONS.learningGoals,
      ...section.cardPositions?.learningGoals,
    },
    portfolioObjective: {
      ...DEFAULT_ABOUT_CARD_POSITIONS.portfolioObjective,
      ...section.cardPositions?.portfolioObjective,
    },
  };
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  function handleSwapMedia() {
    const nextPos: 'left' | 'right' = currentPos === 'left' ? 'right' : 'left';
    onChange({
      ...section,
      mediaPosition: nextPos,
      layoutInverted: nextPos === 'left',
    });
  }

  function updateCardPositions(
    nextPositions: Record<AboutCardId, AboutCardPosition>,
    priorityCard?: AboutCardId,
  ) {
    onChange({
      ...section,
      cardPositions: resolveCardPositions(
        nextPositions,
        cardOrder,
        priorityCard,
      ),
    });
  }

  function handleCardDragEnd(event: DragEndEvent) {
    const id = ABOUT_CARD_IDS.find((cardId) => cardId === event.active.id);
    const bounds = gridRef.current?.getBoundingClientRect();
    if (!id || !bounds) return;

    const columnWidth = bounds.width / 12;
    const nextPosition = clampPosition({
      ...cardPositions[id],
      column: Math.round(
        cardPositions[id].column + event.delta.x / columnWidth,
      ),
      row: Math.round(cardPositions[id].row + event.delta.y / 22),
    });
    updateCardPositions(
      { ...cardPositions, [id]: nextPosition },
      id,
    );
  }

  function handleCardResize(
    id: AboutCardId,
    dimension: 'width' | 'height',
    value: number,
  ) {
    if (!Number.isInteger(value)) return;
    const nextSize = Math.max(1, Math.min(12, value));
    updateCardPositions(
      {
        ...cardPositions,
        [id]: {
          ...cardPositions[id],
          [dimension]: nextSize,
        },
      },
      id,
    );
  }

  function moveCardInOrder(id: AboutCardId, delta: number) {
    const order = section.cardOrder?.length
      ? [...section.cardOrder]
      : [...ABOUT_CARD_IDS];
    const from = order.indexOf(id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= order.length) return;
    [order[from], order[to]] = [order[to]!, order[from]!];
    onChange({ ...section, cardOrder: order });
  }

  return (
    <div className="space-y-3 text-xs">
      <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-stone-500">
        Giới thiệu & Mục tiêu học tập
      </h3>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5">
        <button
          type="button"
          data-testid="beta-inspector-about-swap-media"
          onClick={handleSwapMedia}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          <span>Đổi bên ảnh ({currentPos === 'left' ? 'Trái' : 'Phải'})</span>
        </button>

        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            data-testid="beta-inspector-about-show-avatar"
            checked={section.showAvatar !== false}
            onChange={(e) =>
              onChange({ ...section, showAvatar: e.target.checked })
            }
            className="h-4 w-4 rounded border-stone-300 text-amber-800"
          />
          <span className="font-medium text-stone-700">Hiện ảnh chân dung</span>
        </label>
      </div>

      <label className="block">
        <span className="font-semibold text-stone-700">Tiêu đề mục</span>
        <input
          type="text"
          value={section.title}
          onChange={(e) => onChange({ ...section, title: e.target.value })}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Tiểu sử / Giới thiệu</span>
        <textarea
          rows={4}
          data-testid="beta-inspector-about-biography"
          value={section.biography}
          onChange={(e) => onChange({ ...section, biography: e.target.value })}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Mục tiêu học tập</span>
        <textarea
          rows={2}
          value={section.learningGoals ?? ''}
          onChange={(e) =>
            onChange({ ...section, learningGoals: e.target.value })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Mục tiêu Portfolio</span>
        <textarea
          rows={2}
          value={section.portfolioObjective ?? ''}
          onChange={(e) =>
            onChange({ ...section, portfolioObjective: e.target.value })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <section
        data-testid="beta-inspector-about-layout-panel"
        className="space-y-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3"
      >
        <h4 className="font-semibold text-stone-800">Bố cục các ô</h4>

        <label className="block">
          <span className="font-semibold text-stone-700">Mẫu bố cục</span>
          <select
            data-testid="beta-inspector-about-layout"
            value={section.variant ?? ''}
            onChange={(event) => {
              const variant =
                AboutSectionSchema.shape.variant.safeParse(event.target.value);
              if (variant.success) onChange({ ...section, variant: variant.data });
            }}
            className={CONTROL_CLASS}
          >
            <option value="">Theo mẫu đang chọn</option>
            {ABOUT_LAYOUT_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Khung nội dung</span>
          <select
            data-testid="beta-inspector-about-card-frame"
            value={section.cardFrame ?? 'template'}
            onChange={(event) => {
              const frame =
                AboutSectionSchema.shape.cardFrame.safeParse(event.target.value);
              if (frame.success) {
                onChange({
                  ...section,
                  cardFrame: frame.data === 'template' ? undefined : frame.data,
                });
              }
            }}
            className={CONTROL_CLASS}
          >
            {ABOUT_FRAME_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        {(
          [
            ['cardHeadingFont', 'Phông tiêu đề ô'],
            ['cardBodyFont', 'Phông nội dung ô'],
          ] as const
        ).map(([key, label]) => {
          const fontOptions = Array.from(
            new Set([section[key], ...FONT_OPTIONS].filter(Boolean)),
          );
          return (
            <label key={key} className="block">
              <span className="font-semibold text-stone-700">{label}</span>
              <select
                data-testid={`beta-inspector-about-${key === 'cardHeadingFont' ? 'card-heading-font' : 'card-body-font'}`}
                value={section[key] ?? ''}
                onChange={(event) =>
                  onChange({
                    ...section,
                    [key]: event.target.value || undefined,
                  })
                }
                className={CONTROL_CLASS}
              >
                <option value="">Theo phông mục</option>
                {fontOptions.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </select>
            </label>
          );
        })}

        <div className="space-y-1">
          <span className="font-semibold text-stone-700">Thứ tự thẻ</span>
          {cardOrder.map((id, index) => (
            <div
              key={id}
              className="flex items-center justify-between rounded-lg border border-stone-200 bg-white px-2 py-1"
            >
              <span className="truncate">{id}</span>
              <div className="flex">
                <button
                  type="button"
                  data-testid={`beta-about-order-up-${id}`}
                  aria-label={`Đưa ô ${id} lên trước`}
                  disabled={index === 0}
                  onClick={() => moveCardInOrder(id, -1)}
                  className="rounded p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-30"
                >
                  <ArrowUp className="h-3 w-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid={`beta-about-order-down-${id}`}
                  aria-label={`Đưa ô ${id} xuống sau`}
                  disabled={index === cardOrder.length - 1}
                  onClick={() => moveCardInOrder(id, 1)}
                  className="rounded p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-30"
                >
                  <ArrowDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          data-testid="beta-inspector-about-free-layout-toggle"
          aria-pressed={isFreeLayout}
          onClick={() =>
            onChange({
              ...section,
              cardPositions: isFreeLayout
                ? undefined
                : resolveCardPositions(cardPositions, cardOrder),
            })
          }
          className="w-full rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 font-semibold text-amber-900 hover:bg-amber-100"
        >
          {isFreeLayout ? 'Dùng bố cục tự động' : 'Bật kéo thả tự do'}
        </button>

        {isFreeLayout && (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleCardDragEnd}
          >
            <div
              ref={gridRef}
              data-testid="beta-inspector-about-layout-grid"
              className="grid min-h-[360px] grid-cols-12 auto-rows-[18px] gap-1 rounded-lg border border-dashed border-stone-300 bg-stone-100 p-1"
            >
              {ABOUT_CARD_IDS.map((id) => (
                <AboutLayoutCard
                  key={id}
                  id={id}
                  position={cardPositions[id]}
                />
              ))}
            </div>
          </DndContext>
        )}

        <div className="grid grid-cols-2 gap-2">
          {ABOUT_CARD_IDS.map((id) => (
            <fieldset key={id} className="min-w-0 rounded-lg border border-stone-200 bg-white p-2">
              <legend className="max-w-full truncate px-1 text-[10px] font-semibold text-stone-700">
                {id}
              </legend>
              {(['width', 'height'] as const).map((dimension) => (
                <label key={dimension} className="mt-1 flex items-center gap-1">
                  <span className="w-3 text-[10px] font-semibold uppercase">
                    {dimension === 'width' ? 'W' : 'H'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    step={1}
                    aria-label={`${id} ${dimension}`}
                    data-testid={`beta-about-card-${dimension}-${id}`}
                    value={cardPositions[id][dimension]}
                    onChange={(event) =>
                      handleCardResize(id, dimension, Number(event.target.value))
                    }
                    className="w-full rounded border border-stone-200 px-1 py-0.5 text-xs"
                  />
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      </section>
    </div>
  );
}
