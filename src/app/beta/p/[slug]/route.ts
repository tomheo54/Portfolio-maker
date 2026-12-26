import { NextResponse } from 'next/server';
import {
  BETA_PUBLISHED_SITE_CSP,
  readPublishedBetaFile,
} from '@beta/core/local-publish';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const file = await readPublishedBetaFile(slug, 'index.html');
  if (!file) return new NextResponse('Không tìm thấy website Publish.', { status: 404 });

  const html = new TextDecoder().decode(file.contents);
  const withBasePath = html.replace(
    /<head(?:\s[^>]*)?>/i,
    (head) => `${head}\n  <base href="/beta/p/${slug}/">`,
  );
  return new NextResponse(withBasePath, {
    headers: {
      'Content-Type': file.contentType,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': BETA_PUBLISHED_SITE_CSP,
    },
  });
}
