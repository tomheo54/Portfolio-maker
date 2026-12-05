import { NextRequest, NextResponse } from 'next/server';
import {
  BetaLocalPublishError,
  isValidPublishedSlug,
  publishBetaWebsite,
} from '@beta/core/local-publish';

const MAX_ARCHIVE_BYTES = 50 * 1024 * 1024;
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);

function isSameOriginLocalRequest(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin || !host) return false;
  try {
    const originUrl = new URL(origin);
    const hostname = originUrl.hostname.replace(/^\[|\]$/g, '');
    return LOCAL_HOSTNAMES.has(hostname) && originUrl.host === host;
  } catch {
    return false;
  }
}

async function readArchive(request: Request): Promise<Uint8Array> {
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_ARCHIVE_BYTES) {
        await reader.cancel();
        throw new BetaLocalPublishError(
          'Gói website vượt quá giới hạn dung lượng.',
          413,
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const archive = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    archive.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return archive;
}

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Không tìm thấy API.' }, { status: 404 });
  }
  if (!isSameOriginLocalRequest(request)) {
    return NextResponse.json(
      { error: 'Chỉ cho phép Publish từ Studio trên máy cục bộ.' },
      { status: 403 },
    );
  }

  const slug = request.nextUrl.searchParams.get('slug');
  if (!isValidPublishedSlug(slug)) {
    return NextResponse.json(
      { error: 'Tên đường dẫn không hợp lệ.' },
      { status: 400 },
    );
  }
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/zip') {
    return NextResponse.json(
      { error: 'Gói Publish phải ở định dạng ZIP.' },
      { status: 415 },
    );
  }

  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_ARCHIVE_BYTES) {
    return NextResponse.json(
      { error: 'Gói website vượt quá giới hạn dung lượng.' },
      { status: 413 },
    );
  }

  try {
    const archive = await readArchive(request);
    await publishBetaWebsite(slug, archive);
    return NextResponse.json(
      { slug, previewUrl: `/beta/p/${slug}` },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof BetaLocalPublishError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Beta local publish failed:', error);
    return NextResponse.json(
      { error: 'Không thể lưu website Publish vào máy này.' },
      { status: 500 },
    );
  }
}
