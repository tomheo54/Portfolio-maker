import { randomUUID } from 'node:crypto';
import {
  lstat,
  mkdir,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';

const MARKER_FILENAME = '.beta-published-site.json';
export const BETA_PUBLISHED_SITE_CSP =
  "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; script-src 'unsafe-inline'; frame-src https:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'";
const MAX_ARCHIVE_FILES = 300;
const MAX_UNCOMPRESSED_BYTES = 100 * 1024 * 1024;
const ALLOWED_PUBLISHED_PATHS = [
  /^index\.html$/,
  /^assets\/styles\.css$/,
  /^assets\/images\/[a-zA-Z0-9._-]+$/,
  /^projects\/[a-zA-Z0-9._-]+\.html$/,
  /^portfolio-source\.json$/,
];

export class BetaLocalPublishError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'BetaLocalPublishError';
  }
}

export interface PublishedSiteFile {
  contents: Uint8Array;
  contentType: string;
}

export function isValidPublishedSlug(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(value);
}

function isAllowedPublishedPath(relativePath: string): boolean {
  return ALLOWED_PUBLISHED_PATHS.some((pattern) => pattern.test(relativePath));
}

function resolveInside(directory: string, relativePath: string): string {
  const resolved = path.resolve(directory, ...relativePath.split('/'));
  const relative = path.relative(directory, resolved);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new BetaLocalPublishError('Đường dẫn tệp Publish không hợp lệ.', 400);
  }
  return resolved;
}

async function isManagedSite(directory: string, slug: string): Promise<boolean> {
  let markerContents: string;
  try {
    const markerPath = path.join(directory, MARKER_FILENAME);
    const markerStat = await lstat(markerPath);
    if (!markerStat.isFile() || markerStat.isSymbolicLink()) return false;
    markerContents = await readFile(markerPath, 'utf8');
  } catch (error) {
    if (
      error instanceof Error &&
      'code' in error &&
      error.code === 'ENOENT'
    ) {
      return false;
    }
    throw error;
  }
  try {
    const marker = JSON.parse(markerContents) as {
      generator?: string;
      slug?: string;
    };
    return (
      marker.generator === 'portfolio-v2-beta' &&
      marker.slug === slug
    );
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
}

async function assertSafeParentDirectories(
  root: string,
  relativePath: string,
  create: boolean,
): Promise<void> {
  let directory = root;
  const segments = relativePath.split('/').slice(0, -1);
  for (const segment of segments) {
    directory = path.join(directory, segment);
    if (create) {
      await mkdir(directory).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'EEXIST') throw error;
      });
    }
    const stat = await lstat(directory);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      throw new BetaLocalPublishError(
        'Thư mục website Publish chứa đường dẫn không an toàn.',
        409,
      );
    }
  }
}

async function writeArchiveFiles(
  directory: string,
  files: Array<{ relativePath: string; contents: Uint8Array }>,
  createDirectories: boolean,
): Promise<void> {
  for (const file of files) {
    const destination = resolveInside(directory, file.relativePath);
    await assertSafeParentDirectories(
      directory,
      file.relativePath,
      createDirectories,
    );
    try {
      const existing = await lstat(destination);
      if (!existing.isFile() || existing.isSymbolicLink()) {
        throw new BetaLocalPublishError(
          'Tệp đích Publish không phải là tệp an toàn.',
          409,
        );
      }
    } catch (error) {
      if (
        !(error instanceof Error) ||
        !('code' in error) ||
        error.code !== 'ENOENT'
      ) {
        throw error;
      }
    }
    await writeFile(destination, file.contents, { flag: 'wx' });
  }
}

