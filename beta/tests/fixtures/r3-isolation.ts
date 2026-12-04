import { expect, type Page, type Route } from '@playwright/test';
import {
  RawDocxExtractionResultSchema,
  SummarizeAssignmentsResponseSchema,
  type RawDocxExtractionResult,
  type SummarizeAssignmentsResponse,
} from '@/schema/docx-ingestion.schema';
import {
  BETA_ACTIVE_DRAFT_KEY,
  BETA_DB_NAME,
  BETA_SELECTED_TEMPLATE_KEY,
} from '@beta/core/storage';
import { TINY_SVG_DATA_URL } from './sample-docs';

export interface R3WriteGuardTracker {
  mutatingApiCalls: Array<{ method: string; url: string }>;
  assertZeroUnstubbedWrites: () => void;
}

const MAIN_APP_IDB_NAMES = [
  'portfolio-studio-drafts',
  'portfolio-studio-image-library',
] as const;

const MAIN_APP_LS_KEYS = [
  'portfolio-studio-active-draft',
  'portfolio-studio-drafts',
  'portfolio-studio-image-library',
] as const;

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const LOCAL_OR_OFFLINE_HOSTS = new Set([
  '127.0.0.1',
  'localhost',
  '::1',
  '[::1]',
  'beta-offline.internal',
]);

const KNOWN_OFFLINE_EXTERNAL_STUB_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'youtu.be',
  'vimeo.com',
  'player.vimeo.com',
  'drive.google.com',
  'www.loom.com',
  'example.com',
]);

const TRANSPARENT_PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

const externalStubbedPages = new WeakSet<Page>();

export function isExternalHttpUrl(rawUrl: string): boolean {
  if (!/^https?:\/\//i.test(rawUrl)) {
    return false;
  }
  try {
    const hostname = new URL(rawUrl).hostname.toLowerCase();
    return !LOCAL_OR_OFFLINE_HOSTS.has(hostname);
  } catch {
    return false;
  }
}

export function isKnownOfflineExternalStubUrl(rawUrl: string): boolean {
  if (!/^https?:\/\//i.test(rawUrl)) {
    return false;
  }
  try {
    const hostname = new URL(rawUrl).hostname.toLowerCase();
    return KNOWN_OFFLINE_EXTERNAL_STUB_HOSTS.has(hostname);
  } catch {
    return false;
  }
}

export async function fulfillExternalUrlStub(route: Route): Promise<void> {
  const req = route.request();
  const resourceType = req.resourceType();
  let pathname = '';
  try {
    pathname = new URL(req.url()).pathname.toLowerCase();
  } catch {
    pathname = req.url().toLowerCase();
  }

  const headers = { 'access-control-allow-origin': '*' };

  if (resourceType === 'document') {
    await route.fulfill({
      status: 200,
      headers,
      contentType: 'text/html; charset=utf-8',
      body: '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Offline Stub</title></head><body><div>Offline embed stub</div></body></html>',
    });
    return;
  }

  if (resourceType === 'stylesheet' || pathname.endsWith('.css')) {
    await route.fulfill({
      status: 200,
      headers,
      contentType: 'text/css; charset=utf-8',
      body: '',
    });
    return;
  }

  if (resourceType === 'font' || /\.(woff2?|ttf|otf|eot)$/i.test(pathname)) {
    await route.fulfill({
      status: 200,
      headers,
      contentType: 'font/woff2',
      body: Buffer.alloc(0),
    });
    return;
  }

  if (
    resourceType === 'image' ||
    /\.(svg|png|jpe?g|webp|gif|ico)$/i.test(pathname)
  ) {
    if (pathname.endsWith('.svg')) {
      await route.fulfill({
        status: 200,
        headers,
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
      });
      return;
    }
    await route.fulfill({
      status: 200,
      headers,
      contentType: 'image/png',
      body: TRANSPARENT_PNG_1X1,
    });
    return;
  }

  if (
    resourceType === 'media' ||
    /\.(mp4|webm|ogg|mov|m4v)$/i.test(pathname)
  ) {
    const contentType = pathname.endsWith('.webm')
      ? 'video/webm'
      : pathname.endsWith('.ogg')
        ? 'video/ogg'
        : pathname.endsWith('.mov')
          ? 'video/quicktime'
          : 'video/mp4';
    await route.fulfill({
      status: 200,
      headers,
      contentType,
      body: Buffer.alloc(0),
    });
    return;
  }

  if (resourceType === 'script' || pathname.endsWith('.js')) {
    await route.fulfill({
      status: 200,
      headers,
      contentType: 'application/javascript; charset=utf-8',
      body: '',
    });
    return;
  }

  await route.fulfill({
    status: 200,
    headers,
    contentType: 'application/json; charset=utf-8',
    body: '{}',
  });
}

