const SKIP_COMPRESS_MIMES = new Set(['image/svg+xml', 'image/gif']);

export interface CompressImageOptions {
  maxDimension?: number;
  quality?: number;
  skipBelowBytes?: number;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('Không đọc được nội dung ảnh.'));
    reader.onerror = () => reject(reader.error ?? new Error('Không đọc được ảnh.'));
    reader.readAsDataURL(blob);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không tải được ảnh để nén.'));
    img.src = src;
  });
}

export async function compressImageBlobToDataUrl(
  blob: Blob,
  mimeTypeHint?: string,
  options: CompressImageOptions = {},
): Promise<{ dataUrl: string; mimeType: string }> {
  const maxDimension = options.maxDimension ?? 1280;
  const quality = options.quality ?? 0.75;
  const skipBelowBytes = options.skipBelowBytes ?? 64 * 1024;
  const effectiveMime = (mimeTypeHint || blob.type || 'image/png').toLowerCase();

  const fallbackDataUrl = await readBlobAsDataUrl(
    blob.type === effectiveMime ? blob : blob.slice(0, blob.size, effectiveMime),
  );

  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    SKIP_COMPRESS_MIMES.has(effectiveMime) ||
    !effectiveMime.startsWith('image/') ||
    blob.size < skipBelowBytes
  ) {
    return { dataUrl: fallbackDataUrl, mimeType: effectiveMime };
  }

  try {
    const objectUrl = URL.createObjectURL(blob);
    let width = 0;
    let height = 0;
    let source: ImageBitmap | HTMLImageElement | null = null;
    let shouldCloseBitmap = false;

    try {
      if (typeof createImageBitmap === 'function') {
        const bitmap = await createImageBitmap(blob);
        width = bitmap.width;
        height = bitmap.height;
        source = bitmap;
        shouldCloseBitmap = true;
      } else {
        const img = await loadHtmlImage(objectUrl);
        width = img.naturalWidth;
        height = img.naturalHeight;
        source = img;
      }

      if (!width || !height) {
        return { dataUrl: fallbackDataUrl, mimeType: effectiveMime };
      }

      const scale = Math.min(1, maxDimension / Math.max(width, height));
      const targetWidth = Math.max(1, Math.round(width * scale));
      const targetHeight = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return { dataUrl: fallbackDataUrl, mimeType: effectiveMime };
      }

      ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

      let encoded = canvas.toDataURL('image/webp', quality);
      let outputMime = 'image/webp';
      if (!encoded.startsWith('data:image/webp;base64,')) {
        encoded = canvas.toDataURL('image/jpeg', quality);
        outputMime = 'image/jpeg';
      }

      if (encoded.length < fallbackDataUrl.length) {
        return { dataUrl: encoded, mimeType: outputMime };
      }
      return { dataUrl: fallbackDataUrl, mimeType: effectiveMime };
    } finally {
      if (shouldCloseBitmap && source && 'close' in source) {
        source.close();
      }
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return { dataUrl: fallbackDataUrl, mimeType: effectiveMime };
  }
}