export async function publishBetaWebsite(
  slug: string,
  archiveBytes: Uint8Array,
): Promise<void> {
  if (process.env.NODE_ENV !== 'development') {
    throw new BetaLocalPublishError(
      'Publish cục bộ chỉ khả dụng trong môi trường phát triển.',
      404,
    );
  }
  if (!isValidPublishedSlug(slug)) {
    throw new BetaLocalPublishError('Tên đường dẫn không hợp lệ.', 400);
  }

  const root = await realpath(process.cwd());
  const siteDirectory = resolveInside(root, slug);
  let archive: JSZip;
  try {
    archive = await JSZip.loadAsync(archiveBytes);
  } catch {
    throw new BetaLocalPublishError('Gói ZIP không hợp lệ.', 400);
  }
  const entries = Object.values(archive.files).filter((entry) => !entry.dir);
  if (entries.length === 0 || entries.length > MAX_ARCHIVE_FILES) {
    throw new BetaLocalPublishError('Gói website không hợp lệ.', 400);
  }

  let totalBytes = 0;
  const files: Array<{ relativePath: string; contents: Uint8Array }> = [];
  for (const entry of entries) {
    const segments = entry.name.split('/');
    if (
      (entry.unsafeOriginalName &&
        entry.unsafeOriginalName !== entry.name) ||
      segments[0] !== slug ||
      segments.some((segment) => !segment || segment === '.' || segment === '..') ||
      entry.name.includes('\\')
    ) {
      throw new BetaLocalPublishError('Gói website chứa đường dẫn không hợp lệ.', 400);
    }
    const relativePath = segments.slice(1).join('/');
    if (!isAllowedPublishedPath(relativePath)) {
      throw new BetaLocalPublishError(
        'Gói website chứa loại tệp không được hỗ trợ.',
        400,
      );
    }
    const contents = await entry.async('uint8array');
    totalBytes += contents.byteLength;
    if (totalBytes > MAX_UNCOMPRESSED_BYTES) {
      throw new BetaLocalPublishError('Gói website vượt quá giới hạn dung lượng.', 413);
    }
    files.push({ relativePath, contents });
  }
  if (
    !files.some((file) => file.relativePath === 'index.html') ||
    !files.some((file) => file.relativePath === 'assets/styles.css')
  ) {
    throw new BetaLocalPublishError('Gói website thiếu tệp bắt buộc.', 400);
  }

  let siteStat;
  try {
    siteStat = await lstat(siteDirectory);
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !('code' in error) ||
      error.code !== 'ENOENT'
    ) {
      throw error;
    }
  }

  if (siteStat) {
    throw new BetaLocalPublishError(
      'Đường dẫn này đã tồn tại. Hãy chọn tên khác để tránh ghi đè tệp.',
      409,
    );
  }

  const temporaryDirectory = path.join(root, `.beta-publish-${randomUUID()}`);
  await mkdir(temporaryDirectory);
  try {
    await writeArchiveFiles(temporaryDirectory, files, true);
    await writeFile(
      path.join(temporaryDirectory, MARKER_FILENAME),
      JSON.stringify({
        generator: 'portfolio-v2-beta',
        slug,
        files: files.map((file) => file.relativePath),
      }),
      { flag: 'wx' },
    );
    await rename(temporaryDirectory, siteDirectory);
  } catch (error) {
    await rm(temporaryDirectory, { recursive: true, force: true });
    if (
      error instanceof Error &&
      'code' in error &&
      (error.code === 'EEXIST' || error.code === 'ENOTEMPTY')
    ) {
      throw new BetaLocalPublishError(
        'Đường dẫn này đã được tạo trong lúc Publish. Hãy chọn tên khác.',
        409,
      );
    }
    throw error;
  }
}

function contentTypeFor(relativePath: string): string {
  if (relativePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (relativePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (relativePath.endsWith('.json')) return 'application/json; charset=utf-8';
  if (relativePath.endsWith('.svg')) return 'image/svg+xml';
  if (relativePath.endsWith('.png')) return 'image/png';
  if (relativePath.endsWith('.jpg') || relativePath.endsWith('.jpeg')) {
    return 'image/jpeg';
  }
  if (relativePath.endsWith('.webp')) return 'image/webp';
  if (relativePath.endsWith('.gif')) return 'image/gif';
  if (relativePath.endsWith('.avif')) return 'image/avif';
  if (relativePath.endsWith('.ico')) return 'image/x-icon';
  return 'application/octet-stream';
}

export async function readPublishedBetaFile(
  slug: string,
  relativePath: string,
): Promise<PublishedSiteFile | null> {
  if (
    process.env.NODE_ENV !== 'development' ||
    !isValidPublishedSlug(slug) ||
    !isAllowedPublishedPath(relativePath)
  ) {
    return null;
  }

  const siteDirectory = path.resolve(await realpath(process.cwd()), slug);
  try {
    const siteStat = await lstat(siteDirectory);
    if (
      !siteStat.isDirectory() ||
      siteStat.isSymbolicLink() ||
      !(await isManagedSite(siteDirectory, slug))
    ) {
      return null;
    }
    const filePath = resolveInside(siteDirectory, relativePath);
    await assertSafeParentDirectories(siteDirectory, relativePath, false);
    const fileStat = await lstat(filePath);
    if (!fileStat.isFile() || fileStat.isSymbolicLink()) return null;
    return {
      contents: await readFile(filePath),
      contentType: contentTypeFor(relativePath),
    };
  } catch (error) {
    if (
      error instanceof Error &&
      'code' in error &&
      error.code === 'ENOENT'
    ) {
      return null;
    }
    throw error;
  }
}
