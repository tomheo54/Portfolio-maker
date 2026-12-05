import type { Page } from '@playwright/test';
import completedPortfolioPreset from '@/data/presets/portfolio-mau-hoan-chinh.json';
import {
  PortfolioDocumentSchema,
  TemplateIdSchema,
  type PortfolioDocument,
  type PortfolioSection,
} from '@/schema/portfolio.schema';
import { DEFAULT_CONCLUSION_CONFIG } from '@/templates/blocks/conclusion-defaults';
import {
  BETA_ACTIVE_DRAFT_KEY,
  BETA_DB_NAME,
  BETA_DB_VERSION,
  BETA_SELECTED_TEMPLATE_KEY,
  BETA_STORE_NAME,
} from '@beta/core/storage';
import {
  BETA_NEW_ARCHETYPE_IDS,
  BetaPortfolioDocumentSchema,
  DEFAULT_BETA_MOTION_CONFIG,
  type BetaArchetypeId,
  type BetaPortfolioDocument,
  type ProjectItem,
} from '@beta/core/types';

const BETA_NEW_ARCHETYPE_ID_SET = new Set<string>(BETA_NEW_ARCHETYPE_IDS);

export const BETA_ALL_ARCHETYPE_IDS: BetaArchetypeId[] = [
  ...BETA_NEW_ARCHETYPE_IDS,
  ...TemplateIdSchema.options.filter(
    (id) =>
      !BETA_NEW_ARCHETYPE_ID_SET.has(id) &&
      id !== 'folio-flow' &&
      id !== 'studio-atelier' &&
      id !== 'contour-telemetry' &&
      id !== 'cyber-lanyard' &&
      id !== 'kinetic-gallery',
  ),
];

export const TINY_SVG_DATA_URL =
  'data:image/svg+xml;base64,' +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90" viewBox="0 0 120 90"><rect width="120" height="90" fill="#7B4B2A"/><circle cx="60" cy="45" r="22" fill="#FFF3E6"/></svg>',
    'utf8',
  ).toString('base64');

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function buildBaseSamplePortfolio(): BetaPortfolioDocument {
  const parsed: PortfolioDocument = PortfolioDocumentSchema.parse(
    deepClone(completedPortfolioPreset),
  );

  const enrichedSections: PortfolioSection[] = parsed.sections.map((sec) => {
    if (sec.type === 'projects') {
      return {
        ...sec,
        projects: sec.projects.map((proj, index) => ({
          ...proj,
          ...(index === 0
            ? {
                docxUrl:
                  'https://example.com/assignments/Bai_01_File_Explorer.docx',
                docxLinkLabel: 'Mở file DOCX',
              }
            : {}),
          ...(index === 2 || proj.id === 'proj-3'
            ? {
                docxUrl:
                  'https://example.com/assignments/Bai_03_Prompt_Hieu_Qua.docx',
                docxLinkLabel: 'Tải bài gốc DOCX',
                showPromptComparison: true,
                promptComparison: {
                  initialPrompt:
                    'Hãy tóm tắt cho tôi cách dạy hát dân ca cho học sinh tiểu học.',
                  improvedPrompt:
                    'Đóng vai giảng viên Sư phạm Âm nhạc (Role), soạn kế hoạch hoạt động 15 phút dạy bài Lý Kéo Chài.',
                  aiOutput:
                    'Kế hoạch 3 bước kèm bảng kiểm đánh giá theo 3 tiêu chí.',
                },
              }
            : {}),
          media: proj.media.map((m) => ({
            ...m,
            url: m.url.startsWith('/') ? TINY_SVG_DATA_URL : m.url,
          })),
          takeawayBulletShape: proj.takeawayBulletShape ?? 'none',
        })),
      };
    }

    if (sec.type === 'hero') {
      return {
        ...sec,
        avatar: {
          ...sec.avatar,
          url: TINY_SVG_DATA_URL,
        },
      };
    }

    if (sec.type === 'contact') {
      return {
        ...sec,
        courseInfo: sec.courseInfo ?? {
          courseCode: 'INF2501',
          courseName: 'Nhập môn Công nghệ số và ứng dụng trí tuệ nhân tạo',
          institution: 'Trường Đại học',
          studentClass: 'K18-SP01',
          studentId: '25010001',
          studentName: 'Nguyễn Văn A',
          instructorName: 'TS. Trần Thị B',
          studentNamePosition: 'left',
        },
        conclusion: sec.conclusion ?? DEFAULT_CONCLUSION_CONFIG,
      };
    }

    return sec;
  });

  return BetaPortfolioDocumentSchema.parse({
    base: {
      ...parsed,
      sections: enrichedSections,
      profileOwner: parsed.profileOwner
        ? { ...parsed.profileOwner, avatarUrl: TINY_SVG_DATA_URL }
        : {
            fullName: 'Nguyễn Văn A',
            roleTitle: 'Sinh viên • Hồ sơ Học tập & Năng lực số',
            avatarUrl: TINY_SVG_DATA_URL,
            avatarSourceType: 'user-uploaded',
            frameStyle: 'arch-window',
            aspectRatio: '3/4',
            instructorName: 'TS. Trần Thị B',
          },
    },
    betaArchetype: 'assignment-dossier',
    motion: { ...DEFAULT_BETA_MOTION_CONFIG },
    updatedAt: '2026-11-26T09:00:00.000Z',
  });
}

