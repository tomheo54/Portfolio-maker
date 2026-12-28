import fs from 'fs';
import path from 'path';
import os from 'os';
import completedPortfolioSample from '@/data/presets/portfolio-mau-hoan-chinh.json';
import {
  PortfolioDocumentSchema,
  type PortfolioDocument,
} from '@/schema/portfolio.schema';
import {
  getCanvaCreativePresetBySlug,
  ALL_CANVA_CREATIVE_DOCUMENTS,
} from '@/data/presets/canva-creative-presets';

export { sanitizeSlug } from '@/utils/slug';
import { sanitizeSlug } from '@/utils/slug';
import {
  toPortfolioSummary,
  type PortfolioSummary,
} from '@/services/storage/portfolio-summary';

const PORTFOLIOS_DATA_DIR = path.resolve(process.cwd(), 'data/portfolios');
const TMP_PORTFOLIOS_DIR = path.join(os.tmpdir(), 'portfolios');

// In-memory cache for serverless runtime (survives requests within the instance)
const memoryPortfolios = new Map<string, PortfolioDocument>();
const deletedPortfolioSlugs = new Set<string>();

export function savePortfolioDocument(doc: PortfolioDocument): PortfolioDocument {
  const parsed = PortfolioDocumentSchema.parse(doc);
  const safeSlug = sanitizeSlug(parsed.slug);
  const finalDoc: PortfolioDocument = { ...parsed, slug: safeSlug };
  deletedPortfolioSlugs.delete(safeSlug);

  // 1. Luôn lưu vào in-memory map
  memoryPortfolios.set(safeSlug, finalDoc);

  // 2. Thử lưu vào data/portfolios (chạy mượt khi ở máy cục bộ Local)
  try {
    fs.mkdirSync(PORTFOLIOS_DATA_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(PORTFOLIOS_DATA_DIR, `${safeSlug}.json`),
      JSON.stringify(finalDoc, null, 2),
      'utf-8'
    );
  } catch {
    // 3. Nếu là Vercel / serverless (read-only filesystem), lưu dự phòng vào /tmp
    try {
      fs.mkdirSync(TMP_PORTFOLIOS_DIR, { recursive: true });
      fs.writeFileSync(
        path.join(TMP_PORTFOLIOS_DIR, `${safeSlug}.json`),
        JSON.stringify(finalDoc, null, 2),
        'utf-8'
      );
    } catch {
      // Bỏ qua lỗi ghi disk nếu tmp cũng không ghi được, in-memory vẫn giữ bản doc
    }
  }

  return finalDoc;
}

export function getPortfolioBySlug(slug: string): PortfolioDocument | null {
  const safeSlug = sanitizeSlug(slug);
  if (deletedPortfolioSlugs.has(safeSlug)) return null;

  // 1. Kiểm tra memory cache trước
  if (memoryPortfolios.has(safeSlug)) {
    return memoryPortfolios.get(safeSlug)!;
  }

  // 2. Kiểm tra trong data/portfolios (các file đã commit trong git)
  const filePath = path.join(PORTFOLIOS_DATA_DIR, `${safeSlug}.json`);
  if (fs.existsSync(filePath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      const parsed = PortfolioDocumentSchema.parse(raw);
      memoryPortfolios.set(safeSlug, parsed);
      return parsed;
    } catch {
      return null;
    }
  }

  // 3. Kiểm tra trong thư mục /tmp
  const tmpPath = path.join(TMP_PORTFOLIOS_DIR, `${safeSlug}.json`);
  if (fs.existsSync(tmpPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(tmpPath, 'utf-8'));
      const parsed = PortfolioDocumentSchema.parse(raw);
      memoryPortfolios.set(safeSlug, parsed);
      return parsed;
    } catch {
      return null;
    }
  }

  if (safeSlug === 'portfolio-mau-hoan-chinh') {
    return PortfolioDocumentSchema.parse(completedPortfolioSample);
  }

  const canvaPreset = getCanvaCreativePresetBySlug(safeSlug);
  if (canvaPreset) {
    return PortfolioDocumentSchema.parse(canvaPreset);
  }

  return null;
}