export async function installOfflineExternalStubs(page: Page): Promise<void> {
  if (externalStubbedPages.has(page)) {
    return;
  }
  externalStubbedPages.add(page);
  await page.route(
    (url) => isKnownOfflineExternalStubUrl(url.href),
    fulfillExternalUrlStub,
  );
}

/**
 * R3-SAFE-01: Blocks/aborts any unstubbed mutating call to `/api/portfolios*`,
 * `/api/docx-ingest*`, `/api/ai/**`, or `/api/batch*` so disk directories
 * (`data/portfolios/`, `public/uploads/`) stay 100% untouched.
 */
export async function installR3WriteGuard(
  page: Page,
  options?: {
    allowMockedRoutes?: boolean;
  },
): Promise<R3WriteGuardTracker> {
  void options;
  await installOfflineExternalStubs(page);

  const mutatingApiCalls: Array<{ method: string; url: string }> = [];

  const handleProtectedRoute = async (route: Route) => {
    const req = route.request();
    const method = req.method().toUpperCase();
    const url = req.url();

    if (MUTATING_METHODS.has(method)) {
      mutatingApiCalls.push({ method, url });
      await route.abort('blockedbyclient');
      return;
    }

    if (url.includes('/api/portfolios') && method === 'GET') {
      await route.continue();
      return;
    }

    await route.continue();
  };

  await page.route('**/api/portfolios*', handleProtectedRoute);
  await page.route('**/api/batch*', handleProtectedRoute);
  await page.route('**/api/docx-files*', handleProtectedRoute);
  await page.route('**/api/export*', handleProtectedRoute);
  await page.route('**/api/docx-ingest*', handleProtectedRoute);
  await page.route('**/api/ai/**', handleProtectedRoute);

  return {
    mutatingApiCalls,
    assertZeroUnstubbedWrites: () => {
      expect(
        mutatingApiCalls,
        `Unexpected mutating API writes detected: ${JSON.stringify(mutatingApiCalls)}`,
      ).toEqual([]);
    },
  };
}

export interface MockDocxAndAiOptions {
  singleModeExtraction?: RawDocxExtractionResult;
  multipleModeExtractions?: RawDocxExtractionResult[];
  summarizeOverride?: (
    body: Record<string, unknown>,
  ) => SummarizeAssignmentsResponse;
}

