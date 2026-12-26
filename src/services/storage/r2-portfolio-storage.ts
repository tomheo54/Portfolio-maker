import { PortfolioDocumentSchema, type PortfolioDocument } from '@/schema/portfolio.schema';
import { sanitizeSlug } from '@/utils/slug';

interface R2ObjectBody {
  httpMetadata?: { contentType?: string };
  text: () => Promise<string>;
  arrayBuffer: () => Promise<ArrayBuffer>;
}

interface R2ListedObject {
  key: string;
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
    options?: { httpMetadata?: { contentType?: string } },
  ) => Promise<unknown>;
  delete: (key: string) => Promise<void>;
  list: (options?: { prefix?: string; cursor?: string }) => Promise<R2ListResult>;
}

const R2_BINDING_NAME = 'DU_LIEU_KHACH_HANG';
const PORTFOLIO_PREFIX = 'portfolios/';

export async function isCloudflareWorkerRuntime(): Promise<boolean> {
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const context = await getCloudflareContext({ async: true });
    return Boolean((context.env as Record<string, unknown>).ASSETS);
  } catch {
    return false;
  }
}

async function getPortfolioBucket(): Promise<R2BucketBinding | null> {
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const context = await getCloudflareContext({ async: true });
    const binding = (context.env as Record<string, unknown>)[R2_BINDING_NAME];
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
  } catch {
    return null;
  }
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

  await bucket.put(
    `${PORTFOLIO_PREFIX}${safeSlug}.json`,
    JSON.stringify({ ...parsed, slug: safeSlug }),
    { httpMetadata: { contentType: 'application/json; charset=utf-8' } },
  );
  return true;
}

export async function deletePortfolioFromR2(slug: string): Promise<boolean> {
  const bucket = await getPortfolioBucket();
  if (!bucket) return false;

  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) return false;

  await bucket.delete(`${PORTFOLIO_PREFIX}${safeSlug}.json`);
  return true;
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