export function createSampleBetaDoc(overrides?: {
  slug?: string;
  betaArchetype?: BetaArchetypeId;
  studentName?: string;
}): BetaPortfolioDocument {
  const baseSample = buildBaseSamplePortfolio();
  const archetype = overrides?.betaArchetype ?? baseSample.betaArchetype;
  const studentName =
    overrides?.studentName ??
    baseSample.base.profileOwner?.fullName ??
    'Nguyễn Văn A';

  return BetaPortfolioDocumentSchema.parse({
    ...baseSample,
    betaArchetype: archetype,
    updatedAt: '2026-11-26T09:00:00.000Z',
    base: {
      ...baseSample.base,
      slug: overrides?.slug ?? `beta-sample-${Date.now()}`,
      sections: baseSample.base.sections.map((sec): PortfolioSection => {
        if (sec.type === 'hero') {
          return { ...sec, fullName: studentName };
        }
        if (sec.type === 'contact' && sec.courseInfo) {
          return {
            ...sec,
            courseInfo: { ...sec.courseInfo, studentName },
          };
        }
        return sec;
      }),
      profileOwner: baseSample.base.profileOwner
        ? { ...baseSample.base.profileOwner, fullName: studentName }
        : undefined,
    },
  });
}

export function createR1EdgeCaseBetaDoc(
  archetype: BetaArchetypeId = 'medical-ruby',
): BetaPortfolioDocument {
  const doc = createSampleBetaDoc({
    slug: `r1-edge-${archetype}`,
    betaArchetype: archetype,
  });

  const videoAndDocxProject: ProjectItem = {
    id: 'proj-video-docx',
    slug: 'proj-video-docx',
    title: 'Bài 1: Kiểm nghiệm Dược phẩm & Video Thực hành GMP',
    category: 'Dược lâm sàng',
    sourceDocxFileName: 'Bai_01_Kiem_Nghiem_GMP.docx',
    docxUrl: 'https://example.com/assignments/bai-1-gmp.docx',
    docxLinkLabel: 'Tải DOCX gốc',
    mediaType: 'video',
    videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    assignmentBrief: 'Phân tích quy trình kiểm nghiệm mẫu theo chuẩn Dược điển.',
    summary:
      'Đã hoàn thành video mô phỏng thao tác phòng sạch và đính kèm bản báo cáo DOCX riêng biệt.',
    keyTakeaways: [
      'Tách biệt link video trình chiếu và file DOCX gốc',
      'Đảm bảo đối chiếu số liệu theo chuẩn GMP',
    ],
    takeawayBulletShape: 'diamond',
    metrics: [{ label: 'Độ chuẩn xác', value: '98%' }],
    media: [
      {
        id: 'fallback-img-1',
        url: TINY_SVG_DATA_URL,
        caption: 'Ảnh dự phòng khi chuyển sang chế độ ảnh',
        sourceType: 'user-uploaded',
      },
    ],
    suggestedAiImagePrompt: 'Pharmaceutical laboratory GMP check',
    preferredImageStyle: 'canva-pastel-graphic',
    links: [
      { label: 'Phụ lục số liệu', url: 'https://example.com/appendix-1' },
      { label: 'Slide thuyết trình', url: 'https://example.com/slides-1' },
      { label: 'Tài liệu tham khảo', url: 'https://example.com/refs-1' },
    ],
    tags: ['GMP', 'Video', 'DOCX'],
  };

  const noMediaProject: ProjectItem = {
    id: 'proj-no-media',
    slug: 'proj-no-media',
    title: 'Bài 2: Tổng luận Văn bản Không Ảnh (Full-Width)',
    category: 'Phân tích học thuật',
    assignmentBrief: 'Trình bày bài phân tích thuần văn bản mở rộng 100% chiều ngang.',
    summary:
      'Bài tập không đính kèm hình ảnh hoặc video để kiểm tra bố cục toàn chiều rộng không hiện khung trống.',
    keyTakeaways: [
      'Luận điểm 1: Diễn giải mạch lạc không dấu đầu dòng',
      'Luận điểm 2: Trích dẫn chuẩn mực và phản tư rõ ràng',
      'Luận điểm 3: Tối ưu khả năng đọc trên di động 390px',
    ],
    takeawayBulletShape: 'none',
    metrics: [],
    media: [],
    suggestedAiImagePrompt: 'Academic essay layout',
    preferredImageStyle: 'editorial-illustration',
    links: [],
    tags: ['NoMedia', 'FullWidth'],
  };

  const nextSections: PortfolioSection[] = doc.base.sections.map((sec) => {
    if (sec.type === 'projects') {
      return {
        ...sec,
        projects: [videoAndDocxProject, noMediaProject],
      };
    }
    if (sec.type === 'contact' && sec.conclusion) {
      return {
        ...sec,
        conclusion: {
          ...sec.conclusion,
          layout: 'timeline',
          cards: sec.conclusion.cards.map((card, idx) =>
            idx === 0
              ? {
                  ...card,
                  bulletShape: 'none',
                  bullets: [
                    'Đoạn phản tư 1: Hiểu rõ quy trình kiểm chứng thông tin y khoa.',
                    'Đoạn phản tư 2: Kết hợp video mô phỏng và văn bản DOCX độc lập.',
                    'Đoạn phản tư 3: Sẵn sàng xuất bản tĩnh kiểm định ngoại tuyến.',
                  ],
                }
              : card,
          ),
        },
      };
    }
    return sec;
  });

  return BetaPortfolioDocumentSchema.parse({
    ...doc,
    base: {
      ...doc.base,
      sections: nextSections,
    },
  });
}

