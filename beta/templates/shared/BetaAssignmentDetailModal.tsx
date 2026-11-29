'use client';

import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ProjectItem, ThemeConfig } from '@beta/core/types';
import { BetaBulletList } from './BetaBulletList';
import { BetaMediaRenderer, BetaProjectFilesBar, analyzeProjectMedia } from './BetaMediaRenderer';
import { BetaPromptComparisonCard } from './BetaPromptComparisonCard';

export interface BetaAssignmentDetailModalProps {
  project: ProjectItem | null;
  projects: ProjectItem[];
  theme: ThemeConfig;
  onClose: () => void;
  onNavigate: (project: ProjectItem) => void;
}

export function BetaAssignmentDetailModal({
  project,
  projects,
  theme,
  onClose,
  onNavigate,
}: BetaAssignmentDetailModalProps) {
  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const currentIndex = projects.findIndex((p) => p.id === project.id);
  const total = projects.length;
  const prevProject = total > 1 && currentIndex >= 0 ? projects[(currentIndex - 1 + total) % total] : null;
  const nextProject = total > 1 && currentIndex >= 0 ? projects[(currentIndex + 1) % total] : null;
  const { hasMedia } = analyzeProjectMedia(project);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      data-testid="beta-assignment-detail-modal"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border p-5 shadow-2xl sm:p-8"
        style={{
          backgroundColor: theme.surfaceColor,
          color: theme.textColor,
          borderColor: `${theme.primaryColor}35`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4 border-b pb-4" style={{ borderColor: `${theme.textColor}1A` }}>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: theme.primaryColor }}>
              {project.chapterTitle && <span>{project.chapterTitle}</span>}
              {project.exerciseNumber && <span>• {project.exerciseNumber}</span>}
              {project.category && <span>• {project.category}</span>}
            </div>
            <h3 className="break-words text-xl font-bold sm:text-2xl" style={{ fontFamily: 'var(--font-heading)' }}>
              {project.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết bài tập"
            className="shrink-0 rounded-full border p-2 transition hover:opacity-80"
            style={{ borderColor: `${theme.textColor}25` }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5">
          {hasMedia && (
            <BetaMediaRenderer project={project} theme={theme} aspectClassName="aspect-video" />
          )}

          <BetaProjectFilesBar project={project} theme={theme} />

          {project.assignmentBrief && (
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.primaryColor }}>
                Đề bài & Mục tiêu
              </div>
              <p className="whitespace-pre-line break-words text-sm leading-relaxed opacity-90">
                {project.assignmentBrief}
              </p>
            </div>
          )}

          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.secondaryColor }}>
              Giải pháp & Thực hiện
            </div>
            <p className="whitespace-pre-line break-words text-sm leading-relaxed">
              {project.summary}
            </p>
          </div>

          {project.keyTakeaways.some((t) => t.trim()) && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.primaryColor }}>
                Kết quả & Điểm nhấn
              </div>
              <BetaBulletList
                items={project.keyTakeaways}
                shape={project.takeawayBulletShape ?? 'none'}
                accentColor={theme.primaryColor}
                textColor={theme.textColor}
              />
            </div>
          )}

          {project.showPromptComparison && project.promptComparison && (
            <BetaPromptComparisonCard comparison={project.promptComparison} theme={theme} />
          )}

          {project.fullRawExcerpt && (
            <div className="rounded-xl border p-4" style={{ borderColor: `${theme.textColor}1A` }}>
              <div className="mb-1 text-xs font-bold uppercase tracking-wider opacity-70">
                Trích đoạn nội dung gốc
              </div>
              <p className="whitespace-pre-line break-words text-xs leading-relaxed opacity-85">
                {project.fullRawExcerpt}
              </p>
            </div>
          )}
        </div>

        {(prevProject || nextProject) && (
          <div className="mt-6 flex items-center justify-between gap-3 border-t pt-4" style={{ borderColor: `${theme.textColor}1A` }}>
            {prevProject ? (
              <button
                type="button"
                onClick={() => onNavigate(prevProject)}
                className="inline-flex min-w-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:opacity-85"
                style={{ borderColor: `${theme.primaryColor}45` }}
              >
                <ChevronLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Bài trước: {prevProject.title}</span>
              </button>
            ) : (
              <span />
            )}

            {nextProject ? (
              <button
                type="button"
                onClick={() => onNavigate(nextProject)}
                className="inline-flex min-w-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:opacity-85"
                style={{ borderColor: `${theme.primaryColor}45` }}
              >
                <span className="truncate">Bài tiếp: {nextProject.title}</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <span />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
