import { execFileSync } from 'node:child_process';
import path from 'node:path';
import JSZip from 'jszip';
import { expect, type Page } from '@playwright/test';
import {
  PORTFOLIO_SOURCE_MANIFEST_FILENAME,
  PortfolioSourceManifestSchema,
  type PortfolioSourceManifest,
} from '@/schema/portfolio-archive.schema';
import type { BetaPortfolioDocument } from '@beta/core/types';
import {
  attachErrorListeners,
  fulfillExternalUrlStub,
  isKnownOfflineExternalStubUrl,
} from './r3-isolation';

export interface InspectedBetaZip {
  zip: JSZip;
  fileNames: string[];
  indexHtml: string;
  stylesCss: string;
  manifest: PortfolioSourceManifest;
  projectPages: Record<string, string>;
  assetFiles: string[];
}

const MIME_MAP: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'application/javascript; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  json: 'application/json; charset=utf-8',
};

function collectManifestAssetRefs(value: unknown, out: Set<string>): void {
  if (typeof value === 'string') {
    if (value.startsWith('portfolio-asset:')) {
      out.add(value.slice('portfolio-asset:'.length));
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectManifestAssetRefs(item, out);
    }
    return;
  }
  if (value && typeof value === 'object') {
    for (const val of Object.values(value)) {
      collectManifestAssetRefs(val, out);
    }
  }
}

export async function inspectBetaZipBuffer(
  buf: Buffer | Uint8Array,
): Promise<InspectedBetaZip> {
  const zip = await JSZip.loadAsync(buf);
  const fileNames = Object.keys(zip.files).filter((n) => !zip.files[n].dir);

  const indexFile = zip.file('index.html');
  const stylesFile = zip.file('assets/styles.css');
  const manifestFile = zip.file(PORTFOLIO_SOURCE_MANIFEST_FILENAME);

  expect(indexFile).not.toBeNull();
  expect(stylesFile).not.toBeNull();
  expect(manifestFile).not.toBeNull();

  const indexHtml = await indexFile!.async('string');
  const stylesCss = await stylesFile!.async('string');
  const manifestRaw = await manifestFile!.async('string');
  const manifest = PortfolioSourceManifestSchema.parse(JSON.parse(manifestRaw));

  const projectPages: Record<string, string> = {};
  const assetFiles: string[] = [];

  for (const name of fileNames) {
    if (name.startsWith('projects/') && name.endsWith('.html')) {
      projectPages[name] = await zip.file(name)!.async('string');
    } else if (name.startsWith('assets/images/')) {
      assetFiles.push(name);
    }
  }

  const assetRefs = new Set<string>();
  collectManifestAssetRefs(manifest.document, assetRefs);
  for (const refPath of Array.from(assetRefs)) {
    expect(fileNames).toContain(refPath);
  }

  return {
    zip,
    fileNames,
    indexHtml,
    stylesCss,
    manifest,
    projectPages,
    assetFiles,
  };
}

/**
 * Executes `@beta/core/export-v2` via `tsx` (ESM-safe) for Node-side verification
 * when testing core HTML/ZIP export directly without M4 Studio UI.
 */
export async function runBetaExportViaTsx(
  doc: BetaPortfolioDocument,
): Promise<{ inlineHtml: string; inspected: InspectedBetaZip }> {
  const tsxCli = path.join(
    process.cwd(),
    'node_modules',
    'tsx',
    'dist',
    'cli.mjs',
  );
  const helperPath = path.join(
    process.cwd(),
    'beta/tests/fixtures/export-helper.ts',
  );
  const stdout = execFileSync(process.execPath, [tsxCli, helperPath], {
    cwd: process.cwd(),
    input: JSON.stringify(doc),
    encoding: 'utf8',
    maxBuffer: 25 * 1024 * 1024,
  });
  const parsed = JSON.parse(stdout) as {
    inlineHtml: string;
    zipBase64: string;
  };
  const inspected = await inspectBetaZipBuffer(
    Buffer.from(parsed.zipBase64, 'base64'),
  );
  return { inlineHtml: parsed.inlineHtml, inspected };
}

