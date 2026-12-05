'use client';

import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { SkillsSection } from '@beta/core/types';

type SkillCategory = SkillsSection['categories'][number];
type Skill = SkillCategory['skills'][number];

export interface SkillsInspectorPanelProps {
  section: SkillsSection;
  onChange: (next: SkillsSection) => void;
}

export function SkillsInspectorPanel({
  section,
  onChange,
}: SkillsInspectorPanelProps) {
  function updateCategory(index: number, patch: Partial<SkillCategory>) {
    const categories = [...section.categories];
    const category = categories[index];
    if (!category) return;
    categories[index] = { ...category, ...patch };
    onChange({ ...section, categories });
  }

  function updateSkill(
    categoryIndex: number,
    skillIndex: number,
    patch: Partial<Skill>,
  ) {
    const categories = [...section.categories];
    const category = categories[categoryIndex];
    const skill = category?.skills[skillIndex];
    if (!category || !skill) return;
    const skills = [...category.skills];
    skills[skillIndex] = { ...skill, ...patch };
    categories[categoryIndex] = { ...category, skills };
    onChange({ ...section, categories });
  }

  function moveCategory(index: number, delta: number) {
    const categories = [...section.categories];
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= categories.length) return;
    [categories[index], categories[nextIndex]] = [
      categories[nextIndex]!,
      categories[index]!,
    ];
    onChange({ ...section, categories });
  }

  function moveSkill(
    categoryIndex: number,
    skillIndex: number,
    delta: number,
  ) {
    const categories = [...section.categories];
    const category = categories[categoryIndex];
    if (!category) return;
    const skills = [...category.skills];
    const nextIndex = skillIndex + delta;
    if (nextIndex < 0 || nextIndex >= skills.length) return;
    [skills[skillIndex], skills[nextIndex]] = [
      skills[nextIndex]!,
      skills[skillIndex]!,
    ];
    categories[categoryIndex] = { ...category, skills };
    onChange({ ...section, categories });
  }

  return (
    <div className="space-y-3 text-xs">
      <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-stone-500">
        Kỹ năng & Năng lực (R1 Card Controls)
      </h3>

      <label className="block">
        <span className="font-semibold text-stone-700">Tiêu đề mục</span>
        <input
          type="text"
          value={section.title}
          onChange={(e) => onChange({ ...section, title: e.target.value })}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="block">
          <span className="font-semibold text-stone-700">Rộng thẻ (Width)</span>
          <input
            type="text"
            data-testid="beta-inspector-skills-width"
            value={section.cardWidth ?? ''}
            placeholder="Ví dụ: 280px"
            onChange={(e) =>
              onChange({
                ...section,
                cardWidth: e.target.value || undefined,
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Cao thẻ (Height)</span>
          <input
            type="text"
            data-testid="beta-inspector-skills-height"
            value={section.cardHeight ?? ''}
            placeholder="Ví dụ: 180px"
            onChange={(e) =>
              onChange({
                ...section,
                cardHeight: e.target.value || undefined,
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Số cột (Columns)</span>
          <select
            data-testid="beta-inspector-skills-columns"
            value={String(section.cardColumns ?? 2)}
            onChange={(e) =>
              onChange({
                ...section,
                cardColumns: Number(e.target.value) as 1 | 2 | 3 | 4,
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          >
            <option value="1">1 cột</option>
            <option value="2">2 cột</option>
            <option value="3">3 cột</option>
            <option value="4">4 cột</option>
          </select>
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Căn thẻ (Align)</span>
          <select
            data-testid="beta-inspector-skills-align"
            value={section.cardAlign ?? 'left'}
            onChange={(e) =>
              onChange({
                ...section,
                cardAlign: e.target.value as 'left' | 'center' | 'right',
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          >
            <option value="left">Trái</option>
            <option value="center">Giữa</option>
            <option value="right">Phải</option>
          </select>
        </label>
      </div>

      <section
        data-testid="beta-inspector-skills-editor"
        className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-semibold text-stone-800">Nhóm và kỹ năng</h4>
          <button
            type="button"
            data-testid="beta-inspector-skill-category-add"
            onClick={() =>
              onChange({
                ...section,
                categories: [
                  ...section.categories,
                  { name: 'Nhóm kỹ năng mới', skills: [] },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-1 font-semibold text-stone-700 hover:bg-stone-100"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Nhóm
          </button>
        </div>

        {section.categories.map((category, categoryIndex) => (
          <fieldset
            key={categoryIndex}
            data-testid={`beta-inspector-skill-category-${categoryIndex}`}
            className="min-w-0 space-y-2 rounded-lg border border-stone-200 bg-white p-2"
          >
            <div className="flex items-center gap-1">
              <input
                type="text"
                aria-label={`Tên nhóm ${categoryIndex + 1}`}
                data-testid={`beta-inspector-skill-category-name-${categoryIndex}`}
                value={category.name}
                onChange={(event) =>
                  updateCategory(categoryIndex, { name: event.target.value })
                }
                className="min-w-0 flex-1 rounded border border-stone-200 px-2 py-1 text-xs"
              />
              <button
                type="button"
                data-testid={`beta-inspector-skill-category-up-${categoryIndex}`}
                aria-label="Đưa nhóm lên"
                disabled={categoryIndex === 0}
                onClick={() => moveCategory(categoryIndex, -1)}
                className="rounded p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-30"
              >
                <ArrowUp className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid={`beta-inspector-skill-category-down-${categoryIndex}`}
                aria-label="Đưa nhóm xuống"
                disabled={categoryIndex === section.categories.length - 1}
                onClick={() => moveCategory(categoryIndex, 1)}
                className="rounded p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-30"
              >
                <ArrowDown className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid={`beta-inspector-skill-category-delete-${categoryIndex}`}
                aria-label={`Xóa nhóm ${category.name}`}
                onClick={() =>
                  onChange({
                    ...section,
                    categories: section.categories.filter(
                      (_, index) => index !== categoryIndex,
                    ),
                  })
                }
                className="rounded p-1 text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-1.5">
              {category.skills.map((skill, skillIndex) => (
                <div
                  key={skillIndex}
                  data-testid={`beta-inspector-skill-${categoryIndex}-${skillIndex}`}
                  className="grid grid-cols-[minmax(0,1fr)_4.5rem_auto] items-center gap-1"
                >
                  <input
                    type="text"
                    aria-label={`Tên kỹ năng ${skillIndex + 1}`}
                    data-testid={`beta-inspector-skill-name-${categoryIndex}-${skillIndex}`}
                    value={skill.name}
                    onChange={(event) =>
                      updateSkill(categoryIndex, skillIndex, {
                        name: event.target.value,
                      })
                    }
                    className="min-w-0 rounded border border-stone-200 px-2 py-1 text-xs"
                  />
                  <label className="flex items-center gap-1">
                    <span className="sr-only">Mức độ phần trăm</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      data-testid={`beta-inspector-skill-level-${categoryIndex}-${skillIndex}`}
                      value={skill.level ?? ''}
                      onChange={(event) => {
                        const rawValue = event.target.value;
                        const level =
                          rawValue === ''
                            ? undefined
                            : Math.max(0, Math.min(100, Number(rawValue)));
                        updateSkill(categoryIndex, skillIndex, { level });
                      }}
                      className="w-full rounded border border-stone-200 px-1 py-1 text-xs"
                    />
                    <span className="text-[10px] text-stone-500">%</span>
                  </label>
                  <div className="flex">
                    <button
                      type="button"
                      data-testid={`beta-inspector-skill-up-${categoryIndex}-${skillIndex}`}
                      aria-label="Đưa kỹ năng lên"
                      disabled={skillIndex === 0}
                      onClick={() =>
                        moveSkill(categoryIndex, skillIndex, -1)
                      }
                      className="rounded p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      data-testid={`beta-inspector-skill-down-${categoryIndex}-${skillIndex}`}
                      aria-label="Đưa kỹ năng xuống"
                      disabled={skillIndex === category.skills.length - 1}
                      onClick={() =>
                        moveSkill(categoryIndex, skillIndex, 1)
                      }
                      className="rounded p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      data-testid={`beta-inspector-skill-delete-${categoryIndex}-${skillIndex}`}
                      aria-label={`Xóa kỹ năng ${skill.name}`}
                      onClick={() =>
                        updateCategory(categoryIndex, {
                          skills: category.skills.filter(
                            (_, index) => index !== skillIndex,
                          ),
                        })
                      }
                      className="rounded p-1 text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              data-testid={`beta-inspector-skill-add-${categoryIndex}`}
              onClick={() =>
                updateCategory(categoryIndex, {
                  skills: [
                    ...category.skills,
                    { name: 'Kỹ năng mới', level: 0 },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-50"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              Kỹ năng
            </button>
          </fieldset>
        ))}
      </section>
    </div>
  );
}