export function buildDefaultSingleExtraction(): RawDocxExtractionResult {
  return RawDocxExtractionResultSchema.parse({
    fileName: 'INF2501_TongHop_3Bai.docx',
    rawText:
      'Bài 1: Quản lý tệp tin số\nBài 2: Đánh giá nguồn học liệu CRAAP\nBài 3: Thiết kế Prompt AI có kiểm chứng',
    htmlPreview:
      '<h2>Bài 1: Quản lý tệp tin số</h2><p>Chuẩn hóa cấu trúc thư mục.</p>',
    extractedImages: [
      {
        id: 'docx-img-1',
        savedUrl: TINY_SVG_DATA_URL,
        mimeType: 'image/svg+xml',
        originalName: 'so-do-thu-muc.svg',
        surroundingTextContext: 'Sơ đồ thư mục học tập INF2501',
        assignmentIndexHint: 0,
      },
    ],
    detectedAssignments: [
      {
        index: 0,
        sourceDocxFileName: 'INF2501_TongHop_3Bai.docx',
        rawHeading: 'Bài 1: Quản lý tệp tin số và lưu trữ đám mây',
        rawText:
          'Xây dựng cây thư mục 3 cấp cho học phần và quy ước đặt tên tệp không dấu.',
        htmlSegment: '<p>Xây dựng cây thư mục 3 cấp.</p>',
        imageIds: ['docx-img-1'],
      },
      {
        index: 1,
        sourceDocxFileName: 'INF2501_TongHop_3Bai.docx',
        rawHeading: 'Bài 2: Đánh giá độ tin cậy nguồn học thuật (CRAAP)',
        rawText:
          'Phân tích 5 tiêu chí CRAAP trên bài báo khoa học về AI trong giáo dục.',
        htmlSegment: '<p>Phân tích 5 tiêu chí CRAAP.</p>',
        imageIds: [],
      },
      {
        index: 2,
        sourceDocxFileName: 'INF2501_TongHop_3Bai.docx',
        rawHeading: 'Bài 3: Thiết kế Prompt AI đa tầng có kiểm chứng',
        rawText:
          'So sánh prompt sơ khai và prompt có Role-Context-Constraint khi soạn báo cáo.',
        htmlSegment: '<p>So sánh prompt AI.</p>',
        imageIds: [],
      },
    ],
  });
}

export function buildDefaultMultipleExtractions(): RawDocxExtractionResult[] {
  return [
    RawDocxExtractionResultSchema.parse({
      fileName: 'Bai_01_Ho_So_Thuc_Hanh.docx',
      rawText: 'Bài 1: Hồ sơ thực hành chuẩn GMP/GSP trong bảo quản thuốc.',
      htmlPreview: '<p>Hồ sơ thực hành chuẩn GMP/GSP.</p>',
      extractedImages: [
        {
          id: 'multi-img-1',
          savedUrl: TINY_SVG_DATA_URL,
          mimeType: 'image/svg+xml',
          originalName: 'quy-trinh-gmp.svg',
          surroundingTextContext: 'Quy trình kiểm soát nhiệt độ bảo quản',
          assignmentIndexHint: 0,
        },
      ],
      detectedAssignments: [
        {
          index: 0,
          sourceDocxFileName: 'Bai_01_Ho_So_Thuc_Hanh.docx',
          rawHeading: 'Bài 1: Hồ sơ thực hành GMP/GSP',
          rawText:
            'Ghi nhận quy trình kiểm tra nhiệt độ và độ ẩm kho dược chuẩn GSP.',
          htmlSegment: '<p>Quy trình kho dược chuẩn GSP.</p>',
          imageIds: ['multi-img-1'],
        },
      ],
    }),
    RawDocxExtractionResultSchema.parse({
      fileName: 'Bai_02_Phan_Tich_Ca_Lam_Sang.docx',
      rawText: 'Bài 2: Phân tích tương tác thuốc trên ca lâm sàng.',
      htmlPreview: '<p>Phân tích tương tác thuốc.</p>',
      extractedImages: [],
      detectedAssignments: [
        {
          index: 0,
          sourceDocxFileName: 'Bai_02_Phan_Tich_Ca_Lam_Sang.docx',
          rawHeading: 'Bài 2: Phân tích tương tác thuốc lâm sàng',
          rawText:
            'Đối chiếu liều dùng và cảnh báo tương tác thuốc bằng cơ sở dữ liệu dược điển.',
          htmlSegment: '<p>Đối chiếu liều dùng thuốc.</p>',
          imageIds: [],
        },
      ],
    }),
  ];
}