export async function downloadStudioZipBuffer(
  page: Page,
  exportButtonTestId: string,
): Promise<Buffer> {
  const downloadPromise = page.waitForEvent('download');
  await page.getByTestId(exportButtonTestId).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

/**
 * R3-SAFE-04: Mounts extracted ZIP entries over `https://beta-offline.internal/**`
 * while stubbing Google Fonts CSS/fonts cleanly and blocking all external network requests.
 */
export async function mountOfflineBetaZip(
  page: Page,
  inspected: InspectedBetaZip,
): Promise<{
  consoleErrors: string[];
  pageErrors: string[];
  externalBlockedUrls: string[];
}> {
  const { consoleErrors, pageErrors } = attachErrorListeners(page);
  const externalBlockedUrls: string[] = [];

  await page.route('**/*', async (route) => {
    const reqUrl = route.request().url();
    if (
      reqUrl.startsWith('https://beta-offline.internal/') ||
      reqUrl.startsWith('https://fonts.googleapis.com/') ||
      reqUrl.startsWith('https://fonts.gstatic.com/') ||
      reqUrl.startsWith('data:') ||
      reqUrl.startsWith('blob:')
    ) {
      await route.fallback();
      return;
    }
    externalBlockedUrls.push(reqUrl);
    if (isKnownOfflineExternalStubUrl(reqUrl)) {
      await fulfillExternalUrlStub(route);
      return;
    }
    await route.abort('blockedbyclient');
  });

  await page.route('https://fonts.googleapis.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'text/css; charset=utf-8',
      body: '',
    });
  });

  await page.route('https://fonts.gstatic.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'font/woff2',
      body: Buffer.alloc(0),
    });
  });

  await page.route('https://beta-offline.internal/**', async (route) => {
    const url = new URL(route.request().url());
    const relPath = url.pathname.replace(/^\/+/, '') || 'index.html';
    const entry = inspected.zip.file(relPath);
    if (!entry) {
      await route.fulfill({ status: 404, body: 'Not found in ZIP' });
      return;
    }
    const ext = relPath.split('.').pop()?.toLowerCase() ?? '';
    await route.fulfill({
      status: 200,
      contentType: MIME_MAP[ext] || 'application/octet-stream',
      body: await entry.async('nodebuffer'),
    });
  });

  return { consoleErrors, pageErrors, externalBlockedUrls };
}

export function assertZipContainsMotionAndR1(
  inspected: InspectedBetaZip,
  doc: BetaPortfolioDocument,
  options?: { strictMotionAssets?: boolean },
): void {
  const { indexHtml, projectPages } = inspected;

  expect(indexHtml).toContain(`data-beta-archetype="${doc.betaArchetype}"`);
  expect(indexHtml).toContain(`data-reveal-style="${doc.motion.revealStyle}"`);
  expect(indexHtml).toContain(
    `data-transition-preset="${doc.motion.transitionPreset}"`,
  );
  expect(indexHtml).toContain('data-beta-reveal');
  expect(indexHtml).toContain('prefers-reduced-motion: reduce');
  expect(indexHtml).toContain('data-testid="rubric-course-footer"');

  if (options?.strictMotionAssets) {
    if (doc.motion.enableReplay) {
      expect(indexHtml).toContain('BetaMotion');
      expect(indexHtml).toContain('data-beta-replay');
    }
    if (doc.motion.enableHswControls) {
      expect(indexHtml).toContain('.hsw');
      expect(indexHtml).toContain('.hsw-b');
    }
    if (doc.motion.transitionPreset === 'fade-morph') {
      expect(indexHtml).toMatch(/@keyframes\s+beta(?:Section)?FadeMorph/);
      expect(indexHtml).toContain('[data-transition-preset="fade-morph"]');
    } else if (doc.motion.transitionPreset === 'slide-deck') {
      expect(indexHtml).toMatch(/@keyframes\s+beta(?:Section)?SlideDeck/);
      expect(indexHtml).toContain('[data-transition-preset="slide-deck"]');
    } else {
      expect(indexHtml).toMatch(
        /@keyframes\s+beta(?:Section)?Smooth|scroll-behavior:\s*smooth/,
      );
    }
  }

  const projectsSec = doc.base.sections.find((s) => s.type === 'projects');
  if (projectsSec?.type === 'projects' && projectsSec.projects.length > 0) {
    expect(projectPages['projects/project-1.html']).toBeTruthy();

    for (const proj of projectsSec.projects) {
      if (proj.docxUrl && /^https?:\/\//i.test(proj.docxUrl)) {
        expect(indexHtml).toContain(proj.docxUrl);
      }
      if (proj.takeawayBulletShape === 'none' && proj.keyTakeaways.length > 0) {
        expect(indexHtml).toContain('data-bullet-shape="none"');
      }
      if (
        proj.takeawayBulletShape === 'diamond' &&
        proj.keyTakeaways.length > 0
      ) {
        expect(indexHtml).toContain('data-bullet-shape="diamond"');
      }
      if (
        proj.mediaType !== 'image' &&
        proj.videoUrl &&
        /^https?:\/\//i.test(proj.videoUrl)
      ) {
        expect(
          indexHtml.includes('<iframe') || indexHtml.includes('<video'),
        ).toBeTruthy();
      }
    }
  }
}
