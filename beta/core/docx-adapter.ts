import type {
  RawDocxExtractionResult,
  SummarizeAssignmentsRequest,
  SummarizeAssignmentsResponse,
} from '@/schema/docx-ingestion.schema';
import {
  PortfolioDocumentSchema,
  type HeroSection,
  type ImageMode,
  type PortfolioDocument,
  type ProjectItem,
  type ProjectMediaItem,
  type VisualStyle,
} from '@/schema/portfolio.schema';
import { sanitizeSlug } from '@/utils/slug';
import {
  BETA_BASE_TEMPLATE_FALLBACK,
  DEFAULT_BETA_MOTION_CONFIG,
  type BetaArchetypeId,
  type BetaCourseMetadata,
  type BetaMotionConfig,
  type BetaPortfolioDocument,
} from './types';

export type BetaDocxIntakeMode = 'single' | 'multiple';

export interface ApplyDocxSummaryOptions {
  summary: SummarizeAssignmentsResponse;
  courseInfo?: Partial<BetaCourseMetadata>;
  studentAvatarUrl?: string;
  studentEmail?: string;
  imageMode: ImageMode;
  visualStyle: VisualStyle;
  applySuggestedTheme?: boolean;
  docxImagesPool?: Record<string, ProjectMediaItem[]>;
}

const PUBLIC_MODE_401_MESSAGE =
  'Chế độ công khai đang khóa API nạp/tóm tắt DOCX. Vui lòng đăng nhập tại /login hoặc tiếp tục chỉnh sửa trực tiếp trên mẫu có sẵn.';

async function extractErrorMessage(res: Response, fallback: string): Promise<string> {
  if (res.status === 401) {
    return PUBLIC_MODE_401_MESSAGE;
  }
  try {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const payload = (await res.json()) as { error?: string; message?: string };
      return payload.error || payload.message || `${fallback} (HTTP ${res.status})`;
    }
    const text = await res.text();
    return text.trim() || `${fallback} (HTTP ${res.status})`;
  } catch {
    return `${fallback} (HTTP ${res.status})`;
  }
}

export async function ingestDocxFiles(
  files: File[],
  intakeMode: BetaDocxIntakeMode = 'single',
): Promise<RawDocxExtractionResult[]> {
  if (!files.length) {
    throw new Error('Vui lòng chọn ít nhất một tệp .docx để nạp.');
  }

  const assignmentMode = intakeMode === 'multiple' ? 'whole-file' : 'bai-headings';
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }

  const response = await fetch(
    `/api/docx-ingest?assignmentMode=${encodeURIComponent(assignmentMode)}`,
    {
      method: 'POST',
      body: formData,
    },
  );

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(response, 'Không thể trích xuất nội dung DOCX'),
    );
  }

  const data = (await response.json()) as {
    extractions?: RawDocxExtractionResult[];
  };
  if (!Array.isArray(data.extractions)) {
    throw new Error('Phản hồi từ /api/docx-ingest thiếu danh sách extractions.');
  }
  return data.extractions;
}

export async function ingestSampleDocx(
  intakeMode: BetaDocxIntakeMode = 'single',
): Promise<RawDocxExtractionResult> {
  const assignmentMode = intakeMode === 'multiple' ? 'whole-file' : 'bai-headings';
  const response = await fetch(
    `/api/docx-ingest?useSample=true&assignmentMode=${encodeURIComponent(assignmentMode)}`,
    {
      method: 'POST',
    },
  );

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(response, 'Không thể nạp tệp DOCX mẫu'),
    );
  }

  const data = (await response.json()) as {
    extractions?: RawDocxExtractionResult[];
  };
  const first = data.extractions?.[0];
  if (!first) {
    throw new Error('Không tìm thấy dữ liệu trích xuất từ DOCX mẫu.');
  }
  return first;
}

export async function summarizeDocxExtractions(
  params: SummarizeAssignmentsRequest,
): Promise<SummarizeAssignmentsResponse> {
  const response = await fetch('/api/ai/summarize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    throw new Error(
      await extractErrorMessage(response, 'Không thể tóm tắt bài tập bằng AI'),
    );
  }

  return (await response.json()) as SummarizeAssignmentsResponse;
}

