"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import {
  X,
  ArrowLeft,
  Target,
  Lightbulb,
  CheckCircle2,
  FileText,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Tag,
  Maximize2,
  Minimize2,
  AlertTriangle,
  Split,
  FolderTree,
  Scale,
  Users,
  ExternalLink,
  Compass,
  FileCheck,
  Image as ImageIcon,
} from "lucide-react";
import type { ProjectItem, ThemeConfig } from "@/schema/portfolio.schema";
import { getThemeTokens } from "@/templates/archetypes/archetypeStyles";
import { parseVideoEmbedUrl, isVideoUrl } from "@/utils/video";
import { InlineEditableText } from "@/components/studio/InlineEditableText";
import { MotionPreferenceProvider } from "@/components/motion/MotionPreferenceProvider";

function getEffectiveVideoUrl(project: ProjectItem): string | undefined {
  if (project.mediaType === "image" || project.productType === "image") return undefined;
  if (project.videoUrl && project.videoUrl.trim()) return project.videoUrl.trim();
  return undefined;
}

function isVideoMode(project: ProjectItem): boolean {
  if (project.mediaType === "image" || project.productType === "image") return false;
  if (project.mediaType === "video" || project.productType === "video") return true;
  if (project.videoUrl && project.videoUrl.trim()) return true;
  return false;
}

export interface AssignmentDetailModalProps {
  project: ProjectItem | null;
  theme: ThemeConfig;
  initialImageIndex?: number;
  onClose: () => void;
  allProjects?: ProjectItem[];
  currentIndex?: number;
  onNavigateProject?: (project: ProjectItem, index: number) => void;
  navigationLoop?: boolean;
  presentation?: "modal" | "page";
  editable?: boolean;
  onUpdateProject?: (partial: Partial<ProjectItem>) => void;
  swapNarrativeAndTakeaways?: boolean;
}