export function listSavedPortfolioSummaries(): PortfolioSummary[] {
  const map = new Map<string, PortfolioSummary>();
  const sampleSummary = toPortfolioSummary(
    completedPortfolioSample as {
      slug: string;
      templateId?: string;
      profileOwner?: { fullName?: string };
      seo?: { title?: string };
    },
  );
  if (!deletedPortfolioSlugs.has(sampleSummary.slug)) {
    map.set(sampleSummary.slug, sampleSummary);
  }

  for (const presetDoc of ALL_CANVA_CREATIVE_DOCUMENTS) {
    if (!deletedPortfolioSlugs.has(presetDoc.slug) && !map.has(presetDoc.slug)) {
      map.set(presetDoc.slug, toPortfolioSummary(presetDoc));
    }
  }

  if (fs.existsSync(PORTFOLIOS_DATA_DIR)) {
    const files = fs.readdirSync(PORTFOLIOS_DATA_DIR).filter((f) => f.endsWith('.json'));
    for (const file of files) {
      try {
        const raw = JSON.parse(
          fs.readFileSync(path.join(PORTFOLIOS_DATA_DIR, file), 'utf-8')
        ) as {
          slug?: string;
          templateId?: string;
          profileOwner?: { fullName?: string };
          seo?: { title?: string };
          updatedAt?: string;
        };
        if (!raw || typeof raw !== 'object' || !raw.slug) continue;
        const safeSlug = sanitizeSlug(raw.slug);
        if (!safeSlug || deletedPortfolioSlugs.has(safeSlug)) continue;
        map.set(safeSlug, toPortfolioSummary({ ...raw, slug: safeSlug }));
      } catch {
        continue;
      }
    }
  }

  memoryPortfolios.forEach((doc, s) => {
    if (!deletedPortfolioSlugs.has(s)) {
      map.set(s, toPortfolioSummary(doc));
    }
  });

  return [...map.values()].sort((a, b) =>
    a.fullName.localeCompare(b.fullName, 'vi'),
  );
}

export function listSavedPortfolios(): PortfolioDocument[] {
  const map = new Map<string, PortfolioDocument>();
  const sample = PortfolioDocumentSchema.parse(completedPortfolioSample);
  if (!deletedPortfolioSlugs.has(sample.slug)) map.set(sample.slug, sample);

  for (const presetDoc of ALL_CANVA_CREATIVE_DOCUMENTS) {
    if (!deletedPortfolioSlugs.has(presetDoc.slug) && !map.has(presetDoc.slug)) {
      map.set(presetDoc.slug, presetDoc);
    }
  }

  if (fs.existsSync(PORTFOLIOS_DATA_DIR)) {
    const files = fs.readdirSync(PORTFOLIOS_DATA_DIR).filter((f) => f.endsWith('.json'));
    for (const file of files) {
      try {
        const raw = JSON.parse(
          fs.readFileSync(path.join(PORTFOLIOS_DATA_DIR, file), 'utf-8')
        );
        const doc = PortfolioDocumentSchema.parse(raw);
        if (!deletedPortfolioSlugs.has(doc.slug)) map.set(doc.slug, doc);
      } catch {
        // Ignore malformed files
      }
    }
  }

  // Bổ sung các portfolio từ memory
  memoryPortfolios.forEach((doc, s) => {
    if (!deletedPortfolioSlugs.has(s)) map.set(s, doc);
  });

  return Array.from(map.values());
}

export function deletePortfolioDocument(slug: string): boolean {
  const safeSlug = sanitizeSlug(slug);
  memoryPortfolios.delete(safeSlug);
  deletedPortfolioSlugs.add(safeSlug);

  let deleted = false;
  const filePath = path.join(PORTFOLIOS_DATA_DIR, `${safeSlug}.json`);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    deleted = true;
  }

  const tmpPath = path.join(TMP_PORTFOLIOS_DIR, `${safeSlug}.json`);
  if (fs.existsSync(tmpPath)) {
    fs.unlinkSync(tmpPath);
    deleted = true;
  }

  return deleted || getBuiltInPortfolioSlugs().has(safeSlug);
}

function getBuiltInPortfolioSlugs(): Set<string> {
  const slugs = new Set<string>();
  slugs.add(PortfolioDocumentSchema.parse(completedPortfolioSample).slug);
  for (const presetDoc of ALL_CANVA_CREATIVE_DOCUMENTS) slugs.add(presetDoc.slug);
  return slugs;
}
