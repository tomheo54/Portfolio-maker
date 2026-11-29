'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, FileText, Film, Play } from 'lucide-react';
import type { ProjectItem, ThemeConfig } from '@beta/core/types';
import { parseVideoEmbedUrl } from '@/utils/video';
import { safeDocxHref, safeImgSrc, safeVideoUrl } from './sanitize';

export interface ProjectMediaSummary {
  hasMedia: boolean;
  isVideoMode: boolean;
  safeVideoSrc: string | null;
  isDirectVideoFile: boolean;
  validImages: Array<{
    id: string;
    url: string;
    caption?: string;
    sourceType: ProjectItem['media'][number]['sourceType'];
  }>;
}

const DIRECT_VIDEO_RE = /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i;

export function analyzeProjectMedia(project: ProjectItem): ProjectMediaSummary {
  const isImageOverride =
    project.mediaType === 'image' || project.productType === 'image';
  const rawSafeVideo = isImageOverride ? null : safeVideoUrl(project.videoUrl);
  const parsedEmbed = rawSafeVideo ? parseVideoEmbedUrl(rawSafeVideo) : null;
  const safeVideoSrc = parsedEmbed ? safeVideoUrl(parsedEmbed) : null;

  const isVideoMode =
    !isImageOverride &&
    Boolean(safeVideoSrc) &&
    (project.mediaType === 'video' ||
      project.productType === 'video' ||
      Boolean(rawSafeVideo));

  const validImages = (project.media ?? []).flatMap((item) => {
    const cleanUrl = safeImgSrc(item.url);
    if (!cleanUrl) return [];
    return [
      {
        id: item.id,
        url: cleanUrl,
        caption: item.caption,
        sourceType: item.sourceType,
      },
    ];
  });

  const hasMedia =
    (isVideoMode && Boolean(safeVideoSrc)) ||
    (!isVideoMode && validImages.length > 0);

  return {
    hasMedia,
    isVideoMode,
    safeVideoSrc,
    isDirectVideoFile: Boolean(safeVideoSrc && DIRECT_VIDEO_RE.test(safeVideoSrc)),
    validImages,
  };
}

export interface BetaProjectFilesBarProps {
  project: ProjectItem;
  theme: ThemeConfig;
  className?: string;
}

