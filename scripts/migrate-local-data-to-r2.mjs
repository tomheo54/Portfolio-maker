import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const bucketName = 'portfolio-data';
const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
if (!accountId || !accessKeyId || !secretAccessKey) {
  throw new Error('Set CLOUDFLARE_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY before migration.');
}

const client = new S3Client({
  region: 'auto',
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId, secretAccessKey },
});
const root = process.cwd();
const files = [];

async function collect(directory, prefix) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const sourcePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await collect(sourcePath, `${prefix}${entry.name}/`);
    } else if (entry.isFile()) {
      files.push({ sourcePath, objectKey: `${prefix}${entry.name}` });
    }
  }
}

const portfolioDirectory = path.join(root, 'data', 'portfolios');
const portfolioIndexMap = new Map();
for (const name of await readdir(portfolioDirectory)) {
  if (!name.endsWith('.json')) continue;
  const sourcePath = path.join(portfolioDirectory, name);
  const parsed = JSON.parse(await readFile(sourcePath, 'utf8'));
  const slug = String(parsed.slug || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!slug) throw new Error(`Invalid slug in ${name}`);
  files.push({ sourcePath, objectKey: `portfolios/${slug}.json` });
  if (!name.endsWith('.recovery-backup.json') || !portfolioIndexMap.has(slug)) {
    const fullName = String(parsed?.profileOwner?.fullName || '').trim();
    const title = String(parsed?.seo?.title || '').trim();
    portfolioIndexMap.set(slug, {
      slug,
      templateId: String(parsed?.templateId || 'canva-editorial').trim(),
      fullName: fullName || title || slug,
      title: title || fullName || slug,
      updatedAt: new Date().toISOString(),
    });
  }
}

await client.send(new PutObjectCommand({
  Bucket: bucketName,
  Key: 'portfolios-index.json',
  Body: JSON.stringify({
    portfolios: [...portfolioIndexMap.values()].sort((a, b) =>
      a.fullName.localeCompare(b.fullName, 'vi'),
    ),
  }),
  ContentType: 'application/json; charset=utf-8',
}));
process.stdout.write(`Uploaded portfolios-index.json (${portfolioIndexMap.size} entries)\n`);

await collect(path.join(root, 'public', 'uploads'), 'uploads/');
await collect(path.join(root, 'data', 'docx-files'), 'uploads/').catch((error) => {
  if (error?.code !== 'ENOENT') throw error;
});

function contentTypeFor(key) {
  if (key.endsWith('.json')) return 'application/json; charset=utf-8';
  if (key.endsWith('.svg')) return 'image/svg+xml';
  if (key.endsWith('.png')) return 'image/png';
  if (key.endsWith('.jpg') || key.endsWith('.jpeg')) return 'image/jpeg';
  if (key.endsWith('.webp')) return 'image/webp';
  if (key.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  return 'application/octet-stream';
}

let uploaded = 0;
let failed = 0;
for (const [index, file] of files.entries()) {
  try {
    await client.send(new PutObjectCommand({
      Bucket: bucketName,
      Key: file.objectKey,
      Body: createReadStream(file.sourcePath),
      ContentType: contentTypeFor(file.objectKey),
    }));
    uploaded += 1;
    if (uploaded % 100 === 0 || uploaded === files.length) {
      process.stdout.write(`Uploaded ${uploaded}/${files.length}\n`);
    }
  } catch (error) {
    failed += 1;
    process.stderr.write(`Upload failed (${index + 1}/${files.length}) ${file.objectKey}: ${error instanceof Error ? error.message : 'unknown error'}\n`);
  }
}

process.stdout.write(`R2 data migration complete: ${uploaded} uploaded, ${failed} failed.\n`);
if (failed > 0) process.exitCode = 1;
