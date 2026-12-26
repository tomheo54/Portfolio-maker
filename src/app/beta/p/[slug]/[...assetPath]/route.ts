import { NextResponse } from 'next/server';
import {
  BETA_PUBLISHED_SITE_CSP,
  readPublishedBetaFile,
} from '@beta/core/local-publish';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; assetPath: string[] }> },
) {
  const { slug, assetPath } = await params;
  const file = await readPublishedBetaFile(
    slug,
    assetPath.join('/'),
  );
  if (!file) return new NextResponse('Không tìm thấy tệp website.', { status: 404 });

  const body = new ArrayBuffer(file.contents.byteLength);
  new Uint8Array(body).set(file.contents);
  return new NextResponse(body, {
    headers: {
      'Content-Type': file.contentType,
      'X-Content-Type-Options': 'nosniff',
      ...(file.contentType.startsWith('text/html')
        ? { 'Content-Security-Policy': BETA_PUBLISHED_SITE_CSP }
        : {}),
    },
  });
}
