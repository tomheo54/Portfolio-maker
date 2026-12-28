import { PortfolioDocumentSchema, type PortfolioDocument } from '@/schema/portfolio.schema';
import { sanitizeSlug } from '@/utils/slug';
import {
  toPortfolioSummary,
  type PortfolioSummary,
} from '@/services/storage/portfolio-summary';

interface R2ObjectBody {
  httpMetadata?: { contentType?: string };
  customMetadata?: Record<string, string>;
  text: () => Promise<string>;
  arrayBuffer: () => Promise<ArrayBuffer>;
}

interface R2ListedObject {
  key: string;
  size?: number;
  uploaded?: Date;
  customMetadata?: Record<string, string>;
}

interface R2ListResult {
  objects: R2ListedObject[];
  truncated: boolean;
  cursor?: string;
}

interface R2BucketBinding {
  get: (key: string) => Promise<R2ObjectBody | null>;
  put: (
    key: string,
    value: string | ArrayBuffer | ArrayBufferView,
    options?: {
      httpMetadata?: { contentType?: string };
      customMetadata?: Record<string, string>;
    },
  ) => Promise<unknown>;
  delete: (key: string) => Promise<void>;
  list: (options?: {
    prefix?: string;
    cursor?: string;
    include?: Array<'httpMetadata' | 'customMetadata'>;
  }) => Promise<R2ListResult>;
}

const R2_BINDING_NAME = 'DU_LIEU_KHACH_HANG';
const PORTFOLIO_PREFIX = 'portfolios/';
const PORTFOLIO_INDEX_KEY = 'portfolios-index.json';
const MAX_METADATA_FIELD_LENGTH = 180;

function trimMetadataValue(value: string): string {
  return value.trim().slice(0, MAX_METADATA_FIELD_LENGTH);
}

async function readPortfolioIndexMap(
  bucket: R2BucketBinding,
): Promise<Map<string, PortfolioSummary>> {
  const map = new Map<string, PortfolioSummary>();
  try {
    const object = await bucket.get(PORTFOLIO_INDEX_KEY);
    if (!object) return map;
    const raw: unknown = JSON.parse(await object.text());
    const items = Array.isArray(raw)
      ? raw
      : raw && typeof raw === 'object' && Array.isArray((raw as { portfolios?: unknown }).portfolios)
        ? (raw as { portfolios: unknown[] }).portfolios
        : [];
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Partial<PortfolioSummary>;
      const safeSlug = sanitizeSlug(String(entry.slug || ''));
      if (!safeSlug) continue;
      map.set(safeSlug, {
        slug: safeSlug,
        templateId: typeof entry.templateId === 'string' && entry.templateId.trim()
          ? entry.templateId.trim()
          : 'canva-editorial',
        fullName: typeof entry.fullName === 'string' && entry.fullName.trim()
          ? entry.fullName.trim()
          : safeSlug,
        title: typeof entry.title === 'string' && entry.title.trim()
          ? entry.title.trim()
          : safeSlug,
        ...(typeof entry.updatedAt === 'string' && entry.updatedAt
          ? { updatedAt: entry.updatedAt }
          : {}),
      });
    }
  } catch {
    return map;
  }
  return map;
}

async function writePortfolioIndexMap(
  bucket: R2BucketBinding,
  map: Map<string, PortfolioSummary>,
): Promise<void> {
  const portfolios = [...map.values()].sort((a, b) =>
    a.slug.localeCompare(b.slug),
  );
  await bucket.put(PORTFOLIO_INDEX_KEY, JSON.stringify({ portfolios }), {
    httpMetadata: { contentType: 'application/json; charset=utf-8' },
  });
}

const CLOUDFLARE_CONTEXT_SYMBOL = Symbol.for('__cloudflare-context__');

function isWorkerdRuntime(): boolean {
  return (
    typeof globalThis.navigator !== 'undefined' &&
    globalThis.navigator?.userAgent === 'Cloudflare-Workers'
  );
}

