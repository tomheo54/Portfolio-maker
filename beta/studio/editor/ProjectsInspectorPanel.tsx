'use client';

import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { ProjectItem, ProjectsSection } from '@beta/core/types';

export interface ProjectsInspectorPanelProps {
  section: ProjectsSection;
  selectedProjectId: string | null;
  onSelectProject: (id: string) => void;
  onUpdateProject: (projectId: string, partial: Partial<ProjectItem>) => void;
  onReorderProject: (projectId: string, delta: number) => void;
}

const BULLET_SHAPE_OPTIONS: ReadonlyArray<{
  value: NonNullable<ProjectItem['takeawayBulletShape']>;
  label: string;
}> = [
  { value: 'none', label: 'Không dấu đầu dòng (Văn xuôi)' },
  { value: 'circle', label: 'Chấm tròn (•)' },
  { value: 'square', label: 'Ô vuông (■)' },
  { value: 'hyphen', label: 'Gạch ngang (—)' },
  { value: 'star', label: 'Ngôi sao (★)' },
  { value: 'check', label: 'Dấu tick (✔)' },
  { value: 'diamond', label: 'Hình thoi (◆)' },
];

export function ProjectsInspectorPanel({
  section,
  selectedProjectId,
  onSelectProject,
  onUpdateProject,
  onReorderProject,
}: ProjectsInspectorPanelProps) {
  const activeProject =
    section.projects.find((p) => p.id === selectedProjectId) ??
    section.projects[0];

  if (!activeProject) {
    return (
      <p className="text-xs text-stone-500">
        Chưa có bài tập nào trong mục này.
      </p>
    );
  }

  const effectiveMediaPos =
    activeProject.mediaPosition ??
    (activeProject.layoutInverted ? 'left' : 'right');
  const effectiveMediaType = activeProject.mediaType ?? 'image';
  const links = activeProject.links ?? [];
  const activeProjectIndex = section.projects.findIndex(
    (project) => project.id === activeProject.id,
  );

  return (
    <div className="space-y-3.5 text-xs">
      <div className="space-y-1.5">
        <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-stone-500">
          Bài tập đang chọn
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {section.projects.map((proj, idx) => {
            const active = proj.id === activeProject.id;
            return (
              <button
                key={proj.id}
                type="button"
                data-testid={`beta-inspector-project-select-${proj.id}`}
                onClick={() => onSelectProject(proj.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                }`}
              >
                Bài {idx + 1}
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between rounded-lg border border-stone-200 bg-stone-50 px-2 py-1">
          <span className="text-[11px] text-stone-600">
            Vị trí {activeProjectIndex + 1} / {section.projects.length}
          </span>
          <div className="flex">
            <button
              type="button"
              data-testid={`beta-inspector-project-up-${activeProject.id}`}
              aria-label="Đưa bài tập lên trước"
              disabled={activeProjectIndex <= 0}
              onClick={() => onReorderProject(activeProject.id, -1)}
              className="rounded p-1 text-stone-600 hover:bg-white disabled:opacity-30"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid={`beta-inspector-project-down-${activeProject.id}`}
              aria-label="Đưa bài tập xuống sau"
              disabled={activeProjectIndex < 0 || activeProjectIndex >= section.projects.length - 1}
              onClick={() => onReorderProject(activeProject.id, 1)}
              className="rounded p-1 text-stone-600 hover:bg-white disabled:opacity-30"
            >
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <label className="block">
        <span className="font-semibold text-stone-700">Tên bài tập</span>
        <input
          type="text"
          data-testid="beta-inspector-project-title"
          value={activeProject.title}
          onChange={(e) =>
            onUpdateProject(activeProject.id, { title: e.target.value })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Đề bài / Mục tiêu</span>
        <textarea
          rows={2}
          value={activeProject.assignmentBrief ?? ''}
          onChange={(e) =>
            onUpdateProject(activeProject.id, {
              assignmentBrief: e.target.value,
            })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Giải pháp / Tóm tắt</span>
        <textarea
          rows={3}
          data-testid="beta-inspector-project-summary"
          value={activeProject.summary}
          onChange={(e) =>
            onUpdateProject(activeProject.id, { summary: e.target.value })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">Thẻ bài tập</span>
        <textarea
          rows={2}
          data-testid="beta-inspector-project-tags"
          value={activeProject.tags.join('\n')}
          placeholder="Mỗi thẻ trên một dòng"
          onChange={(event) =>
            onUpdateProject(activeProject.id, {
              tags: event.target.value
                .split('\n')
                .map((tag) => tag.trim())
                .filter(Boolean),
            })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="font-semibold text-stone-700">Loại media</span>
          <select
            data-testid="beta-inspector-project-media-type"
            value={effectiveMediaType}
            onChange={(e) =>
              onUpdateProject(activeProject.id, {
                mediaType: e.target.value as 'image' | 'video',
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          >
            <option value="image">Hình ảnh</option>
            <option value="video">Video</option>
          </select>
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Vị trí media</span>
          <select
            data-testid="beta-inspector-project-media-pos"
            value={effectiveMediaPos}
            onChange={(e) => {
              const nextPos = e.target.value as
                | 'left'
                | 'right'
                | 'top'
                | 'bottom';
              onUpdateProject(activeProject.id, {
                mediaPosition: nextPos,
                layoutInverted: nextPos === 'left',
              });
            }}
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          >
            <option value="right">Phải</option>
            <option value="left">Trái</option>
            <option value="top">Trên</option>
            <option value="bottom">Dưới</option>
          </select>
        </label>
      </div>

      {/* Keep videoUrl mounted even when mediaType === 'image' (R1 independence / T2-BVA-10) */}
      <label className="block">
        <span className="font-semibold text-stone-700">
          URL Video bài tập (YouTube/MP4 — tách biệt DOCX)
        </span>
        <input
          type="url"
          data-testid="beta-inspector-project-video-url"
          value={activeProject.videoUrl ?? ''}
          placeholder="https://www.youtube.com/watch?v=..."
          onChange={(e) =>
            onUpdateProject(activeProject.id, { videoUrl: e.target.value })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5">
        <label className="block">
          <span className="font-semibold text-stone-700">
            Liên kết File DOCX (tách biệt Video)
          </span>
          <input
            type="url"
            data-testid="beta-inspector-project-docx-url"
            value={activeProject.docxUrl ?? ''}
            placeholder="https://example.com/bai-tap.docx"
            onChange={(e) =>
              onUpdateProject(activeProject.id, { docxUrl: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="font-semibold text-stone-700">Nhãn nút DOCX</span>
          <input
            type="text"
            data-testid="beta-inspector-project-docx-label"
            value={activeProject.docxLinkLabel ?? ''}
            placeholder="Xem file DOCX"
            onChange={(e) =>
              onUpdateProject(activeProject.id, {
                docxLinkLabel: e.target.value,
              })
            }
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
          />
        </label>
      </div>

      <label className="block">
        <span className="font-semibold text-stone-700">
          Kiểu dấu đầu dòng (Điểm nhấn)
        </span>
        <select
          data-testid="beta-inspector-project-bullet-shape"
          value={activeProject.takeawayBulletShape ?? 'none'}
          onChange={(e) =>
            onUpdateProject(activeProject.id, {
              takeawayBulletShape: e.target
                .value as ProjectItem['takeawayBulletShape'],
            })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        >
          {BULLET_SHAPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="font-semibold text-stone-700">
          Kết quả / Điểm nhấn (mỗi dòng 1 ý)
        </span>
        <textarea
          rows={3}
          data-testid="beta-inspector-project-takeaways"
          value={activeProject.keyTakeaways.join('\n')}
          onChange={(e) =>
            onUpdateProject(activeProject.id, {
              keyTakeaways: e.target.value.split('\n'),
            })
          }
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
        />
      </label>

      {/* Extra Attachment Links (placed last so inspector.locator('input[type="url"]').last() points to newly added link) */}
      <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-stone-700">
            Liên kết đính kèm ({links.length})
          </span>
          <button
            type="button"
            data-testid="beta-inspector-project-add-link"
            onClick={() =>
              onUpdateProject(activeProject.id, {
                links: [
                  ...links,
                  { label: `Tài liệu ${links.length + 1}`, url: '' },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-full bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-stone-800"
          >
            <Plus className="h-3 w-3" />
            <span>Thêm liên kết</span>
          </button>
        </div>

        {links.map((linkItem, idx) => (
          <div
            key={`${activeProject.id}-link-${idx}`}
            className="space-y-1.5 rounded-lg border border-stone-200 bg-white p-2"
          >
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={linkItem.label}
                placeholder="Nhãn nút"
                onChange={(e) => {
                  const nextLinks = links.map((item, i) =>
                    i === idx ? { ...item, label: e.target.value } : item,
                  );
                  onUpdateProject(activeProject.id, { links: nextLinks });
                }}
                className="min-w-0 flex-1 rounded-lg border border-stone-200 px-2 py-1 text-xs focus:border-amber-700 focus:outline-none"
              />
              <button
                type="button"
                aria-label="Xóa liên kết"
                onClick={() => {
                  onUpdateProject(activeProject.id, {
                    links: links.filter((_, i) => i !== idx),
                  });
                }}
                className="rounded-lg p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <input
              type="url"
              aria-label={`URL đính kèm ${idx + 1}`}
              data-testid={`beta-inspector-project-link-url-${idx}`}
              value={linkItem.url}
              placeholder="https://example.com/tai-lieu"
              onChange={(e) => {
                const nextLinks = links.map((item, i) =>
                  i === idx ? { ...item, url: e.target.value } : item,
                );
                onUpdateProject(activeProject.id, { links: nextLinks });
              }}
              className="w-full rounded-lg border border-stone-200 px-2 py-1 text-xs focus:border-amber-700 focus:outline-none"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
