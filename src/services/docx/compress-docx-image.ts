import { isCloudflareWorkerRuntime } from '@/services/storage/r2-portfolio-storage';

const SKIP_COMPRESS_MIMES = new Set(['image/svg+xml', 'image/gif']);
const MIN_COMPRESS_BYTES = 64 * 1024;
const MAX_IMAGE_DIMENSION = 1280;
const WEBP_QUALITY = 75;

type SharpInstance = {
  rotate: () => SharpInstance;
  resize: (options: {
    width: number;
    height: number;
    fit: 'inside';
    withoutEnlargement: boolean;
  }) => SharpInstance;
  webp: (options: { quality: number }) => SharpInstance;
  toBuffer: () => Promise<Buffer>;
};

type SharpFactory = (input: Buffer) => SharpInstance;

let cachedSharp: SharpFactory | null | undefined;

async function loadSharp(): Promise<SharpFactory | null> {
  if (cachedSharp !== undefined) return cachedSharp;
  if (await isCloudflareWorkerRuntime()) {
    cachedSharp = null;
    return null;
  }
  try {
    const dynamicImport = new Function(
      'moduleName',
      'return import(moduleName)',
    ) as (moduleName: string) => Promise<{ default?: SharpFactory }>;
    const loaded = await dynamicImport('sharp');
    cachedSharp = typeof loaded?.default === 'function' ? loaded.default : null;
  } catch {
    cachedSharp = null;
  }
  return cachedSharp;
}

export async function compressExtractedImageBuffer(
  buffer: Buffer,
  mimeType: string,
  fallbackExt: string,
): Promise<{ buffer: Buffer; mimeType: string; ext: string }> {
  const normalizedMime = (mimeType || 'image/png').toLowerCase();
  if (
    SKIP_COMPRESS_MIMES.has(normalizedMime) ||
    !normalizedMime.startsWith('image/') ||
    buffer.length < MIN_COMPRESS_BYTES
  ) {
    return { buffer, mimeType: normalizedMime, ext: fallbackExt };
  }

  const sharp = await loadSharp();
  if (!sharp) {
    return { buffer, mimeType: normalizedMime, ext: fallbackExt };
  }

  try {
    const compressed = await sharp(buffer)
      .rotate()
      .resize({
        width: MAX_IMAGE_DIMENSION,
        height: MAX_IMAGE_DIMENSION,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();

    if (compressed.length < buffer.length) {
      return { buffer: compressed, mimeType: 'image/webp', ext: 'webp' };
    }
  } catch {
    return { buffer, mimeType: normalizedMime, ext: fallbackExt };
  }

  return { buffer, mimeType: normalizedMime, ext: fallbackExt };
}