export function buildDocxExtractedPool(
  extractions: RawDocxExtractionResult[],
  summary: SummarizeAssignmentsResponse,
): Record<string, ProjectMediaItem[]> {
  const pool: Record<string, ProjectMediaItem[]> = {};
  const byFileName = new Map<string, ProjectMediaItem[]>();

  for (const extraction of extractions) {
    const items: ProjectMediaItem[] = extraction.extractedImages.map((img) => ({
      id: img.id,
      url: img.savedUrl,
      caption: img.surroundingTextContext || img.originalName,
      sourceType: 'docx-extracted',
      originalDocxMediaName: img.originalName,
    }));
    if (items.length > 0) {
      byFileName.set(extraction.fileName, items);
    }
  }

  for (const project of summary.projects) {
    const seenUrls = new Set<string>();
    const combined: ProjectMediaItem[] = [];

    for (const mediaItem of project.media) {
      if (mediaItem.sourceType === 'docx-extracted' && !seenUrls.has(mediaItem.url)) {
        seenUrls.add(mediaItem.url);
        combined.push(mediaItem);
      }
    }

    if (project.sourceDocxFileName) {
      const fileImages = byFileName.get(project.sourceDocxFileName) ?? [];
      for (const img of fileImages) {
        if (!seenUrls.has(img.url)) {
          seenUrls.add(img.url);
          combined.push(img);
        }
      }
    }

    if (combined.length > 0) {
      pool[project.id] = combined;
    }
  }

  return pool;
}

function sanitizePlaceholderBio(text?: string, studentName?: string): string {
  if (!text) return '';
  return text
    .replace(
      /Nguyễn Văn A/g,
      studentName && studentName !== 'Họ và Tên' ? studentName : '',
    )
    .replace(
      /Sinh viên Ngành Sư phạm Âm nhạc • ĐH Sư phạm Nghệ thuật Trung ương/g,
      'Hồ sơ Học tập & Năng lực số',
    )
    .replace(
      /ngành Sư phạm Âm nhạc tại Trường ĐH Sư phạm Nghệ thuật Trung ương/g,
      'chương trình đào tạo',
    )
    .replace(/Trường ĐH Sư phạm Nghệ thuật TW/g, 'Trường Đại học')
    .replace(/Trường ĐH Sư phạm Nghệ thuật Trung ương/g, 'Trường Đại học');
}

function isSamplePlaceholderProject(project: ProjectItem): boolean {
  if (
    project.docxUrl &&
    /^https?:\/\/example\.com\//i.test(project.docxUrl.trim())
  ) {
    return true;
  }
  if (
    /^proj-[1-6]$/i.test(project.id) &&
    project.promptComparison?.initialPrompt ===
      'Hãy tóm tắt cho tôi cách dạy hát dân ca cho học sinh tiểu học.'
  ) {
    return true;
  }
  return false;
}

function mergeProjectPreservingR1Fields(
  incoming: ProjectItem,
  existingProjects: ProjectItem[],
): ProjectItem {
  const incomingDocxName = incoming.sourceDocxFileName?.trim();
  const existing = existingProjects.find((item) => {
    if (incomingDocxName && item.sourceDocxFileName === incomingDocxName) {
      return true;
    }
    if (item.id === incoming.id && !isSamplePlaceholderProject(item)) {
      return true;
    }
    return false;
  });

  return {
    ...incoming,
    docxUrl: incoming.docxUrl?.trim() ? incoming.docxUrl : existing?.docxUrl,
    docxLinkLabel: incoming.docxLinkLabel?.trim()
      ? incoming.docxLinkLabel
      : existing?.docxLinkLabel,
    mediaType: incoming.mediaType ?? existing?.mediaType ?? 'image',
    videoUrl: incoming.videoUrl?.trim() ? incoming.videoUrl : existing?.videoUrl,
    links:
      incoming.links && incoming.links.length > 0
        ? incoming.links
        : existing?.links ?? [],
    takeawayBulletShape:
      incoming.takeawayBulletShape ?? existing?.takeawayBulletShape ?? 'none',
    showPromptComparison:
      incoming.showPromptComparison ?? existing?.showPromptComparison,
    promptComparison: incoming.promptComparison ?? existing?.promptComparison,
    layoutInverted: incoming.layoutInverted ?? existing?.layoutInverted,
    mediaPosition: incoming.mediaPosition ?? existing?.mediaPosition,
  };
}

