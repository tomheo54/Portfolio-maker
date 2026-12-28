import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const portfoliosDir = path.join(root, 'data', 'portfolios');
const outputPath = path.join(root, 'data', 'portfolios-index.json');

const bySlug = new Map();
for (const name of (await readdir(portfoliosDir)).sort()) {
  if (!name.endsWith('.json')) continue;
  const filePath = path.join(portfoliosDir, name);
  const info = await stat(filePath);
  const raw = JSON.parse(await readFile(filePath, 'utf8'));
  const slug = String(raw?.slug || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!slug) continue;

  const fullName = String(raw?.profileOwner?.fullName || '').trim();
  const title = String(raw?.seo?.title || '').trim();
  const templateId = String(raw?.templateId || 'canva-editorial').trim();

  if (name.endsWith('.recovery-backup.json') && bySlug.has(slug)) {
    continue;
  }

  bySlug.set(slug, {
    slug,
    templateId,
    fullName: fullName || title || slug,
    title: title || fullName || slug,
    updatedAt: info.mtime.toISOString(),
  });
}

const portfolios = [...bySlug.values()].sort((a, b) =>
  a.fullName.localeCompare(b.fullName, 'vi'),
);

await writeFile(outputPath, JSON.stringify({ portfolios }), 'utf8');
process.stdout.write(
  `Generated data/portfolios-index.json with ${portfolios.length} portfolios (${Math.round(Buffer.byteLength(JSON.stringify({ portfolios }), 'utf8') / 1024)} KB).\n`,
);