export function BetaProjectFilesBar({
  project,
  theme,
  className = '',
}: BetaProjectFilesBarProps) {
  const docxHref = safeDocxHref(project.docxUrl);
  const safeExtraLinks = useMemo(
    () =>
      (project.links ?? []).flatMap((link) => {
        const clean = safeDocxHref(link.url);
        if (!clean) return [];
        return [{ label: link.label || 'Liên kết đính kèm', url: clean }];
      }),
    [project.links],
  );
  const hasFileName = Boolean(project.sourceDocxFileName?.trim());

  if (!docxHref && !hasFileName && safeExtraLinks.length === 0) {
    return null;
  }

  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${className}`}
      data-testid="project-files-bar"
    >
      {hasFileName && (
        <span
          className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:max-w-xs"
          style={{
            borderColor: `${theme.primaryColor}35`,
            color: theme.textColor,
            backgroundColor: `${theme.primaryColor}0D`,
          }}
          title={project.sourceDocxFileName}
        >
          <FileText
            className="h-3 w-3 shrink-0"
            style={{ color: theme.primaryColor }}
            aria-hidden="true"
          />
          <span className="truncate">{project.sourceDocxFileName}</span>
        </span>
      )}

      {docxHref && (
        <a
          href={docxHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={project.docxLinkLabel || 'Mở file DOCX đính kèm'}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition hover:opacity-85"
          style={{
            borderColor: `${theme.primaryColor}55`,
            color: theme.primaryColor,
            backgroundColor: theme.surfaceColor,
          }}
        >
          <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{project.docxLinkLabel || 'Mở file DOCX'}</span>
          <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" aria-hidden="true" />
        </a>
      )}

      {safeExtraLinks.map((link, idx) => (
        <a
          key={`${link.url}-${idx}`}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition hover:opacity-85"
          style={{
            borderColor: `${theme.secondaryColor}45`,
            color: theme.textColor,
            backgroundColor: theme.surfaceColor,
          }}
        >
          <ExternalLink className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
          <span className="truncate">{link.label}</span>
        </a>
      ))}
    </div>
  );
}

export interface BetaMediaRendererProps {
  project: ProjectItem;
  theme: ThemeConfig;
  miniatureMode?: boolean;
  frameClassName?: string;
  aspectClassName?: string;
}

export function BetaMediaRenderer({
  project,
  theme,
  miniatureMode = false,
  frameClassName = '',
  aspectClassName = 'aspect-[16/10]',
}: BetaMediaRendererProps) {
  const analysis = useMemo(() => analyzeProjectMedia(project), [project]);
  const [activeIndex, setActiveIndex] = useState(0);

  if (!analysis.hasMedia) {
    return null;
  }

  if (analysis.isVideoMode && analysis.safeVideoSrc) {
    if (miniatureMode) {
      return (
        <div
          className={`project-media-stack relative flex ${aspectClassName} w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border p-4 text-center ${frameClassName}`}
          style={{
            borderColor: `${theme.primaryColor}35`,
            backgroundColor: `${theme.primaryColor}10`,
            color: theme.textColor,
          }}
        >
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: theme.primaryColor }}
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
            <Film className="h-3.5 w-3.5" aria-hidden="true" />
            Video minh chứng
          </span>
        </div>
      );
    }

    if (analysis.isDirectVideoFile) {
      return (
        <div
          className={`project-media-stack relative w-full overflow-hidden rounded-xl border bg-black/90 ${aspectClassName} ${frameClassName}`}
          style={{ borderColor: `${theme.primaryColor}30` }}
        >
          <video
            src={analysis.safeVideoSrc}
            controls
            preload="metadata"
            className="h-full w-full object-contain"
          />
        </div>
      );
    }

    return (
      <div
        className={`project-media-stack relative w-full overflow-hidden rounded-xl border bg-stone-950 ${aspectClassName} ${frameClassName}`}
        style={{ borderColor: `${theme.primaryColor}30` }}
      >
        <iframe
          src={analysis.safeVideoSrc}
          title={project.title || 'Video minh chứng bài tập'}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }

  const safeIdx = Math.min(activeIndex, Math.max(0, analysis.validImages.length - 1));
  const currentImg = analysis.validImages[safeIdx];
  if (!currentImg) return null;

  return (
    <div className={`project-media-stack w-full space-y-2 ${frameClassName}`}>
      <div
        className={`relative w-full overflow-hidden rounded-xl border ${aspectClassName}`}
        style={{
          borderColor: `${theme.primaryColor}25`,
          backgroundColor: theme.surfaceColor,
        }}
      >
        <img
          src={currentImg.url}
          alt={currentImg.caption || project.title || 'Minh họa bài tập'}
          className="h-full w-full object-cover"
          loading={miniatureMode ? 'eager' : 'lazy'}
        />

        {!miniatureMode && analysis.validImages.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Ảnh trước"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((prev) =>
                  (prev - 1 + analysis.validImages.length) % analysis.validImages.length,
                );
              }}
              className="no-print absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-1.5 text-white backdrop-blur-sm transition hover:bg-black/75"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Ảnh tiếp theo"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((prev) => (prev + 1) % analysis.validImages.length);
              }}
              className="no-print absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-1.5 text-white backdrop-blur-sm transition hover:bg-black/75"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <span
              data-media-badge="true"
              className="absolute bottom-2 right-2 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-white"
            >
              {safeIdx + 1}/{analysis.validImages.length}
            </span>
          </>
        )}
      </div>

      {currentImg.caption && (
        <div
          className="truncate text-[11px] italic opacity-75"
          style={{ color: theme.textColor }}
        >
          {currentImg.caption}
        </div>
      )}
    </div>
  );
}