export function createInf2501SixChapterDoc(overrides?: {
  betaArchetype?: BetaArchetypeId;
  studentName?: string;
  studentId?: string;
  studentClass?: string;
  instructorName?: string;
}): BetaPortfolioDocument {
  const doc = createSampleBetaDoc({
    slug: 'inf2501-six-chapter-portfolio',
    betaArchetype: overrides?.betaArchetype ?? 'academic-bento',
    studentName: overrides?.studentName ?? 'Trần Hoàng Minh',
  });

  const nextSections: PortfolioSection[] = doc.base.sections.map((sec) => {
    if (sec.type === 'about') {
      return {
        ...sec,
        learningGoals:
          'Làm chủ kỹ năng quản lý học liệu số, kiểm chứng nguồn và ứng dụng AI có trách nhiệm.',
        portfolioObjective:
          'Tổng hợp đầy đủ 6 chương bài tập thực hành INF2501 kèm minh chứng và đường dẫn DOCX.',
      };
    }
    if (sec.type === 'projects') {
      return {
        ...sec,
        projects: sec.projects.slice(0, 6).map((proj, idx) => ({
          ...proj,
          chapterTitle: `CHƯƠNG ${idx + 1} : BÀI TẬP INF2501`,
          exerciseNumber: `Bài tập ${idx + 1}`,
          media: proj.media.map((m) => ({ ...m, url: TINY_SVG_DATA_URL })),
        })),
      };
    }
    if (sec.type === 'contact') {
      return {
        ...sec,
        courseInfo: {
          courseCode: 'INF2501',
          courseName: 'Nhập môn Công nghệ số và ứng dụng trí tuệ nhân tạo',
          institution: 'Trường Đại học Sư phạm',
          studentClass: overrides?.studentClass ?? 'K19-CNTT02',
          studentId: overrides?.studentId ?? '25019988',
          studentName: overrides?.studentName ?? 'Trần Hoàng Minh',
          instructorName: overrides?.instructorName ?? 'TS. Nguyễn Hải Yến',
          studentNamePosition: 'left',
        },
      };
    }
    return sec;
  });

  return BetaPortfolioDocumentSchema.parse({
    ...doc,
    base: {
      ...doc.base,
      profileOwner: doc.base.profileOwner
        ? {
            ...doc.base.profileOwner,
            fullName: overrides?.studentName ?? 'Trần Hoàng Minh',
            avatarUrl: TINY_SVG_DATA_URL,
            instructorName: overrides?.instructorName ?? 'TS. Nguyễn Hải Yến',
          }
        : undefined,
      sections: nextSections,
    },
  });
}