export function AssignmentDetailModal({
  project,
  theme,
  initialImageIndex = 0,
  onClose,
  allProjects = [],
  currentIndex,
  onNavigateProject,
  navigationLoop = true,
  presentation = "modal",
  editable = false,
  onUpdateProject,
  swapNarrativeAndTakeaways = false,
}: AssignmentDetailModalProps) {
  const [activeImageIdx, setActiveImageIdx] = useState(initialImageIndex);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const tokens = getThemeTokens(theme);
  const isPage = presentation === "page";
  const mediaList = project?.media ?? [];

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (!isPage && project) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isPage, project]);

  // Reset scroll to top when project changes
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [project?.id]);
  const safeIdx =
    activeImageIdx >= 0 && activeImageIdx < mediaList.length
      ? activeImageIdx
      : 0;
  const activeMedia = mediaList[safeIdx] ?? mediaList[0];

  // Resolve projects list and current index
  const effectiveProjects =
    allProjects.length > 0 ? allProjects : project ? [project] : [];
  const totalProjects = effectiveProjects.length;

  const resolvedCurrentIndex =
    typeof currentIndex === "number" && currentIndex >= 0
      ? currentIndex
      : project
        ? effectiveProjects.findIndex((p) => p.id === project.id)
        : 0;

  const safeCurrentIndex =
    resolvedCurrentIndex >= 0 && resolvedCurrentIndex < totalProjects
      ? resolvedCurrentIndex
      : 0;

  const currentNum = safeCurrentIndex + 1;

  // Boundary checks
  const hasPrev = navigationLoop ? totalProjects > 1 : safeCurrentIndex > 0;
  const hasNext = navigationLoop
    ? totalProjects > 1
    : safeCurrentIndex < totalProjects - 1;

  const prevIdx = (safeCurrentIndex - 1 + totalProjects) % totalProjects;
  const nextIdx = (safeCurrentIndex + 1) % totalProjects;

  const prevProject = effectiveProjects[prevIdx];
  const nextProject = effectiveProjects[nextIdx];

  const handleNavigatePrev = useCallback(() => {
    if (!hasPrev || !prevProject || !onNavigateProject) return;
    setActiveImageIdx(0);
    setLightboxZoomed(false);
    onNavigateProject(prevProject, prevIdx);
  }, [hasPrev, prevProject, prevIdx, onNavigateProject]);

  const handleNavigateNext = useCallback(() => {
    if (!hasNext || !nextProject || !onNavigateProject) return;
    setActiveImageIdx(0);
    setLightboxZoomed(false);
    onNavigateProject(nextProject, nextIdx);
  }, [hasNext, nextProject, nextIdx, onNavigateProject]);

  useEffect(() => {
    setActiveImageIdx(initialImageIndex);
    setLightboxZoomed(false);
  }, [initialImageIndex, project?.id]);

  useEffect(() => {
    if (!project) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxZoomed) {
          setLightboxZoomed(false);
        } else if (isFullscreen) {
          setIsFullscreen(false);
        } else if (!isPage) {
          onClose();
        }
      } else if (lightboxZoomed) {
        // When zoomed in, arrows change active media
        if (e.key === "ArrowLeft" && mediaList.length > 1) {
          setActiveImageIdx(
            (prev) => (prev - 1 + mediaList.length) % mediaList.length,
          );
        } else if (e.key === "ArrowRight" && mediaList.length > 1) {
          setActiveImageIdx((prev) => (prev + 1) % mediaList.length);
        }
      } else {
        // When modal is open (not zoomed in lightbox), arrows navigate projects!
        if (e.key === "ArrowLeft" && hasPrev && onNavigateProject) {
          handleNavigatePrev();
        } else if (e.key === "ArrowRight" && hasNext && onNavigateProject) {
          handleNavigateNext();
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [
    project,
    lightboxZoomed,
    isFullscreen,
    isPage,
    mediaList.length,
    hasPrev,
    hasNext,
    onNavigateProject,
    handleNavigatePrev,
    handleNavigateNext,
    onClose,
  ]);

  if (!project) return null;
  if (!isPage && !mounted) return null;

  const isVideo = isVideoMode(project);
  const effectiveVideoUrl = getEffectiveVideoUrl(project);
  const hasVideo = isVideo && Boolean(effectiveVideoUrl);
  const hasImages = (mediaList?.length ?? 0) > 0 && Boolean(activeMedia);
  const hasVisualMedia = hasVideo || hasImages;

  // Deduplication & distinct check for Brief vs Summary
  const rawBrief = (project.assignmentBrief ?? "").trim();
  const rawSummary = (project.summary ?? "").trim();

  const normalizeForComparison = (str: string) =>
    str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\s,.;:!?_()\-–—"'/\\\[\]{}]+/g, "");

  const normBrief = normalizeForComparison(rawBrief);
  const normSummary = normalizeForComparison(rawSummary);

  const hasBrief = Boolean(rawBrief);
  const hasSummary = Boolean(rawSummary);

  const isDuplicateBriefAndSummary =
    hasBrief &&
    hasSummary &&
    (rawBrief === rawSummary ||
      normBrief === normSummary ||
      (normBrief.length >= 25 && normSummary.startsWith(normBrief.slice(0, 35))) ||
      (normSummary.length >= 25 && normBrief.startsWith(normSummary.slice(0, 35))));

  const hasDistinctBrief = hasBrief && hasSummary && !isDuplicateBriefAndSummary;
  const primaryNarrative = rawSummary || rawBrief;

  // Filter takeaways so they don't repeat the title, summary, or brief
  const filteredTakeaways = (project.keyTakeaways || []).filter((item) => {
    const t = item.trim();
    if (!t) return false;
    const normItem = normalizeForComparison(t);
    if (normItem === normalizeForComparison(project.title)) return false;
    if (normItem === normSummary || normItem === normBrief) return false;
    return true;
  });

  const areAllTakeawaysFragmentsOfSummary =
    filteredTakeaways.length > 0 &&
    filteredTakeaways.every((item) => {
      const norm = normalizeForComparison(item);
      return norm.length >= 18 && (normSummary.includes(norm) || normBrief.includes(norm));
    });

  const displayTakeaways = areAllTakeawaysFragmentsOfSummary
    ? [
        `Hoàn thành sản phẩm thực hành "${project.title}" đáp ứng đầy đủ yêu cầu bài tập.`,
        `Thực hành thành thạo quy trình thao tác và ứng dụng giải quyết tình huống thực tế.`,
        `Đảm bảo độ chuẩn xác học thuật, tính thẩm mỹ và hiệu quả sử dụng sản phẩm.`,
      ]
    : filteredTakeaways;

  const renderBulletIcon = (shape?: string) => {
    if (!shape || shape === "none") return null;
    if (shape === "hyphen") {
      return (
        <span className="font-bold select-none" style={{ color: theme.primaryColor }}>
          —
        </span>
      );
    }
    if (shape === "square") {
      return (
        <span
          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-none select-none"
          style={{ backgroundColor: theme.primaryColor }}
        />
      );
    }
    if (shape === "star") {
      return (
        <span className="text-xs select-none" style={{ color: theme.primaryColor }}>
          ★
        </span>
      );
    }
    if (shape === "check") {
      return (
        <span className="text-xs font-bold select-none" style={{ color: theme.primaryColor }}>
          ✔
        </span>
      );
    }
    if (shape === "diamond") {
      return (
        <span className="text-xs select-none" style={{ color: theme.primaryColor }}>
          ◆
        </span>
      );
    }
    return (
      <span
        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full select-none"
        style={{ backgroundColor: theme.primaryColor }}
      />
    );
  };

  const renderNarrativeCards = (isFullWidthGrid: boolean) => {
    if (hasDistinctBrief) {
      return (
        <div className={isFullWidthGrid ? "grid grid-cols-1 gap-4 lg:grid-cols-2" : "space-y-4"}>
          {/* Card 1: Mục tiêu & Yêu cầu bài tập */}
          <div
            className="rounded-2xl sm:rounded-3xl border p-5 shadow-sm transition hover:shadow-md"
            style={{
              backgroundColor: `${theme.primaryColor}0C`,
              borderColor: `${theme.primaryColor}2E`,
            }}
          >
            <div
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
              style={{ color: theme.primaryColor }}
            >
              <Target className="h-4 w-4 shrink-0" />
              <span>Mục tiêu &amp; Yêu cầu bài tập</span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed opacity-95">
              <InlineEditableText
                value={project.assignmentBrief || ""}
                multiline
                editable={editable}
                ariaLabel="Yêu cầu đề bài"
                onSave={(val) => onUpdateProject?.({ assignmentBrief: val })}
              />
            </p>
          </div>

          {/* Card 2: Quá trình thực hiện & Giải pháp */}
          <div
            className="rounded-2xl sm:rounded-3xl border p-5 shadow-sm transition hover:shadow-md"
            style={{
              backgroundColor: theme.surfaceColor,
              borderColor: tokens.borderSubtle,
            }}
          >
            <h3
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
              style={{
                color: tokens.isDarkSurface
                  ? theme.primaryColor
                  : theme.secondaryColor,
              }}
            >
              <Lightbulb className="h-4 w-4 shrink-0" />
              <span>Quá trình thực hiện &amp; Giải pháp</span>
            </h3>
            {shouldSwapNarrativeAndTakeaways ? (
              <div className="mt-3">{renderTakeawaysContent()}</div>
            ) : (
              <p className="mt-2.5 text-sm leading-relaxed opacity-90">
                <InlineEditableText
                  value={project.summary}
                  multiline
                  editable={editable}
                  ariaLabel="Quá trình thực hiện"
                  onSave={(val) => onUpdateProject?.({ summary: val })}
                />
              </p>
            )}
          </div>
        </div>
      );
    }

    if (!primaryNarrative) return null;

    return (
      <div
        className="rounded-2xl sm:rounded-3xl border p-5 sm:p-6 shadow-sm transition hover:shadow-md"
        style={{
          backgroundColor: theme.surfaceColor,
          borderColor: tokens.borderSubtle,
          borderTopWidth: "3px",
          borderTopColor: theme.primaryColor,
        }}
      >
        <div
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
          style={{ color: theme.primaryColor }}
        >
          <Compass className="h-4 w-4 shrink-0" />
          <span>Nội dung &amp; Quá trình thực hiện</span>
        </div>
        {shouldSwapNarrativeAndTakeaways ? (
          <div className="mt-3">{renderTakeawaysContent()}</div>
        ) : (
          <p className="mt-3 text-sm leading-relaxed opacity-95">
            <InlineEditableText
              value={primaryNarrative}
              multiline
              editable={editable}
              ariaLabel="Nội dung & Quá trình thực hiện"
              onSave={(val) => {
                onUpdateProject?.({
                  summary: val,
                  ...(project.assignmentBrief ? { assignmentBrief: val } : {}),
                });
              }}
            />
          </p>
        )}
      </div>
    );
  };

  const renderTakeawaysContent = () => (
    <div className="space-y-2.5">
      {displayTakeaways.map((item, idx) => (
        <div
          key={idx}
          className="flex items-start gap-3 rounded-xl border p-3 transition hover:shadow-xs"
          style={{
            borderColor: tokens.borderSubtle,
            backgroundColor: `${theme.primaryColor}06`,
          }}
        >
          {(project.takeawayBulletShape ?? "none") !== "none" ? (
            <div className="mt-0.5 shrink-0">
              {renderBulletIcon(project.takeawayBulletShape)}
            </div>
          ) : (
            <div
              className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
              style={{
                backgroundColor: `${tokens.positiveAccent}20`,
                color: tokens.positiveAccent,
              }}
            >
              {idx + 1}
            </div>
          )}
          <span className="flex-1 text-sm leading-relaxed opacity-90 font-normal">
            <InlineEditableText
              value={item}
              editable={editable}
              ariaLabel={`Kỹ năng cốt lõi ${idx + 1}`}
              onSave={(val) => {
                const next = [...(project.keyTakeaways.length > 0 ? project.keyTakeaways : displayTakeaways)];
                next[idx] = val;
                onUpdateProject?.({ keyTakeaways: next });
              }}
            />
          </span>
        </div>
      ))}
    </div>
  );

  const renderTakeawaysCard = () => {
    if (displayTakeaways.length === 0) return null;
    return (
      <div
        className="rounded-2xl sm:rounded-3xl border p-5 shadow-sm transition hover:shadow-md"
        style={{
          backgroundColor: theme.surfaceColor,
          borderColor: tokens.borderSubtle,
        }}
      >
        <div
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
          style={{ color: tokens.positiveAccent }}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Kỹ năng cốt lõi &amp; Kết quả kỳ vọng</span>
        </div>
        {shouldSwapNarrativeAndTakeaways ? (
          <p className="mt-2.5 text-sm leading-relaxed opacity-90">
            <InlineEditableText
              value={primaryNarrative}
              multiline
              editable={editable}
              ariaLabel="Quá trình thực hiện"
              onSave={(val) => {
                onUpdateProject?.(
                  hasDistinctBrief
                    ? { summary: val }
                    : {
                        summary: val,
                        ...(project.assignmentBrief ? { assignmentBrief: val } : {}),
                      },
                );
              }}
            />
          </p>
        ) : (
          <div className="mt-3">{renderTakeawaysContent()}</div>
        )}
      </div>
    );
  };

  const renderObstaclesCard = () => {
    if (!project.obstaclesAndSolutions) return null;
    return (
      <div
        className="rounded-2xl sm:rounded-3xl border p-5 shadow-sm"
        style={{
          borderColor: "rgba(245, 158, 11, 0.30)",
          backgroundColor: tokens.isDarkSurface
            ? "rgba(245, 158, 11, 0.08)"
            : "rgba(254, 243, 199, 0.35)",
        }}
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>Khó khăn &amp; Giải pháp</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed opacity-90">
          <InlineEditableText
            value={project.obstaclesAndSolutions}
            multiline
            editable={editable}
            ariaLabel="Khó khăn & Giải pháp"
            onSave={(val) => onUpdateProject?.({ obstaclesAndSolutions: val })}
          />
        </p>
      </div>
    );
  };

  const renderPromptComparison = () => {
    if (!project.promptComparison || !(project.showPromptComparison ?? true)) return null;
    return (
      <div
        className="rounded-2xl border p-4 text-xs"
        style={{
          borderColor: tokens.borderSubtle,
          backgroundColor: theme.backgroundColor,
        }}
      >
        <div className="flex items-center gap-2 font-bold uppercase tracking-wider mb-2">
          <Split className="h-4 w-4" style={{ color: theme.primaryColor }} />
          <span style={{ color: theme.primaryColor }}>
            So sánh Prompt ban đầu vs Prompt cải tiến
          </span>
        </div>
        <div className="space-y-2">
          <div className="rounded-lg p-2.5 bg-red-500/10 border border-red-500/20">
            <span className="font-semibold text-red-600 dark:text-red-400">
              1. Prompt ban đầu (Initial Prompt):
            </span>
            <p className="mt-0.5 opacity-85 font-mono text-[11px]">
              {project.promptComparison.initialPrompt}
            </p>
          </div>
          <div className="rounded-lg p-2.5 bg-emerald-500/10 border border-emerald-500/20">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              2. Prompt cải tiến (Improved Prompt):
            </span>
            <p className="mt-0.5 opacity-85 font-mono text-[11px]">
              {project.promptComparison.improvedPrompt}
            </p>
          </div>
          {project.promptComparison.aiOutput && (
            <div className="rounded-lg p-2.5 bg-blue-500/10 border border-blue-500/20">
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                3. Kết quả AI đạt được:
              </span>
              <p className="mt-0.5 opacity-85 text-[11px]">
                {project.promptComparison.aiOutput}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderMetrics = () => {
    if (project.metrics.length === 0) return null;
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {project.metrics.map((metric, idx) => (
          <div
            key={idx}
            className="rounded-2xl border p-3.5 shadow-xs transition hover:shadow-sm"
            style={{
              backgroundColor: theme.surfaceColor,
              borderColor: tokens.borderSubtle,
            }}
          >
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-65">
              <InlineEditableText
                value={metric.label}
                editable={editable}
                ariaLabel={`Nhãn chỉ số ${idx + 1}`}
                onSave={(val) => {
                  const next = [...project.metrics];
                  next[idx] = { ...next[idx], label: val };
                  onUpdateProject?.({ metrics: next });
                }}
              />
            </p>
            <p
              className="mt-1 text-lg sm:text-xl font-black tracking-tight"
              style={{ color: theme.primaryColor }}
            >
              <InlineEditableText
                value={metric.value}
                editable={editable}
                ariaLabel={`Giá trị chỉ số ${idx + 1}`}
                onSave={(val) => {
                  const next = [...project.metrics];
                  next[idx] = { ...next[idx], value: val };
                  onUpdateProject?.({ metrics: next });
                }}
              />
            </p>
          </div>
        ))}
      </div>
    );
  };

  const renderLinks = () => {
    if (project.links.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-2 pt-1">
        {project.links.map((link, idx) => (
          <a
            key={idx}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:opacity-80"
            style={{
              borderColor: theme.primaryColor,
              color: theme.primaryColor,
              backgroundColor: `${theme.primaryColor}10`,
            }}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>{link.label}</span>
          </a>
        ))}
      </div>
    );
  };

  const renderRawExcerpt = () => {
    if (!project.fullRawExcerpt || !project.showRawExcerpt) return null;
    return (
      <details
        className="rounded-2xl border p-4 transition"
        style={{
          backgroundColor: theme.backgroundColor,
          borderColor: tokens.borderSubtle,
        }}
      >
        <summary className="cursor-pointer text-xs font-bold uppercase tracking-wider opacity-70">
          <span className="inline-flex items-center gap-1.5">
            <FileCheck className="h-3.5 w-3.5" /> Nội dung trích xuất chi tiết từ bài làm
          </span>
        </summary>
        <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed opacity-85">
          {project.fullRawExcerpt}
        </pre>
      </details>
    );
  };

  const renderTags = () => {
    if (project.tags.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <Tag className="h-3.5 w-3.5 opacity-55" />
        {project.tags.map((tag, idx) => (
          <span
            key={idx}
            className="rounded-full border px-2.5 py-0.5 text-xs font-medium opacity-80"
            style={{ borderColor: tokens.borderSubtle }}
          >
            #{tag}
          </span>
        ))}
      </div>
    );
  };

  const chapterText =
    project.chapterTitle || `Chương ${currentNum}: ${project.category}`;
  const exerciseText =
    project.exerciseNumber ||
    `Bài tập ${currentNum}${currentNum <= 6 ? ` (mục ${currentNum}.4)` : ""}`;
  const chapterLayout = project.chapterLayout ?? "badge";
  const exerciseLayout = project.exerciseLayout ?? "badge";
  const detailLayout = project.detailLayout ?? "standard";
  const compactLayout = detailLayout === "compact";
  const shouldSwapNarrativeAndTakeaways = swapNarrativeAndTakeaways;

  const edgeNavButtons = totalProjects > 1 && onNavigateProject && !isFullscreen ? (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleNavigatePrev();
        }}
        disabled={!hasPrev}
        className={`fixed left-3 top-1/2 z-50 -translate-y-1/2 rounded-full border p-3 shadow-2xl backdrop-blur-md transition hover:scale-110 disabled:pointer-events-none disabled:opacity-20 hidden md:flex items-center justify-center ${
          isPage
            ? "border-stone-300 dark:border-white/20 bg-white/90 dark:bg-black/70 text-stone-800 dark:text-white hover:bg-white"
            : "border-white/20 bg-black/60 text-white hover:bg-black/85"
        }`}
        aria-label="Bài trước"
        title={`‹ Bài trước: ${prevProject?.title || ""}`}
      >
        <ChevronLeft className="h-6 w-6" />
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleNavigateNext();
        }}
        disabled={!hasNext}
        className={`fixed right-3 top-1/2 z-50 -translate-y-1/2 rounded-full border p-3 shadow-2xl backdrop-blur-md transition hover:scale-110 disabled:pointer-events-none disabled:opacity-20 hidden md:flex items-center justify-center ${
          isPage
            ? "border-stone-300 dark:border-white/20 bg-white/90 dark:bg-black/70 text-stone-800 dark:text-white hover:bg-white"
            : "border-white/20 bg-black/60 text-white hover:bg-black/85"
        }`}
        aria-label="Bài tiếp theo"
        title={`Bài tiếp theo: ${nextProject?.title || ""} ›`}
      >
        <ChevronRight className="h-6 w-6" />
      </button>
    </>
  ) : null;

  const cardContent = (
    <div
      className={
        isPage
          ? "relative mx-auto flex w-full max-w-5xl flex-col overflow-hidden rounded-3xl shadow-2xl ring-1 ring-black/10 transition-all duration-300"
          : `relative flex flex-col overflow-hidden shadow-2xl transition-all duration-300 ${
              isFullscreen
                ? "h-screen w-screen max-h-none max-w-none rounded-none"
                : "max-h-[92vh] w-full max-w-5xl rounded-3xl ring-1 ring-black/10"
            }`
      }
      style={{
        backgroundColor: theme.surfaceColor,
        color: theme.textColor,
      }}
      onClick={(e) => e.stopPropagation()}
    >
        {/* Top Header Bar */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-b ${
            isFullscreen ? "px-8 py-5" : "px-6 py-4"
          }`}
          style={{
            backgroundColor: theme.backgroundColor,
            borderColor: tokens.borderSubtle,
          }}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {project.showChapter !== false && (
                <span
                  data-testid="project-chapter-label"
                  className={chapterLayout === "banner"
                    ? "w-full rounded-xl px-3 py-2 text-sm font-bold text-white shadow-sm"
                    : chapterLayout === "minimal"
                      ? "font-bold uppercase tracking-wider"
                      : "rounded-full px-3 py-0.5 text-white shadow-sm"}
                  style={{
                    backgroundColor: chapterLayout === "badge" ? theme.primaryColor : chapterLayout === "banner" ? `${theme.primaryColor}E6` : "transparent",
                    color: chapterLayout === "minimal" ? theme.primaryColor : undefined,
                    border: chapterLayout === "minimal" ? `1px solid ${theme.primaryColor}55` : undefined,
                  }}
                >
                  <InlineEditableText
                    value={chapterText}
                    editable={editable}
                    ariaLabel="Tên chương"
                    onSave={(val) => onUpdateProject?.({ chapterTitle: val })}
                  />
                </span>
              )}
              {project.showExercise !== false && (
                <span
                  data-testid="project-exercise-label"
                  className={exerciseLayout === "inline"
                    ? "font-bold uppercase tracking-wider"
                    : "rounded-full border px-2.5 py-0.5 font-bold"}
                  style={{
                    borderColor: exerciseLayout === "badge" ? `${theme.primaryColor}55` : undefined,
                    color: theme.primaryColor,
                    backgroundColor: exerciseLayout === "badge" ? `${theme.primaryColor}10` : "transparent",
                  }}
                >
                  <InlineEditableText
                    value={exerciseText}
                    editable={editable}
                    ariaLabel="Số bài tập"
                    onSave={(val) => onUpdateProject?.({ exerciseNumber: val })}
                  />
                </span>
              )}
              {totalProjects > 1 && (
                <span
                  className="rounded-full border px-2.5 py-0.5 opacity-80"
                  style={{
                    borderColor: tokens.borderSubtle,
                    backgroundColor: theme.surfaceColor,
                  }}
                >
                  {String(currentNum).padStart(2, "0")} /{" "}
                  {String(totalProjects).padStart(2, "0")}
                </span>
              )}
              {project.docxUrl &&
                (/^https?:\/\//i.test(project.docxUrl) ||
                  project.docxUrl.startsWith("/")) && (
                  <a
                    href={project.docxUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={project.docxLinkLabel || "Mở file DOCX bài tập"}
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold transition hover:opacity-80"
                    style={{
                      borderColor: tokens.borderSubtle,
                      color: theme.primaryColor,
                      backgroundColor: theme.surfaceColor,
                    }}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <FileText className="h-3 w-3" />
                    {project.docxLinkLabel || "Mở file DOCX"}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              {project.links?.map((link, lIdx) => {
                if (!link.url) return null;
                return (
                  <a
                    key={`modal-link-${lIdx}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={link.label || "Mở file đính kèm"}
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold transition hover:opacity-80"
                    style={{
                      borderColor: tokens.borderSubtle,
                      color: theme.primaryColor,
                      backgroundColor: theme.surfaceColor,
                    }}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <FileText className="h-3 w-3" />
                    {link.label || "Mở file"}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                );
              })}
            </div>

            <h3
              className={`mt-1.5 font-editorial font-bold leading-snug ${
                isFullscreen ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"
              }`}
              style={{ fontFamily: theme.headingFont }}
            >
              <InlineEditableText
                value={project.title}
                editable={editable}
                ariaLabel="Tên bài tập"
                onSave={(val) => onUpdateProject?.({ title: val })}
              />
            </h3>
          </div>

          {/* Action buttons (Prev / Next, Fullscreen, Close) */}
          <div className="flex items-center gap-2 shrink-0">
            {totalProjects > 1 && onNavigateProject && (
              <div
                className="flex items-center gap-1 mr-2 border-r pr-2"
                style={{ borderColor: tokens.borderSubtle }}
              >
                <button
                  type="button"
                  onClick={handleNavigatePrev}
                  disabled={!hasPrev}
                  className="rounded-full p-2 transition hover:opacity-75 disabled:opacity-30"
                  style={{ backgroundColor: `${theme.textColor}10` }}
                  aria-label="Bài trước"
                  title={`‹ Bài trước: ${prevProject?.title || ""}`}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNavigateNext}
                  disabled={!hasNext}
                  className="rounded-full p-2 transition hover:opacity-75 disabled:opacity-30"
                  style={{ backgroundColor: `${theme.textColor}10` }}
                  aria-label="Bài tiếp theo"
                  title={`Bài tiếp theo: ${nextProject?.title || ""} ›`}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {!isPage && (
              <button
                type="button"
                onClick={() => setIsFullscreen((prev) => !prev)}
                className="rounded-full p-2 transition hover:opacity-75"
                style={{ backgroundColor: `${theme.textColor}10` }}
                aria-label={
                  isFullscreen ? "Thu nhỏ cửa sổ" : "Mở rộng toàn màn hình"
                }
                title={
                  isFullscreen
                    ? "Thu nhỏ cửa sổ"
                    : "Mở rộng toàn màn hình (100vw/100vh)"
                }
              >
                {isFullscreen ? (
                  <Minimize2 className="h-5 w-5" />
                ) : (
                  <Maximize2 className="h-5 w-5" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className={`rounded-full transition hover:opacity-75 ${
                isPage ? "inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold" : "p-2"
              }`}
              style={{
                backgroundColor: `${theme.primaryColor}${isPage ? "18" : "10"}`,
                color: theme.primaryColor,
              }}
              aria-label={isPage ? "Về portfolio" : "Đóng cửa sổ chi tiết"}
            >
              {isPage ? (
                <>
                  <ArrowLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">Về portfolio</span>
                </>
              ) : (
                <X className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          ref={scrollContainerRef}
          data-detail-layout={detailLayout}
          className={`grid grid-cols-1 ${
            isPage
              ? compactLayout
                ? "gap-3 p-4 sm:p-5 lg:p-6"
                : "gap-6 p-4 sm:p-6 lg:p-8"
              : `flex-1 overflow-y-auto ${
                  isFullscreen
                    ? "items-start gap-8 p-8 xl:p-10"
                    : compactLayout
                      ? "gap-3 p-3 sm:p-4"
                      : "gap-6 p-6"
                }`
          } lg:grid-cols-12`}
        >
          {/* If visual media exists, render Left column: Lightbox Media Gallery or Video Embed */}
          {hasVisualMedia && (
            <div className={`${
              isFullscreen
                  ? "space-y-4 lg:sticky lg:top-0 lg:self-start lg:col-span-5"
                : compactLayout
                  ? "space-y-3 lg:col-span-6"
                  : detailLayout === "two-column"
                  ? "space-y-4 lg:col-span-5"
                  : "space-y-4 lg:col-span-6"
            } order-2 lg:order-1`}>
              {isPage && (
                <h3
                  className="text-xs font-bold uppercase tracking-wider mb-2"
                  style={{ color: theme.primaryColor }}
                >
                  Sản phẩm &amp; Minh chứng bài làm
                </h3>
              )}

              {isVideo ? (
                (() => {
                  const effectiveUrl = effectiveVideoUrl;
                  const embedUrl = effectiveUrl ? parseVideoEmbedUrl(effectiveUrl) : null;
                  const isDirectVideo = embedUrl ? /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(embedUrl) : false;
                  return embedUrl ? (
                    <div className="space-y-3">
                      <div
                        className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border shadow-inner bg-stone-950"
                        style={{
                          borderColor: tokens.borderSubtle,
                        }}
                      >
                        {isDirectVideo ? (
                          <video
                            src={embedUrl}
                            controls
                            playsInline
                            className="absolute inset-0 h-full w-full object-contain"
                          />
                        ) : (
                          <iframe
                            src={embedUrl}
                            title={`Video: ${project.title}`}
                            className="absolute inset-0 h-full w-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            loading="lazy"
                          />
                        )}
                      </div>
                      {effectiveUrl && (
                        <div className="flex justify-end">
                          <a
                            href={effectiveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-600 hover:text-stone-900 transition hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Mở video trong tab mới</span>
                          </a>
                        </div>
                      )}
                    </div>
                  ) : null;
                })()
              ) : activeMedia ? (
                <div className="space-y-3">
                  <div
                    className={`relative flex items-center justify-center overflow-hidden rounded-2xl border ${
                      isFullscreen ? "aspect-[16/10]" : "aspect-[4/3]"
                    }`}
                    style={{
                      borderColor: tokens.borderSubtle,
                      backgroundColor: tokens.isDarkSurface
                        ? "rgba(0,0,0,0.35)"
                        : "rgba(28,25,23,0.04)",
                    }}
                  >
                    <img
                      src={activeMedia.url}
                      alt={activeMedia.caption || project.title}
                      onClick={() => setLightboxZoomed(true)}
                      className="h-full w-full cursor-zoom-in object-contain p-1.5"
                    />

                    <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                      {activeMedia.sourceType === "docx-extracted" ? (
                        <><FileText className="h-3 w-3" /><span>Ảnh trích xuất DOCX</span></>
                      ) : activeMedia.sourceType === "ai-generated" ? (
                        <><Sparkles className="h-3 w-3" /><span>Ảnh minh họa AI</span></>
                      ) : (
                        <><ImageIcon className="h-3 w-3" /><span>Ảnh tải lên</span></>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setLightboxZoomed(true)}
                      className="absolute right-3 top-3 rounded-full bg-black/70 p-1.5 text-white backdrop-blur-sm transition hover:bg-black/85"
                      aria-label="Phóng to ảnh"
                      title="Phóng to toàn màn hình"
                    >
                      <Maximize2 className="h-4 w-4" />
                    </button>

                    {mediaList.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveImageIdx(
                              (prev) =>
                                (prev - 1 + mediaList.length) % mediaList.length,
                            )
                          }
                          className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-stone-800 shadow-md hover:bg-white"
                          aria-label="Ảnh trước"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveImageIdx(
                              (prev) => (prev + 1) % mediaList.length,
                            )
                          }
                          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-stone-800 shadow-md hover:bg-white"
                          aria-label="Ảnh tiếp theo"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>

                  {activeMedia.caption && (
                    <p className="text-xs italic opacity-75">
                      {activeMedia.caption}
                    </p>
                  )}

                  {activeMedia.aiPromptUsed && (
                    <div
                      className="rounded-xl border p-3 text-xs"
                      style={{
                        borderColor: "rgba(245, 158, 11, 0.30)",
                        backgroundColor: tokens.isDarkSurface
                          ? "rgba(245, 158, 11, 0.10)"
                          : "rgba(255, 251, 235, 0.85)",
                      }}
                    >
                      <span
                        className="inline-flex items-center gap-1 font-semibold"
                        style={{
                          color: tokens.isDarkSurface ? "#FCD34D" : "#92400E",
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5" /> Prompt AI đã dùng:
                      </span>
                      <p className="mt-1 opacity-85">
                        {activeMedia.aiPromptUsed}
                      </p>
                    </div>
                  )}

                  {mediaList.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {mediaList.map((m, i) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setActiveImageIdx(i)}
                          className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                            i === safeIdx
                              ? "ring-2 ring-offset-1"
                              : "opacity-70 hover:opacity-100"
                          }`}
                          style={{
                            borderColor:
                              i === safeIdx ? theme.primaryColor : "transparent",
                          }}
                        >
                          <img
                            src={m.url}
                            alt={m.caption || ""}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}

              {/* Prompt Comparison Viewer if available */}
              {renderPromptComparison()}

              {/* Metrics */}
              {renderMetrics()}
            </div>
          )}

          {/* Right (or Full Width when !hasVisualMedia): Structured Summary & Full Details */}
          <div className={`${
            !hasVisualMedia
              ? "space-y-4 lg:col-span-12 w-full"
              : isFullscreen
                  ? "space-y-5 lg:col-span-7"
                : compactLayout
                  ? "space-y-3 lg:col-span-6"
                  : detailLayout === "two-column"
                    ? "space-y-4 lg:col-span-7"
                    : "space-y-4 lg:col-span-6"
          } order-1 lg:order-2`}>
            {!hasVisualMedia ? (
              /* Balanced full-width layout without image */
              <div className="space-y-4">
                {renderNarrativeCards(true)}
                {renderObstaclesCard()}
                {renderTakeawaysCard()}
                {renderPromptComparison()}
                {renderMetrics()}
                {renderLinks()}
                {renderRawExcerpt()}
                {renderTags()}
              </div>
            ) : (
              /* Standard right column layout when media is present */
              <div className="space-y-4">
                {renderNarrativeCards(false)}
                {renderObstaclesCard()}
                {renderTakeawaysCard()}
                {renderLinks()}
                {renderRawExcerpt()}
                {renderTags()}
              </div>
            )}
          </div>
        </div>
      </div>
  );

  const lightboxOverlay = lightboxZoomed && activeMedia ? (
    <div
      className="fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-md sm:p-8"
      onClick={(e) => {
        e.stopPropagation();
        setLightboxZoomed(false);
      }}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setLightboxZoomed(false);
        }}
        className="absolute right-4 top-4 rounded-full bg-white/15 p-2.5 text-white transition hover:bg-white/25"
        aria-label="Thu nhỏ ảnh"
      >
        <Minimize2 className="h-5 w-5" />
      </button>

      <img
        src={activeMedia.url}
        alt={activeMedia.caption || project.title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[84vh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
      />

      {mediaList.length > 1 && (
        <div
          className="mt-4 flex items-center gap-4 text-white"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() =>
              setActiveImageIdx(
                (prev) => (prev - 1 + mediaList.length) % mediaList.length,
              )
            }
            className="rounded-full bg-white/15 p-2 hover:bg-white/25"
            aria-label="Ảnh trước"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-xs font-medium opacity-85">
            {safeIdx + 1} / {mediaList.length}
            {activeMedia.caption ? ` — ${activeMedia.caption}` : ""}
          </span>
          <button
            type="button"
            onClick={() =>
              setActiveImageIdx((prev) => (prev + 1) % mediaList.length)
            }
            className="rounded-full bg-white/15 p-2 hover:bg-white/25"
            aria-label="Ảnh tiếp theo"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </div>
  ) : null;

  if (isPage) {
    return (
      <div
        className="relative w-full"
        data-detail-presentation="page"
      >
        {edgeNavButtons}
        {cardContent}
        {lightboxOverlay && mounted && createPortal(lightboxOverlay, document.body)}
      </div>
    );
  }

  return createPortal(
    <MotionPreferenceProvider>
      <div
        className={`fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md transition-[padding] duration-300 ${
          isFullscreen ? "p-0" : "p-3 sm:p-6"
        }`}
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={project.title}
        data-detail-presentation="modal"
      >
        <m.div
          data-testid="project-detail-motion"
          initial={
            prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }
          }
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.22,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="flex w-full items-center justify-center"
        >
          {edgeNavButtons}
          {cardContent}
          {lightboxOverlay}
        </m.div>
      </div>
    </MotionPreferenceProvider>,
    document.body
  );
}
