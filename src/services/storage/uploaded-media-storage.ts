import fs from 'node:fs/promises';
import path from 'node:path';
import {
  isCloudflareWorkerRuntime,
  saveMediaToR2,
} from '@/services/storage/r2-portfolio-storage';

export async function saveUploadedMedia(
  relativePath: string,
  body: ArrayBuffer | ArrayBufferView | string,
  contentType: string,
): Promise<string> {
  const normalizedPath = relativePath.replace(/^\/+/, '').replace(/\\/g, '/');
  if (!normalizedPath || normalizedPath.split('/').includes('..')) {
    throw new Error('Invalid media path');
  }

  const r2Saved = await saveMediaToR2(`uploads/${normalizedPath}`, body, contentType).catch(
    () => false,
  );
  if (r2Saved) return `/uploads/${normalizedPath}`;
  if (await isCloudflareWorkerRuntime()) {
    throw new Error('R2 upload failed in Cloudflare Worker runtime.');
  }

  const publicDirectory = path.resolve(process.cwd(), 'public', 'uploads');
  const localPath = path.resolve(publicDirectory, normalizedPath);
  if (!localPath.startsWith(`${publicDirectory}${path.sep}`)) {
    throw new Error('Invalid media path');
  }

  await fs.mkdir(path.dirname(localPath), { recursive: true });
  const localBody =
    typeof body === 'string'
      ? body
      : Buffer.from(
          body instanceof ArrayBuffer
            ? new Uint8Array(body)
            : new Uint8Array(body.buffer, body.byteOffset, body.byteLength),
        );
  await fs.writeFile(localPath, localBody);
  return `/uploads/${normalizedPath}`;
}