export function applyDocxSummaryToBetaDoc(
  currentDoc: BetaPortfolioDocument,
  options: ApplyDocxSummaryOptions,
): BetaPortfolioDocument {
  const {
    summary,
    courseInfo,
    studentAvatarUrl,
    studentEmail,
    imageMode,
    visualStyle,
    applySuggestedTheme = false,
  } = options;

  const base = currentDoc.base;
  const heroSec = base.sections.find((s): s is HeroSection => s.type === 'hero');
  const existingProjectsSec = base.sections.find((s) => s.type === 'projects');
  const existingProjects =
    existingProjectsSec?.type === 'projects' ? existingProjectsSec.projects : [];

  const trimmedName = summary.fullName?.trim();
  const hasRealName =
    Boolean(trimmedName) &&
    trimmedName !== 'Họ và Tên' &&
    trimmedName !== 'Nguyễn Văn A';

  const nextSlug = hasRealName && trimmedName
    ? `${sanitizeSlug(trimmedName)}portfolio`
    : base.slug;

  const nextFullName = hasRealName && trimmedName
    ? trimmedName
    : base.profileOwner?.fullName && base.profileOwner.fullName !== 'Nguyễn Văn A'
      ? base.profileOwner.fullName
      : heroSec?.fullName && heroSec.fullName !== 'Nguyễn Văn A'
        ? heroSec.fullName
        : trimmedName || 'Họ và Tên';

  const nextRoleTitle =
    summary.roleTitle?.trim() &&
    summary.roleTitle.trim() !== 'AI Content Creator & Digital Marketer'
      ? summary.roleTitle.trim()
      : base.profileOwner?.roleTitle || heroSec?.roleTitle || 'Hồ sơ Học tập & Năng lực số';

  const nextAvatarUrl =
    studentAvatarUrl?.trim() ||
    base.profileOwner?.avatarUrl ||
    heroSec?.avatar.url ||
    '';

  const mergedProjects =
    summary.projects && summary.projects.length > 0
      ? summary.projects.map((proj) =>
          mergeProjectPreservingR1Fields(proj, existingProjects),
        )
      : existingProjects;

  const nextSections = base.sections.map((section) => {
    if (section.type === 'hero') {
      return {
        ...section,
        fullName: nextFullName,
        roleTitle: nextRoleTitle,
        shortBio: summary.shortBio?.trim()
          ? summary.shortBio.trim()
          : sanitizePlaceholderBio(section.shortBio, trimmedName),
        quickTags:
          summary.quickTags && summary.quickTags.length > 0
            ? summary.quickTags
            : section.quickTags,
        avatar: studentAvatarUrl?.trim()
          ? {
              ...section.avatar,
              url: studentAvatarUrl.trim(),
              sourceType: 'user-uploaded' as const,
            }
          : section.avatar,
      };
    }

    if (section.type === 'about') {
      return {
        ...section,
        biography: summary.biography?.trim()
          ? summary.biography.trim()
          : sanitizePlaceholderBio(section.biography, trimmedName),
        highlights:
          summary.highlights && summary.highlights.length > 0
            ? summary.highlights
            : section.highlights,
        contactInfo: studentEmail?.trim()
          ? { ...section.contactInfo, email: studentEmail.trim() }
          : section.contactInfo,
      };
    }

    if (section.type === 'skills') {
      return {
        ...section,
        categories:
          summary.skills && summary.skills.length > 0
            ? summary.skills
            : section.categories,
      };
    }

    if (section.type === 'projects') {
      return {
        ...section,
        projects: mergedProjects,
      };
    }

    if (section.type === 'contact') {
      const mergedCourseInfo =
        courseInfo || section.courseInfo
          ? {
              courseCode:
                courseInfo?.courseCode ??
                section.courseInfo?.courseCode ??
                'INF2501',
              courseName:
                courseInfo?.courseName ??
                section.courseInfo?.courseName ??
                'Nhập môn Công nghệ số và ứng dụng trí tuệ nhân tạo',
              institution:
                courseInfo?.institution ??
                section.courseInfo?.institution ??
                'Trường Đại học',
              studentClass:
                courseInfo?.studentClass ?? section.courseInfo?.studentClass,
              studentId: courseInfo?.studentId ?? section.courseInfo?.studentId,
              studentName:
                courseInfo?.studentName ??
                (hasRealName ? nextFullName : section.courseInfo?.studentName),
              instructorName:
                courseInfo?.instructorName ??
                section.courseInfo?.instructorName,
              studentNamePosition:
                courseInfo?.studentNamePosition ??
                section.courseInfo?.studentNamePosition,
            }
          : undefined;

      return {
        ...section,
        courseInfo: mergedCourseInfo,
      };
    }

    return section;
  });

  const nextTheme =
    applySuggestedTheme && summary.suggestedTheme
      ? {
          ...base.theme,
          primaryColor: summary.suggestedTheme.primaryColor,
          secondaryColor: summary.suggestedTheme.secondaryColor,
          backgroundColor: summary.suggestedTheme.backgroundColor,
          surfaceColor: summary.suggestedTheme.surfaceColor,
          textColor: summary.suggestedTheme.textColor,
          headingFont: summary.suggestedTheme.headingFont,
          bodyFont: summary.suggestedTheme.bodyFont,
        }
      : base.theme;

  const updatedAt = new Date().toISOString();

  const nextBase: PortfolioDocument = {
    ...base,
    slug: nextSlug,
    templateId: base.templateId,
    theme: nextTheme,
    imageGenerationConfig: {
      mode: imageMode,
      visualStyle,
    },
    seo: {
      ...base.seo,
      title: nextFullName
        ? `${nextFullName} | Assignment Portfolio v2`
        : base.seo.title,
      description:
        summary.shortBio?.trim() || base.seo.description,
    },
    profileOwner: base.profileOwner
      ? {
          ...base.profileOwner,
          fullName: nextFullName,
          roleTitle: nextRoleTitle,
          avatarUrl: nextAvatarUrl,
          instructorName:
            courseInfo?.instructorName ?? base.profileOwner.instructorName,
        }
      : {
          fullName: nextFullName,
          roleTitle: nextRoleTitle,
          avatarUrl: nextAvatarUrl,
          avatarSourceType: 'user-uploaded',
          frameStyle: 'arch-window',
          aspectRatio: '3/4',
          instructorName: courseInfo?.instructorName,
        },
    sections: nextSections,
  };

  return {
    ...currentDoc,
    base: nextBase,
    updatedAt,
  };
}

export function fromLegacyPortfolioDocument(
  legacyDoc: PortfolioDocument,
  options?: {
    betaArchetype?: BetaArchetypeId;
    motion?: BetaMotionConfig;
  },
): BetaPortfolioDocument {
  const parsedBase = PortfolioDocumentSchema.parse(legacyDoc);
  const archetype = options?.betaArchetype ?? parsedBase.templateId;
  return {
    base: {
      ...parsedBase,
      templateId: BETA_BASE_TEMPLATE_FALLBACK[archetype] ?? parsedBase.templateId,
    },
    betaArchetype: archetype,
    motion: options?.motion ?? { ...DEFAULT_BETA_MOTION_CONFIG },
    updatedAt: new Date().toISOString(),
  };
}

export function toLegacyPortfolioDocument(
  betaDoc: BetaPortfolioDocument,
): PortfolioDocument {
  return PortfolioDocumentSchema.parse({
    ...betaDoc.base,
    templateId:
      BETA_BASE_TEMPLATE_FALLBACK[betaDoc.betaArchetype] ??
      betaDoc.base.templateId,
  });
}