function getInjectedCloudflareEnv(): Record<string, unknown> | null {
  if (process.env.NODE_ENV === 'development') return null;
  const context = (globalThis as Record<PropertyKey, unknown>)[
    CLOUDFLARE_CONTEXT_SYMBOL
  ] as { env?: unknown } | undefined;
  if (!context || !context.env || typeof context.env !== 'object') {
    return null;
  }
  return context.env as Record<string, unknown>;
}

async function getCloudflareEnv(): Promise<Record<string, unknown> | null> {
  const injected = getInjectedCloudflareEnv();
  if (injected) return injected;
  if (!isWorkerdRuntime()) return null;
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const context = await getCloudflareContext({ async: true });
    return (context.env as Record<string, unknown>) ?? null;
  } catch {
    return null;
  }
}

export async function isCloudflareWorkerRuntime(): Promise<boolean> {
  const env = await getCloudflareEnv();
  return Boolean(env?.ASSETS);
}

async function getPortfolioBucket(): Promise<R2BucketBinding | null> {
  const env = await getCloudflareEnv();
  if (!env) return null;

  const binding = env[R2_BINDING_NAME];
  if (!binding || typeof binding !== 'object') return null;

  const candidate = binding as Partial<R2BucketBinding>;
  if (
    typeof candidate.get !== 'function' ||
    typeof candidate.put !== 'function' ||
    typeof candidate.delete !== 'function' ||
    typeof candidate.list !== 'function'
  ) {
    return null;
  }

  return candidate as R2BucketBinding;
}

export async function getPortfolioFromR2(
  slug: string,
): Promise<PortfolioDocument | null> {
  const bucket = await getPortfolioBucket();
  if (!bucket) return null;

  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) return null;

  try {
    const object = await bucket.get(`${PORTFOLIO_PREFIX}${safeSlug}.json`);
    if (!object) return null;
    const parsed: unknown = JSON.parse(await object.text());
    return PortfolioDocumentSchema.parse(parsed);
  } catch {
    return null;
  }
}

export async function savePortfolioToR2(
  document: PortfolioDocument,
): Promise<boolean> {
  const bucket = await getPortfolioBucket();
  if (!bucket) return false;

  const parsed = PortfolioDocumentSchema.parse(document);
  const safeSlug = sanitizeSlug(parsed.slug);
  if (!safeSlug) return false;

  const summary = toPortfolioSummary({ ...parsed, slug: safeSlug });
  await bucket.put(
    `${PORTFOLIO_PREFIX}${safeSlug}.json`,
    JSON.stringify({ ...parsed, slug: safeSlug }),
    {
      httpMetadata: { contentType: 'application/json; charset=utf-8' },
      customMetadata: {
        fullName: trimMetadataValue(summary.fullName),
        title: trimMetadataValue(summary.title),
        templateId: trimMetadataValue(summary.templateId),
      },
    },
  );
  try {
    const indexMap = await readPortfolioIndexMap(bucket);
    indexMap.set(safeSlug, {
      ...summary,
      updatedAt: new Date().toISOString(),
    });
    await writePortfolioIndexMap(bucket, indexMap);
  } catch {
    return true;
  }
  return true;
}

export async function deletePortfolioFromR2(slug: string): Promise<boolean> {
  const bucket = await getPortfolioBucket();
  if (!bucket) return false;

  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) return false;

  await bucket.delete(`${PORTFOLIO_PREFIX}${safeSlug}.json`);
  try {
    const indexMap = await readPortfolioIndexMap(bucket);
    if (indexMap.delete(safeSlug)) {
      await writePortfolioIndexMap(bucket, indexMap);
    }
  } catch {
    return true;
  }
  return true;
}