export function createXssSanitizationDoc(): BetaPortfolioDocument {
  const doc = createSampleBetaDoc({
    slug: 'xss-sanitization-edge',
    betaArchetype: 'assignment-dossier',
  });

  const nextSections: PortfolioSection[] = doc.base.sections.map(
    (sec): PortfolioSection => {
      if (sec.type === 'hero') {
        return {
          ...sec,
          fullName: 'Sinh viên <Test> & "Quotes" \'Single\'',
          headline: 'Hồ sơ <script>alert("xss")</script>',
          avatar: { ...sec.avatar, url: TINY_SVG_DATA_URL },
          ctaButtons: [
            {
              label: 'Unsafe CTA',
              href: 'javascript:alert(1)',
              style: 'primary' as const,
            },
            {
              label: 'Data URI CTA',
              href: 'data:text/html,<h1>xss</h1>',
              style: 'outline' as const,
            },
          ],
        };
      }
      if (sec.type === 'projects') {
        return {
          ...sec,
          projects: [
            {
              id: 'proj-xss-1',
              slug: 'proj-xss-1',
              title: 'Bài tập <script>alert("xss")</script> & "Escape"',
              category: 'Security & <XSS>',
              docxUrl: 'javascript:alert(1)',
              docxLinkLabel: 'Unsafe DOCX Link',
              mediaType: 'video' as const,
              videoUrl: 'data:text/html,<h1>x</h1>',
              assignmentBrief: 'Đề bài có <script>alert(1)</script> và & " \'',
              summary: 'Nội dung <img src=x onerror=alert(1)> phải được escape.',
              keyTakeaways: ['Takeaway <script>alert(1)</script>'],
              takeawayBulletShape: 'none' as const,
              metrics: [{ label: 'Ký tự <Tag>', value: '100% & Safe' }],
              media: [],
              suggestedAiImagePrompt: 'Safe prompt',
              preferredImageStyle: 'canva-pastel-graphic' as const,
              links: [
                { label: 'Evil JS Link', url: 'javascript:alert(1)' },
                { label: 'Evil Data Link', url: 'data:text/html,<h1>x</h1>' },
                { label: 'Valid Link', url: 'https://example.com/safe' },
              ],
              tags: ['<XSS>', 'Security'],
              showPromptComparison: true,
              promptComparison: {
                initialPrompt: 'Prompt <script>alert("xss")</script>',
                improvedPrompt: 'Prompt an toàn & "escaped"',
                aiOutput: 'Output <script>alert(1)</script>',
              },
            },
          ],
        };
      }
      if (sec.type === 'contact' && sec.conclusion) {
        return {
          ...sec,
          conclusion: {
            ...sec.conclusion,
            closingNote: 'Ghi chú <script>alert("xss")</script> an toàn.',
          },
        };
      }
      return sec;
    },
  );

  return BetaPortfolioDocumentSchema.parse({
    ...doc,
    base: {
      ...doc.base,
      seo: {
        ...doc.base.seo,
        title: 'XSS Test <script>alert("xss")</script>',
        description: 'Description <script>alert("xss")</script> & "special"',
      },
      sections: nextSections,
    },
  });
}

