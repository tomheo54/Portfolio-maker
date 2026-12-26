import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const PORTFOLIOS_DIR = path.resolve(process.cwd(), 'data', 'portfolios');
const DATA_URI_PATTERN = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/;
const SKIP_MIMES = new Set(['image/svg+xml', 'image/gif']);
const MIN_COMPRESS_BYTES = 40 * 1024;
const MAX_DIMENSION = 1280;
const WEBP_QUALITY = 75;

const cache = new Map();

async function compressDataUri(uri) {
  const match = DATA_URI_PATTERN.exec(uri);
  if (!match) return uri;

  const mime = match[1].toLowerCase();
  if (SKIP_MIMES.has(mime)) return uri;

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length < MIN_COMPRESS_BYTES) return uri;

  const hash = crypto.createHash('sha256').update(buffer).digest('hex');
  if (cache.has(hash)) {
    return cache.get(hash);
  }

  let result = uri;
  try {
    const compressed = await sharp(buffer)
      .rotate()
      .resize({
        width: MAX_DIMENSION,
        height: MAX_DIMENSION,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();

    const candidate = `data:image/webp;base64,${compressed.toString('base64')}`;
    if (candidate.length < uri.length) {
      result = candidate;
    }
  } catch {
    result = uri;
  }

  cache.set(hash, result);
  return result;
}

async function walkAndCompress(node) {
  if (typeof node === 'string') {
    if (node.startsWith('data:image/')) {
      return compressDataUri(node);
    }
    return node;
  }
  if (Array.isArray(node)) {
    const next = [];
    for (const item of node) {
      next.push(await walkAndCompress(item));
    }
    return next;
  }
  if (node && typeof node === 'object') {
    const out = {};
    for (const [key, value] of Object.entries(node)) {
      out[key] = await walkAndCompress(value);
    }
    return out;
  }
  return node;
}

const entries = (await fs.readdir(PORTFOLIOS_DIR)).filter((name) => name.endsWith('.json')).sort();
let totalBefore = 0;
let totalAfter = 0;
let changedFiles = 0;

for (const name of entries) {
  const filePath = path.join(PORTFOLIOS_DIR, name);
  const raw = await fs.readFile(filePath, 'utf8');
  const beforeBytes = Buffer.byteLength(raw, 'utf8');
  totalBefore += beforeBytes;

  if (!raw.includes('data:image/')) {
    totalAfter += beforeBytes;
    continue;
  }

  const parsed = JSON.parse(raw);
  const compressed = await walkAndCompress(parsed);
  const nextRaw = JSON.stringify(compressed);
  const afterBytes = Buffer.byteLength(nextRaw, 'utf8');

  if (afterBytes < beforeBytes) {
    await fs.writeFile(filePath, nextRaw, 'utf8');
    totalAfter += afterBytes;
    changedFiles += 1;
    process.stdout.write(
      `${name}: ${(beforeBytes / 1048576).toFixed(2)} MB -> ${(afterBytes / 1048576).toFixed(2)} MB (-${(((beforeBytes - afterBytes) / beforeBytes) * 100).toFixed(1)}%)\n`,
    );
  } else {
    totalAfter += beforeBytes;
  }
}

process.stdout.write(
  `Done. Changed ${changedFiles}/${entries.length} files. Total: ${(totalBefore / 1048576).toFixed(2)} MB -> ${(totalAfter / 1048576).toFixed(2)} MB. Unique cached images: ${cache.size}.\n`,
);
