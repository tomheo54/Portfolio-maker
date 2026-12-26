import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const assetDirectory = path.resolve('.open-next/assets');
const uploadsDirectory = path.join(assetDirectory, 'uploads');
const entries = await readdir(assetDirectory, { withFileTypes: true });
if (!entries.some((entry) => entry.name === 'uploads' && entry.isDirectory())) {
  process.stdout.write('No bundled upload directory found.\n');
  process.exit(0);
}
await rm(uploadsDirectory, { recursive: true });
process.stdout.write('Removed bundled upload files; Cloudflare serves media from R2.\n');
