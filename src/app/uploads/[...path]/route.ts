import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getMediaFromR2, isCloudflareWorkerRuntime } from '@/services/storage/r2-portfolio-storage';

const CONTENT_TYPES: Record<string, string> = {
  avif: 'image/avif',
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  webp: 'image/webp',
};

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await params;
  const key = segments.join('/');
  const extension = key.split('.').pop()?.toLowerCase() || '';
  const contentType = CONTENT_TYPES[extension] || 'application/octet-stream';

  const r2File = await getMediaFromR2(`uploads/${key}`);
  if (r2File) {
    return new Response(r2File.body, {
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Type': r2File.contentType || contentType,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  if (await isCloudflareWorkerRuntime()) {
    return new Response('Not found', { status: 404 });
  }

  const safePath = path.normalize(key).replace(/^([.][.][/\\])+/, '');
  const uploadsDirectory = path.resolve(process.cwd(), 'public', 'uploads');
  const localPath = path.resolve(uploadsDirectory, safePath);
  if (!localPath.startsWith(`${uploadsDirectory}${path.sep}`)) {
    return new Response('Not found', { status: 404 });
  }

  try {
    const body = await readFile(localPath);
    return new Response(body, {
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Type': contentType,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
