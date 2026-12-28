import { Redis } from '@upstash/redis';
import type { PortfolioDocument } from '@/schema/portfolio.schema';
import {
  deletePortfolioFromR2,
  getPortfolioFromR2,
  listPortfoliosFromR2,
  listPortfolioSummariesFromR2,
  savePortfolioToR2,
  isCloudflareWorkerRuntime,
} from '@/services/storage/r2-portfolio-storage';
import {
  toPortfolioSummary,
  type PortfolioSummary,
} from '@/services/storage/portfolio-summary';

function getRedisClient(): Redis | null {
  // Ưu tiên Vercel KV env vars hoặc Upstash Redis env vars
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    try {
      return new Redis({ url, token });
    } catch {
      return null;
    }
  }
  return null;
}

export async function savePortfolioToCloud(
  slug: string,
  doc: PortfolioDocument
): Promise<boolean> {
  let saved = await savePortfolioToR2(doc).catch(() => false);
  if (await isCloudflareWorkerRuntime()) return saved;

  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.set(`portfolio:${slug}`, JSON.stringify(doc));
      saved = true;
    } catch (err) {
      console.error('Failed to save portfolio to cloud KV:', err);
    }
  }
  return saved;
}

export async function getPortfolioFromCloud(
  slug: string
): Promise<PortfolioDocument | null> {
  const fromR2 = await getPortfolioFromR2(slug);
  if (fromR2 || await isCloudflareWorkerRuntime()) return fromR2;

  const redis = getRedisClient();
  if (!redis) return null;

  try {
    const data = await redis.get(`portfolio:${slug}`);
    if (!data) return null;
    if (typeof data === 'string') {
      return JSON.parse(data);
    }
    return data as PortfolioDocument;
  } catch (err) {
    console.error('Failed to get portfolio from cloud KV:', err);
    return null;
  }
}

export async function listPortfolioSummariesFromCloud(): Promise<PortfolioSummary[]> {
  if (await isCloudflareWorkerRuntime()) {
    return listPortfolioSummariesFromR2();
  }

  const fromR2 = await listPortfolioSummariesFromR2().catch(() => []);
  const redis = getRedisClient();
  if (!redis) return fromR2;

  try {
    const keys = await redis.keys('portfolio:*');
    const bySlug = new Map(fromR2.map((summary) => [summary.slug, summary]));
    for (const key of keys) {
      const data = await redis.get<PortfolioDocument | string>(key);
      if (!data) continue;
      const doc = typeof data === 'string' ? (JSON.parse(data) as PortfolioDocument) : data;
      const summary = toPortfolioSummary(doc);
      if (summary.slug) bySlug.set(summary.slug, summary);
    }
    return [...bySlug.values()].sort((a, b) =>
      a.fullName.localeCompare(b.fullName, 'vi'),
    );
  } catch (err) {
    console.error('Failed to list portfolio summaries from cloud KV:', err);
    return fromR2;
  }
}

export async function listPortfoliosFromCloud(): Promise<PortfolioDocument[]> {
  const fromR2 = await listPortfoliosFromR2().catch(() => []);
  if (await isCloudflareWorkerRuntime()) return fromR2;

  const redis = getRedisClient();
  if (!redis) return fromR2;

  try {
    const keys = await redis.keys('portfolio:*');
    const fromRedis = await Promise.all(
      keys.map(async (key) => {
        const data = await redis.get<PortfolioDocument | string>(key);
        if (!data) return null;
        return typeof data === 'string' ? JSON.parse(data) as PortfolioDocument : data;
      }),
    );
    const bySlug = new Map(fromR2.map((document) => [document.slug, document]));
    for (const document of fromRedis) {
      if (document) bySlug.set(document.slug, document);
    }
    return [...bySlug.values()];
  } catch (err) {
    console.error('Failed to list portfolios from cloud KV:', err);
    return fromR2;
  }
}

export async function deletePortfolioFromCloud(slug: string): Promise<boolean> {
  const deletedFromR2 = await deletePortfolioFromR2(slug).catch(() => false);
  if (await isCloudflareWorkerRuntime()) return deletedFromR2;

  const redis = getRedisClient();
  if (!redis) return deletedFromR2;

  try {
    await redis.del(`portfolio:${slug}`);
    return true;
  } catch (err) {
    console.error('Failed to delete portfolio from cloud KV:', err);
    return deletedFromR2;
  }
}