export async function listPortfolioSummariesFromR2(): Promise<PortfolioSummary[]> {
  const bucket = await getPortfolioBucket();
  if (!bucket) return [];

  const indexMap = await readPortfolioIndexMap(bucket);
  const bySlug = new Map<string, PortfolioSummary>();
  let cursor: string | undefined;

  do {
    const page = await bucket.list({
      prefix: PORTFOLIO_PREFIX,
      cursor,
      include: ['customMetadata'],
    });
    for (const object of page.objects) {
      if (!object.key.endsWith('.json')) continue;
      const rawSlug = object.key.slice(PORTFOLIO_PREFIX.length, -'.json'.length);
      if (!rawSlug || rawSlug.startsWith('_') || rawSlug.includes('/')) continue;
      const slug = sanitizeSlug(rawSlug);
      if (!slug) continue;

      const meta = object.customMetadata;
      const indexed = indexMap.get(slug);
      const uploadedAt =
        object.uploaded instanceof Date ? object.uploaded.toISOString() : undefined;

      if (meta && (meta.fullName || meta.title || meta.templateId)) {
        bySlug.set(slug, {
          slug,
          templateId: meta.templateId || indexed?.templateId || 'canva-editorial',
          fullName: meta.fullName || meta.title || indexed?.fullName || slug,
          title: meta.title || meta.fullName || indexed?.title || slug,
          ...(uploadedAt || indexed?.updatedAt
            ? { updatedAt: uploadedAt || indexed?.updatedAt }
            : {}),
        });
      } else if (indexed) {
        bySlug.set(slug, {
          ...indexed,
          ...(indexed.updatedAt || uploadedAt
            ? { updatedAt: indexed.updatedAt || uploadedAt }
            : {}),
        });
      } else {
        bySlug.set(slug, {
          slug,
          templateId: 'canva-editorial',
          fullName: slug,
          title: slug,
          ...(uploadedAt ? { updatedAt: uploadedAt } : {}),
        });
      }
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);

  return [...bySlug.values()].sort((a, b) =>
    a.fullName.localeCompare(b.fullName, 'vi'),
  );
}

export async function listPortfoliosFromR2(): Promise<PortfolioDocument[]> {
  const bucket = await getPortfolioBucket();
  if (!bucket) return [];

  const documents: PortfolioDocument[] = [];
  let cursor: string | undefined;

  do {
    const page = await bucket.list({ prefix: PORTFOLIO_PREFIX, cursor });
    const pageDocuments = await Promise.all(
      page.objects.map(async ({ key }) => {
        try {
          const object = await bucket.get(key);
          if (!object) return null;
          const parsed: unknown = JSON.parse(await object.text());
          return PortfolioDocumentSchema.parse(parsed);
        } catch {
          return null;
        }
      }),
    );
    documents.push(
      ...pageDocuments.filter(
        (document): document is PortfolioDocument => document !== null,
      ),
    );
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);

  return documents;
}

export async function saveMediaToR2(
  key: string,
  body: ArrayBuffer | ArrayBufferView | string,
  contentType: string,
): Promise<boolean> {
  const bucket = await getPortfolioBucket();
  if (!bucket) return false;

  const normalizedKey = key.replace(/^\/+/, '').replace(/\\/g, '/');
  if (!normalizedKey || normalizedKey.split('/').includes('..')) return false;

  await bucket.put(normalizedKey, body, {
    httpMetadata: { contentType },
  });
  return true;
}

export async function getMediaFromR2(
  key: string,
): Promise<{ body: ArrayBuffer; contentType: string } | null> {
  const bucket = await getPortfolioBucket();
  if (!bucket) return null;

  const normalizedKey = key.replace(/^\/+/, '').replace(/\\/g, '/');
  if (!normalizedKey || normalizedKey.split('/').includes('..')) return null;

  try {
    const object = await bucket.get(normalizedKey);
    if (!object) return null;
    return {
      body: await object.arrayBuffer(),
      contentType: object.httpMetadata?.contentType || 'application/octet-stream',
    };
  } catch {
    return null;
  }
}