export function buildMockSummaryFromRequest(
  body: Record<string, unknown>,
): SummarizeAssignmentsResponse {
  const rawExtractions = Array.isArray(body.extractions)
    ? (body.extractions as RawDocxExtractionResult[])
    : [buildDefaultSingleExtraction()];
  const profile = (body.studentProfile ?? {}) as {
    fullName?: string;
    roleTitle?: string;
  };

  const projects: SummarizeAssignmentsResponse['projects'] = [];
  let idxCounter = 0;

  for (const extraction of rawExtractions) {
    for (const item of extraction.detectedAssignments) {
      idxCounter += 1;
      const matchedImgs = extraction.extractedImages.filter((img) =>
        item.imageIds.includes(img.id),
      );
      projects.push({
        id: `mock-proj-${idxCounter}`,
        slug: `mock-proj-${idxCounter}`,
        title: item.rawHeading,
        category: 'Bài tập thực hành',
        sourceDocxFileName: item.sourceDocxFileName,
        assignmentBrief: `Mục tiêu học tập rút trích từ ${item.sourceDocxFileName}`,
        summary: item.rawText,
        keyTakeaways: [
          `Tổng hợp trọng tâm cho ${item.rawHeading}`,
          'Kiểm chứng thông tin và định dạng học thuật chuẩn',
        ],
        metrics: [{ label: 'Tiến độ', value: '100%' }],
        media: matchedImgs.map((img) => ({
          id: img.id,
          url: img.savedUrl,
          caption: img.surroundingTextContext || img.originalName,
          sourceType: 'docx-extracted' as const,
          originalDocxMediaName: img.originalName,
        })),
        suggestedAiImagePrompt: `Academic illustration for ${item.rawHeading}`,
        preferredImageStyle: 'canva-pastel-graphic',
        links: [],
        tags: ['DOCX', 'Assignment'],
        takeawayBulletShape: 'none',
        mediaType: 'image',
        showPromptComparison: idxCounter === 3,
        ...(idxCounter === 3
          ? {
              promptComparison: {
                initialPrompt: 'Viết báo cáo về chủ đề này.',
                improvedPrompt:
                  'Đóng vai sinh viên nghiên cứu, trình bày 3 luận điểm có dẫn chứng.',
                aiOutput: 'Dàn ý 3 phần kèm tiêu chí kiểm chứng.',
              },
            }
          : {}),
      });
    }
  }

  return SummarizeAssignmentsResponseSchema.parse({
    fullName: profile.fullName || 'Lê Minh Anh',
    roleTitle: profile.roleTitle || 'Sinh viên • Hồ sơ Bài tập v2',
    shortBio:
      'Hồ sơ tổng hợp các bài tập thực hành được nạp không phá hủy từ tài liệu DOCX.',
    biography:
      'Tập hợp sản phẩm học tập cá nhân kèm minh chứng trực quan và phản tư đạo đức AI.',
    quickTags: ['INF2501', 'DOCX Intake', 'Portfolio v2'],
    highlights: [
      { label: 'Số bài tập', value: `${projects.length} bài` },
      { label: 'Nguồn nạp', value: `${rawExtractions.length} tệp .docx` },
    ],
    skills: [
      {
        name: 'Năng lực số & Học thuật',
        skills: [
          { name: 'Quản lý tài liệu DOCX', level: 92 },
          { name: 'Thiết kế Prompt AI', level: 88 },
        ],
      },
    ],
    projects,
    stats: {
      totalFiles: rawExtractions.length,
      totalAssignments: projects.length,
      docxImagesFound: rawExtractions.reduce(
        (acc, ext) => acc + ext.extractedImages.length,
        0,
      ),
      aiImagesGenerated: 0,
    },
  });
}

/**
 * Installs Zod-validated in-memory mocks for `/api/docx-ingest`, `/api/ai/summarize`,
 * `/api/ai/generate-image`, and write guards for `/api/portfolios*` & `/api/batch*`.
 */