export function createImageSrcXssDoc(): BetaPortfolioDocument {
  const doc = createSampleBetaDoc({
    slug: 'xss-image-src-edge',
    betaArchetype: 'assignment-dossier',
  });

  const nextSections: PortfolioSection[] = doc.base.sections.map(
    (sec): PortfolioSection => {
      if (sec.type === 'hero') {
        return {
          ...sec,
          avatar: { ...sec.avatar, url: 'javascript:alert("avatar-xss")' },
        };
      }
      if (sec.type === 'projects') {
        return {
          ...sec,
          projects: sec.projects.slice(0, 1).map((proj) => ({
            ...proj,
            mediaType: 'image' as const,
            media: [
              {
                id: 'xss-media-1',
                url: 'javascript:alert("media-xss")',
                caption: 'Unsafe image src',
                sourceType: 'user-uploaded' as const,
              },
            ],
          })),
        };
      }
      return sec;
    },
  );

  return BetaPortfolioDocumentSchema.parse({
    ...doc,
    base: {
      ...doc.base,
      profileOwner: doc.base.profileOwner
        ? {
            ...doc.base.profileOwner,
            avatarUrl: 'javascript:alert("avatar-xss")',
          }
        : undefined,
      theme: {
        ...doc.base.theme,
        backgroundIllustration: {
          mode: 'custom',
          customUrl: 'javascript:alert("bg-xss")',
          opacity: 0.35,
        },
      },
      sections: nextSections,
    },
  });
}

/**
 * Seeds `portfolio_v2_beta_drafts_db` and `portfolio_v2_beta_active_draft`
 * directly in the browser context without touching main-app storage.
 */
export async function seedBetaDraftInBrowser(
  page: Page,
  doc: BetaPortfolioDocument,
  draftId = 'beta-seeded-draft-1',
  draftName?: string,
): Promise<string> {
  const validated = BetaPortfolioDocumentSchema.parse(doc);
  const nowIso = new Date().toISOString();

  await page.evaluate(
    async ({
      dbName,
      dbVersion,
      storeName,
      activeKey,
      selectedKey,
      record,
      archetype,
    }) => {
      window.localStorage.setItem(activeKey, record.id);
      window.localStorage.setItem(selectedKey, archetype);

      await new Promise<void>((resolve, reject) => {
        const openReq = indexedDB.open(dbName, dbVersion);
        openReq.onupgradeneeded = () => {
          const db = openReq.result;
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'id' });
          }
        };
        openReq.onsuccess = () => {
          const db = openReq.result;
          const tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).put(record);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error || new Error('Failed to seed beta draft'));
          };
        };
        openReq.onerror = () =>
          reject(openReq.error || new Error('Failed to open beta IDB'));
      });
    },
    {
      dbName: BETA_DB_NAME,
      dbVersion: BETA_DB_VERSION,
      storeName: BETA_STORE_NAME,
      activeKey: BETA_ACTIVE_DRAFT_KEY,
      selectedKey: BETA_SELECTED_TEMPLATE_KEY,
      archetype: validated.betaArchetype,
      record: {
        formatVersion: 1,
        id: draftId,
        name:
          draftName ||
          validated.base.profileOwner?.fullName ||
          validated.base.slug,
        status: 'draft',
        doc: validated,
        history: [],
        future: [],
        updatedAt: nowIso,
      },
    },
  );

  return draftId;
}
