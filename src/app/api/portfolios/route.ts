import { NextRequest, NextResponse } from 'next/server';
import { privateApiUnavailableResponse } from '@/services/deployment/private-api-guard';
import { PortfolioDocumentSchema } from '@/schema/portfolio.schema';
import {
  deletePortfolioDocument,
  getPortfolioBySlug,
  listSavedPortfolios,
  listSavedPortfolioSummaries,
  savePortfolioDocument,
} from '@/services/export/portfolio-repository';
import {
  deletePortfolioFromCloud,
  savePortfolioToCloud,
  getPortfolioFromCloud,
  listPortfoliosFromCloud,
  listPortfolioSummariesFromCloud,
} from '@/services/storage/cloud-storage';
import { isCloudflareWorkerRuntime } from '@/services/storage/r2-portfolio-storage';
import { sanitizeSlug } from '@/utils/slug';

export async function GET(req: NextRequest) {
  const unavailable = await privateApiUnavailableResponse('/api/portfolios');
  if (unavailable) return unavailable;

  const slug = req.nextUrl.searchParams.get('slug');
  const isCloudflare = await isCloudflareWorkerRuntime();
  if (slug) {
    let found = isCloudflare ? await getPortfolioFromCloud(slug) : getPortfolioBySlug(slug);
    if (!found && !isCloudflare) {
      found = await getPortfolioFromCloud(slug);
    }
    if (!found) {
      return NextResponse.json({ error: 'Portfolio not found' }, { status: 404 });
    }
    return NextResponse.json(found);
  }
  try {
    const includeFull = req.nextUrl.searchParams.get('full') === '1';
    if (includeFull) {
      const fromCloud = await listPortfoliosFromCloud();
      if (isCloudflare) return NextResponse.json({ portfolios: fromCloud });
      const bySlug = new Map(
        listSavedPortfolios().map((document) => [document.slug, document]),
      );
      for (const document of fromCloud) bySlug.set(document.slug, document);
      return NextResponse.json({ portfolios: [...bySlug.values()] });
    }

    const fromCloud = await listPortfolioSummariesFromCloud();
    if (isCloudflare) return NextResponse.json({ portfolios: fromCloud });
    const bySlug = new Map(
      listSavedPortfolioSummaries().map((summary) => [summary.slug, summary]),
    );
    for (const summary of fromCloud) bySlug.set(summary.slug, summary);
    const portfolios = [...bySlug.values()].sort((a, b) =>
      a.fullName.localeCompare(b.fullName, 'vi'),
    );
    return NextResponse.json({ portfolios });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Không tải được danh sách portfolio từ server.',
      },
      { status: 503 },
    );
  }
}

export async function POST(req: NextRequest) {
  const unavailable = await privateApiUnavailableResponse('/api/portfolios');
  if (unavailable) return unavailable;

  const isCloudflare = await isCloudflareWorkerRuntime();
  try {
    const body = await req.json();
    const doc = PortfolioDocumentSchema.parse(body);
    const saved = savePortfolioDocument(doc);
    const persisted = await savePortfolioToCloud(saved.slug, saved).catch(() => false);
    if (isCloudflare && !persisted) {
      return NextResponse.json(
        { error: 'Không thể lưu portfolio vào R2. Kiểm tra binding DU_LIEU_KHACH_HANG.' },
        { status: 503 },
      );
    }
    return NextResponse.json({ ok: true, portfolio: saved });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Invalid portfolio document',
      },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const unavailable = await privateApiUnavailableResponse('/api/portfolios');
  if (unavailable) return unavailable;

  const isCloudflare = await isCloudflareWorkerRuntime();
  const slug = sanitizeSlug(req.nextUrl.searchParams.get('slug') || '');
  if (!slug) {
    return NextResponse.json({ error: 'Missing portfolio slug' }, { status: 400 });
  }

  await deletePortfolioDocument(slug);
  const persisted = await deletePortfolioFromCloud(slug).catch(() => false);
  if (isCloudflare && !persisted) {
    return NextResponse.json(
      { error: 'Không thể xóa portfolio khỏi R2. Kiểm tra binding DU_LIEU_KHACH_HANG.' },
      { status: 503 },
    );
  }

  return NextResponse.json({ ok: true, slug });
}