export async function mockDocxAndAiRoutes(
  page: Page,
  options?: MockDocxAndAiOptions,
): Promise<R3WriteGuardTracker> {
  const tracker = await installR3WriteGuard(page, { allowMockedRoutes: true });

  await page.route('**/api/docx-ingest*', async (route) => {
    const url = new URL(route.request().url());
    const assignmentMode = url.searchParams.get('assignmentMode') || 'bai-headings';
    const extractions =
      assignmentMode === 'whole-file'
        ? (options?.multipleModeExtractions ?? buildDefaultMultipleExtractions())
        : [options?.singleModeExtraction ?? buildDefaultSingleExtraction()];

    await route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify({ extractions }),
    });
  });

  await page.route('**/api/ai/summarize*', async (route) => {
    let body: Record<string, unknown> = {};
    try {
      body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>;
    } catch {
      body = {};
    }
    const response = options?.summarizeOverride
      ? SummarizeAssignmentsResponseSchema.parse(options.summarizeOverride(body))
      : buildMockSummaryFromRequest(body);

    await route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify(response),
    });
  });

  await page.route('**/api/ai/generate-image*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify({
        url: TINY_SVG_DATA_URL,
        sourceType: 'ai-generated',
      }),
    });
  });

  return tracker;
}

/**
 * R3-SAFE-02: Asserts all browser persistence stays isolated in `portfolio_v2_beta_*`
 * and never creates/mutates main-app `portfolio-studio-*` storage keys or IDB stores.
 */
export async function assertBetaStorageIsolated(page: Page): Promise<{
  betaDatabases: string[];
  betaLocalStorageKeys: string[];
}> {
  const storageSnapshot = await page.evaluate(async () => {
    const lsKeys = Object.keys(window.localStorage);
    const idbList =
      typeof indexedDB !== 'undefined' && typeof indexedDB.databases === 'function'
        ? (await indexedDB.databases())
            .map((db) => db.name || '')
            .filter(Boolean)
        : [];
    return { lsKeys, idbList };
  });

  for (const mainDb of MAIN_APP_IDB_NAMES) {
    expect(storageSnapshot.idbList).not.toContain(mainDb);
  }
  for (const mainKey of MAIN_APP_LS_KEYS) {
    expect(storageSnapshot.lsKeys).not.toContain(mainKey);
  }

  const betaLocalStorageKeys = storageSnapshot.lsKeys.filter((k) =>
    k.startsWith('portfolio_v2_beta_'),
  );
  const betaDatabases = storageSnapshot.idbList.filter(
    (name) => name === BETA_DB_NAME,
  );

  return { betaDatabases, betaLocalStorageKeys };
}

/**
 * Clears only `portfolio_v2_beta_*` IndexedDB and localStorage entries.
 */
export async function clearBetaStorage(page: Page): Promise<void> {
  await page.evaluate(
    async ({ dbName, activeKey, selectedKey }) => {
      window.localStorage.removeItem(activeKey);
      window.localStorage.removeItem(selectedKey);
      for (const key of Object.keys(window.localStorage)) {
        if (key.startsWith('portfolio_v2_beta_')) {
          window.localStorage.removeItem(key);
        }
      }
      if (typeof indexedDB !== 'undefined') {
        await new Promise<void>((resolve) => {
          const req = indexedDB.deleteDatabase(dbName);
          req.onsuccess = () => resolve();
          req.onerror = () => resolve();
          req.onblocked = () => resolve();
        });
      }
    },
    {
      dbName: BETA_DB_NAME,
      activeKey: BETA_ACTIVE_DRAFT_KEY,
      selectedKey: BETA_SELECTED_TEMPLATE_KEY,
    },
  );
}

export function attachErrorListeners(page: Page): {
  consoleErrors: string[];
  pageErrors: string[];
} {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  return { consoleErrors, pageErrors };
}

export async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
}
