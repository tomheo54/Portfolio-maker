import JSZip from 'jszip';
import { getBackgroundPreset } from '@/data/background-presets';
import {
  PORTFOLIO_SOURCE_FORMAT,
  PORTFOLIO_SOURCE_MANIFEST_FILENAME,
  PORTFOLIO_SOURCE_VERSION,
  PortfolioSourceManifestSchema,
  type PortfolioSourceManifest,
} from '@/schema/portfolio-archive.schema';
import { getArchetypeDefaultVariants } from '@/templates/archetypes/archetypeStyles';
import { DEFAULT_CONCLUSION_CONFIG } from '@/templates/blocks/conclusion-defaults';
import { sanitizeSlug } from '@/utils/slug';
import { parseVideoEmbedUrl } from '@/utils/video';
import { buildBetaStandaloneMotionAssets } from '@beta/effects/motion-assets';
import {
  resolveBaseTemplateId,
  type AboutSection,
  type BetaMotionConfig,
  type BetaPortfolioDocument,
  type ConclusionConfig,
  type ContactSection,
  type EducationSection,
  type ExperienceSection,
  type HeroSection,
  type PortfolioDocument,
  type PortfolioSection,
  type ProjectItem,
  type ProjectMediaItem,
  type ProjectsSection,
  type SkillsSection,
  type TableOfContentsConfig,
  type TemplateId,
} from './types';

export interface BetaCollectedAsset {
  originalUrl: string;
  bundleRelPath: string;
  zipPath: string;
  data: Uint8Array;
}

export interface BetaMotionAssets {
  css: string;
  script: string;
}

export interface BetaExportOptions {
  inlineCss?: boolean;
  motionAssets?: BetaMotionAssets;
  assetMap?: Map<string, BetaCollectedAsset>;
  rootDirectory?: string;
}

const DATA_MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
};

const NAV_LABELS: Record<string, string> = {
  hero: 'Mở đầu',
  about: 'Giới thiệu',
  skills: 'Kỹ năng',
  experience: 'Kinh nghiệm',
  education: 'Học vấn',
  projects: 'Bài tập',
  contact: 'Liên hệ',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeCssColor(value: string | undefined, fallback: string): string;
function safeCssColor(value?: string): string | undefined;
function safeCssColor(value?: string, fallback?: string): string | undefined {
  const color = value?.trim();
  if (!color) return fallback;
  if (/[;{}\r\n]|url\s*\(/i.test(color)) return fallback;

  const isHex = /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(color);
  const isRgbHsl = /^(?:rgb|hsl)a?\(\s*[\d.%\s,/+-]+\s*\)$/i.test(color);
  if (isHex || isRgbHsl) {
    return color;
  }
  return fallback;
}

function safeFontFamily(value?: string): string | undefined {
  const font = value?.trim();
  return font && /^[\w\s,'-]+$/.test(font) ? `"${font}"` : undefined;
}

const CONTROL_AND_SPACE_RE = /[\u0000-\u0020\u007F]+/g;
const ASCII_CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;
const ASCII_CONTROL_STRIP_RE = /[\u0000-\u001F\u007F]+/g;
const XML_ILLEGAL_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/;
const BASE64_STRICT_RE = /^[A-Za-z0-9+/]*={0,2}$/;
const DANGEROUS_SCHEME_RE = /^(?:javascript|vbscript|file):/i;
const SAFE_DATA_IMG_RE =
  /^data:image\/(png|jpe?g|webp|gif|svg\+xml|avif|x-icon|vnd\.microsoft\.icon)(?:;[a-z0-9.+-]+(?:=[^;,]+)?)*(?:;base64)?,/i;
const UNSAFE_SVG_CONTENT_RE =
  /<[ \t\r\n\f\v]*(?:[^<> \t\r\n\f\v/:"'=]*[ \t\r\n\f\v]*:[ \t\r\n\f\v]*)?(?:script|foreignObject|iframe|object|embed|use|animate|animateMotion|animateTransform|set|handler|listener|meta)\b|<!ENTITY\b|\bon[a-z]+[ \t\r\n\f\v]*=|(?:javascript|vbscript)[ \t\r\n\f\v]*:|data[ \t\r\n\f\v]*:[ \t\r\n\f\v]*(?:text\/html|application\/)|@import\b/i;

const NAMED_SVG_ENTITIES: Record<string, string> = {
  colon: ':',
  tab: '\t',
  newline: '\n',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  amp: '&',
};

function decodeSvgEntities(value: string): string {
  return value.replace(
    /&#x([0-9a-f]+);?|&#([0-9]+);?|&(colon|tab|newline|lt|gt|quot|apos|amp);/gi,
    (full, hex?: string, dec?: string, named?: string) => {
      if (hex) {
        const cp = Number.parseInt(hex, 16);
        if (!Number.isFinite(cp) || cp < 0 || cp > 0x10ffff) return '';
        return cp === 0 ? '\u0000' : String.fromCodePoint(cp);
      }
      if (dec) {
        const cp = Number.parseInt(dec, 10);
        if (!Number.isFinite(cp) || cp < 0 || cp > 0x10ffff) return '';
        return cp === 0 ? '\u0000' : String.fromCodePoint(cp);
      }
      if (named) {
        return NAMED_SVG_ENTITIES[named.toLowerCase()] ?? full;
      }
      return full;
    },
  );
}

function isUnsafeSvgPayload(decoded: string): boolean {
  if (decoded.includes('\u0000') || XML_ILLEGAL_CONTROL_RE.test(decoded)) {
    return true;
  }
  if (UNSAFE_SVG_CONTENT_RE.test(decoded)) return true;
  const entityDecoded = decodeSvgEntities(decoded);
  if (
    entityDecoded.includes('\u0000') ||
    XML_ILLEGAL_CONTROL_RE.test(entityDecoded)
  ) {
    return true;
  }
  if (UNSAFE_SVG_CONTENT_RE.test(entityDecoded)) return true;
  const controlStripped = entityDecoded.replace(ASCII_CONTROL_STRIP_RE, '');
  if (UNSAFE_SVG_CONTENT_RE.test(controlStripped)) return true;
  const compacted = entityDecoded.replace(CONTROL_AND_SPACE_RE, '');
  return UNSAFE_SVG_CONTENT_RE.test(compacted);
}

function isValidStrictBase64(cleanBase64: string): boolean {
  if (!BASE64_STRICT_RE.test(cleanBase64)) return false;
  if (cleanBase64.length % 4 === 1) return false;
  if (cleanBase64.includes('=') && cleanBase64.length % 4 !== 0) return false;
  return true;
}

function decodeSafeSvgPayload(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return '';
  const meta = dataUrl
    .slice(0, commaIdx)
    .replace(CONTROL_AND_SPACE_RE, '')
    .toLowerCase();
  const metaParams = meta.split(';').map((s) => s.trim().toLowerCase());
  for (const param of metaParams) {
    if (param.startsWith('charset=')) {
      const charsetValue = param
        .slice('charset='.length)
        .trim()
        .replace(/^['"]+|['"]+$/g, '');
      if (
        charsetValue !== 'utf-8' &&
        charsetValue !== 'utf8' &&
        charsetValue !== 'us-ascii'
      ) {
        return '<script>';
      }
    }
  }
  const payload = dataUrl.slice(commaIdx + 1);
  if (metaParams.includes('base64')) {
    const cleanBase64 = payload.replace(/[ \t\r\n\f\v]+/g, '');
    if (!isValidStrictBase64(cleanBase64)) {
      return '<script>';
    }
    try {
      let bytes: Uint8Array | null = null;
      if (typeof atob === 'function') {
        const binary = atob(cleanBase64);
        bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
      } else if (typeof Buffer !== 'undefined') {
        bytes = new Uint8Array(Buffer.from(cleanBase64, 'base64'));
      }
      if (!bytes) {
        return '';
      }
      if (
        bytes.length >= 2 &&
        ((bytes[0] === 0xff && bytes[1] === 0xfe) ||
          (bytes[0] === 0xfe && bytes[1] === 0xff))
      ) {
        return '<script>';
      }
      if (
        bytes.length >= 4 &&
        bytes[0] === 0x00 &&
        bytes[1] === 0x00 &&
        bytes[2] === 0xfe &&
        bytes[3] === 0xff
      ) {
        return '<script>';
      }
      if (bytes.includes(0)) {
        return '<script>';
      }
      if (typeof TextDecoder === 'function') {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      }
      if (typeof Buffer !== 'undefined') {
        return Buffer.from(bytes).toString('utf8');
      }
      let fallback = '';
      for (let i = 0; i < bytes.length; i += 1) {
        fallback += String.fromCharCode(bytes[i]);
      }
      return fallback;
    } catch {
      return '<script>';
    }
  }
  return payload.replace(/(?:%[0-9a-f]{2})+/gi, (match) => {
    try {
      return decodeURIComponent(match);
    } catch {
      return match.replace(/%([0-9a-f]{2})/gi, (_, hex: string) =>
        String.fromCharCode(Number.parseInt(hex, 16)),
      );
    }
  });
}

export function safeImgSrc(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const compact = trimmed.replace(CONTROL_AND_SPACE_RE, '');
  if (!compact) return null;
  if (DANGEROUS_SCHEME_RE.test(compact)) return null;
  if (/^data:(?:text\/html|application\/)/i.test(compact)) return null;
  if (compact.startsWith('//') || compact.startsWith('/\\')) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (
    trimmed.startsWith('/') &&
    !trimmed.startsWith('//') &&
    !trimmed.startsWith('/\\')
  ) {
    return trimmed;
  }

  if (SAFE_DATA_IMG_RE.test(compact)) {
    const commaIdx = trimmed.indexOf(',');
    const rawHeader = commaIdx >= 0 ? trimmed.slice(0, commaIdx) : trimmed;
    if (ASCII_CONTROL_CHAR_RE.test(rawHeader)) {
      return null;
    }
    if (/^data:image\/svg\+xml/i.test(compact)) {
      const decoded = decodeSafeSvgPayload(trimmed);
      if (isUnsafeSvgPayload(decoded)) {
        return null;
      }
    }
    return trimmed;
  }

  return null;
}

function safeHref(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '#';
  const compact = trimmed.replace(CONTROL_AND_SPACE_RE, '');
  if (!compact) return '#';
  if (DANGEROUS_SCHEME_RE.test(compact) || /^data:/i.test(compact)) {
    return '#';
  }
  if (compact.startsWith('//') || compact.startsWith('/\\')) {
    return '#';
  }
  if (
    trimmed.startsWith('#') ||
    /^https?:\/\//i.test(trimmed) ||
    /^mailto:/i.test(trimmed) ||
    /^tel:/i.test(trimmed) ||
    (trimmed.startsWith('/') &&
      !trimmed.startsWith('//') &&
      !trimmed.startsWith('/\\'))
  ) {
    return trimmed;
  }
  return '#';
}

function safeDocxHref(url: string | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  const compact = trimmed.replace(CONTROL_AND_SPACE_RE, '');
  if (!compact) return null;
  if (DANGEROUS_SCHEME_RE.test(compact) || /^data:/i.test(compact)) {
    return null;
  }
  if (compact.startsWith('//') || compact.startsWith('/\\')) {
    return null;
  }
  if (
    /^https?:\/\//i.test(trimmed) ||
    (trimmed.startsWith('/') &&
      !trimmed.startsWith('//') &&
      !trimmed.startsWith('/\\'))
  ) {
    const sanitized = safeHref(trimmed);
    return sanitized === '#' ? null : sanitized;
  }
  return null;
}

function safeVideoUrl(url?: string | null): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  const compact = trimmed.replace(CONTROL_AND_SPACE_RE, '');
  if (!compact) return null;
  if (DANGEROUS_SCHEME_RE.test(compact) || /^data:/i.test(compact)) {
    return null;
  }
  if (compact.startsWith('//') || compact.startsWith('/\\')) {
    return null;
  }
  if (
    /^https?:\/\//i.test(trimmed) ||
    (trimmed.startsWith('/') &&
      !trimmed.startsWith('//') &&
      !trimmed.startsWith('/\\'))
  ) {
    return trimmed;
  }
  return null;
}

function stripLeadingIndex(title: string): string {
  return title.replace(/^\d+[.)]\s*/, '').trim() || title;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[\da-f]{6}$/i.test(full)) {
    return `rgba(115, 83, 64, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getEffectiveProjectVideoUrl(
  project: ProjectItem,
): string | undefined {
  if (project.mediaType === 'image' || project.productType === 'image') {
    return undefined;
  }
  if (project.videoUrl && project.videoUrl.trim()) {
    return project.videoUrl.trim();
  }
  return undefined;
}

export function isProjectVideoMode(project: ProjectItem): boolean {
  if (project.mediaType === 'image' || project.productType === 'image') {
    return false;
  }
  if (project.mediaType === 'video' || project.productType === 'video') {
    return true;
  }
  return Boolean(project.videoUrl && project.videoUrl.trim());
}

function isDirectVideoFile(url: string): boolean {
  return /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url);
}

function renderVideoMediaHtml(
  project: ProjectItem,
  videoUrl: string,
  embedUrl: string | null,
): string {
  const safeDirect = safeVideoUrl(videoUrl);
  const safeEmbed = safeVideoUrl(embedUrl) ?? safeDirect;
  if (!safeEmbed) {
    return `<div class="project-media-item project-video-card">
    <span class="media-badge">🎬 Video bài tập</span>
    <div class="project-video-footer" style="justify-content:flex-start;padding-top:42px;">
      <span style="font-size:12px;opacity:0.78;">Liên kết video không hợp lệ hoặc không được hỗ trợ nhúng an toàn.</span>
    </div>
  </div>`;
  }

  const linkHref = safeDirect ?? safeEmbed;
  const playerHtml = isDirectVideoFile(safeEmbed)
    ? `<video class="project-video" controls playsInline preload="metadata" src="${escapeHtml(safeEmbed)}"></video>`
    : `<iframe class="project-video-iframe" src="${escapeHtml(safeEmbed)}" title="${escapeHtml(project.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;

  return `<div class="project-media-item project-video-card">
    <span class="media-badge">🎬 Video bài tập</span>
    <div class="project-video-frame">${playerHtml}</div>
    <div class="project-video-footer">
      <a class="pill" style="margin:0;" href="${escapeHtml(linkHref)}" target="_blank" rel="noopener noreferrer">Mở video ↗</a>
    </div>
  </div>`;
}

function renderDocxLink(url: string | undefined, label?: string): string {
  const href = safeDocxHref(url);
  if (!href) return '';
  return `<a class="pill" style="margin:0;text-decoration:none;" href="${escapeHtml(
    href,
  )}" target="_blank" rel="noopener noreferrer">🔗 ${escapeHtml(
    label || 'Mở file DOCX',
  )}</a>`;
}

function decodeDataUrlToBytes(
  dataUrl: string,
): { bytes: Uint8Array; ext: string } | null {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return null;
  const rawHeader = dataUrl.slice(0, commaIdx);
  if (!/^data:/i.test(rawHeader)) return null;
  const headerParts = rawHeader
    .slice(5)
    .replace(CONTROL_AND_SPACE_RE, '')
    .toLowerCase()
    .split(';')
    .filter(Boolean);
  const isBase64 = headerParts.includes('base64');
  const mime =
    headerParts.find((part) => part !== 'base64' && !part.includes('=')) ||
    'application/octet-stream';
  const payload = dataUrl.slice(commaIdx + 1);
  const ext = DATA_MIME_TO_EXT[mime] || 'bin';

  try {
    if (isBase64) {
      const cleanBase64 = payload.replace(/[ \t\r\n\f\v]+/g, '');
      if (!isValidStrictBase64(cleanBase64)) {
        return null;
      }
      const binary =
        typeof atob === 'function'
          ? atob(cleanBase64)
          : Buffer.from(cleanBase64, 'base64').toString('binary');
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return { bytes, ext };
    }
    const decoded = decodeURIComponent(payload);
    return { bytes: new TextEncoder().encode(decoded), ext };
  } catch {
    return null;
  }
}

function collectAssetUrls(baseDoc: PortfolioDocument): string[] {
  const urls = new Set<string>();
  const add = (url?: string) => {
    const trimmed = url?.trim();
    if (trimmed) urls.add(trimmed);
  };

  add(baseDoc.seo.ogImage);
  add(baseDoc.profileOwner?.avatarUrl);
  if (baseDoc.theme.backgroundIllustration?.mode === 'custom') {
    add(baseDoc.theme.backgroundIllustration.customUrl);
  }

  for (const sec of baseDoc.sections) {
    if (sec.type === 'hero') {
      add(sec.avatar.url);
      for (const dec of sec.decorations ?? []) {
        add(dec.assetUrl);
      }
    } else if (sec.type === 'skills') {
      for (const cat of sec.categories) {
        for (const skill of cat.skills) {
          add(skill.iconUrl);
        }
      }
    } else if (sec.type === 'projects') {
      for (const proj of sec.projects) {
        for (const media of proj.media) {
          add(media.url);
        }
      }
    }
  }

  return Array.from(urls);
}

export async function collectBetaAssets(
  baseDoc: PortfolioDocument,
): Promise<Map<string, BetaCollectedAsset>> {
  const assetMap = new Map<string, BetaCollectedAsset>();
  const urls = collectAssetUrls(baseDoc);
  let counter = 1;

  for (const originalUrl of urls) {
    const safeUrl = safeImgSrc(originalUrl);
    if (!safeUrl) {
      continue;
    }

    if (safeUrl.startsWith('data:')) {
      const decoded = decodeDataUrlToBytes(safeUrl);
      if (decoded) {
        const zipPath = `assets/images/${counter++}-embedded.${decoded.ext}`;
        assetMap.set(originalUrl, {
          originalUrl,
          bundleRelPath: `./${zipPath}`,
          zipPath,
          data: decoded.bytes,
        });
      }
      continue;
    }

    if (
      safeUrl.startsWith('/') &&
      typeof window !== 'undefined' &&
      typeof fetch === 'function'
    ) {
      try {
        const response = await fetch(safeUrl);
        if (!response.ok) continue;
        const arrayBuf = await response.arrayBuffer();
        const rawBase =
          safeUrl.split('?')[0].split('#')[0].split('/').pop() ||
          'asset.bin';
        const safeBase = rawBase.replace(/[^a-zA-Z0-9._-]/g, '-');
        const zipPath = `assets/images/${counter++}-${safeBase}`;
        assetMap.set(originalUrl, {
          originalUrl,
          bundleRelPath: `./${zipPath}`,
          zipPath,
          data: new Uint8Array(arrayBuf),
        });
      } catch {
        // Offline/non-browser fallback retains original URL cleanly
      }
    }
  }

  return assetMap;
}

export function buildDefaultBetaMotionAssets(
  config: BetaMotionConfig,
): BetaMotionAssets {
  return buildBetaStandaloneMotionAssets(config);
}

function renderBetaStylesheet(doc: BetaPortfolioDocument): string {
  const base = doc.base;
  const theme = base.theme;
  const primary = safeCssColor(theme.primaryColor, '#735340');
  const secondary = safeCssColor(theme.secondaryColor, '#5D4037');
  const bg = safeCssColor(theme.backgroundColor, '#FFF3E6');
  const surface = safeCssColor(theme.surfaceColor, '#FFFFFF');
  const text = safeCssColor(theme.textColor, '#3E2723');
  const muted = safeCssColor(
    (theme as typeof theme & { mutedColor?: string }).mutedColor,
    '#6B7280',
  );
  const headingFont = safeFontFamily(theme.headingFont) ?? '"Playfair Display"';
  const bodyFont = safeFontFamily(theme.bodyFont) ?? '"Be Vietnam Pro"';
  const radius =
    theme.borderRadius === 'none'
      ? '0px'
      : theme.borderRadius === 'sm'
        ? '8px'
        : theme.borderRadius === 'md'
          ? '14px'
          : theme.borderRadius === 'full'
            ? '28px'
            : '20px';

  return `
:root {
  --primary: ${primary};
  --secondary: ${secondary};
  --bg: ${bg};
  --surface: ${surface};
  --text: ${text};
  --muted: ${muted};
  --font-heading: ${headingFont}, Georgia, serif;
  --font-body: ${bodyFont}, system-ui, -apple-system, sans-serif;
  --radius: ${radius};
}
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: ${doc.motion.transitionPreset === 'smooth-scroll' ? 'smooth' : 'auto'}; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-body);
  line-height: 1.65;
  overflow-x: hidden;
}
h1, h2, h3, .font-editorial { font-family: var(--font-heading); }
.beta-export-section h1, .beta-export-section h2, .beta-export-section h3 {
  color: var(--section-heading, inherit);
  font-family: var(--section-heading-font, var(--font-heading));
}
a { color: var(--primary); }
.portfolio-export-root { position: relative; min-height: 100vh; }
.portfolio-export-background {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
}
.portfolio-export-background-art {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(var(--background-blur, 0px));
}
.portfolio-export-background[data-background-position="top-right"] {
  display: flex;
  justify-content: flex-end;
  align-items: flex-start;
}
.portfolio-export-background[data-background-position="bottom-left"] {
  display: flex;
  justify-content: flex-start;
  align-items: flex-end;
}
.portfolio-export-background[data-background-position="center"] {
  display: flex;
  justify-content: center;
  align-items: center;
}
.portfolio-export-background[data-background-position="pattern-repeat"] {
  background-repeat: repeat;
  background-size: 180px 180px;
}
.portfolio-export-background[data-background-position="top-right"] svg,
.portfolio-export-background[data-background-position="bottom-left"] svg,
.portfolio-export-background[data-background-position="center"] svg {
  width: 65% !important;
  height: 65% !important;
}
.portfolio-export-background[data-background-position="pattern-repeat"] svg {
  width: 180px !important;
  height: 180px !important;
}
.portfolio-export-background svg {
  filter: blur(var(--background-blur, 0px));
}
.nav {
  position: sticky;
  top: 0;
  z-index: 40;
  background: color-mix(in srgb, var(--surface) 88%, transparent);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid ${hexToRgba(primary, 0.16)};
}
.nav-inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 12px 20px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.nav-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.nav-links a {
  text-decoration: none;
  font-size: 13px;
  font-weight: 600;
  padding: 5px 12px;
  border-radius: 999px;
  color: var(--text);
}
.nav-links a.active, .nav-links a:hover {
  background: var(--primary);
  color: #fff;
}
.beta-export-toc {
  position: relative;
  z-index: 30;
  max-width: 1120px;
  margin: 0 auto;
  padding: 10px 20px;
}
.beta-export-toc--floating {
  position: sticky;
  top: 12px;
  width: max-content;
  max-width: calc(100vw - 24px);
  margin: 12px 20px;
  padding: 0;
}
.beta-export-toc--right { margin-left: auto; }
.beta-export-toc summary {
  cursor: pointer;
  border: 1px solid ${hexToRgba(primary, 0.2)};
  border-radius: 999px;
  background: var(--surface);
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 700;
}
.beta-export-toc ul {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}
.beta-export-toc--floating ul {
  display: grid;
  gap: 4px;
  min-width: 180px;
  max-height: 60vh;
  overflow: auto;
  border: 1px solid ${hexToRgba(primary, 0.2)};
  border-radius: 12px;
  background: var(--surface);
  padding: 8px;
}
.beta-export-toc a {
  display: block;
  max-width: 100%;
  overflow-wrap: anywhere;
  border-radius: 999px;
  padding: 6px 12px;
  color: var(--text);
  font-size: 12px;
  text-decoration: none;
}
.beta-export-toc--pill a {
  background: var(--text);
  color: var(--surface);
}
.beta-export-toc--outline a { border: 1px solid ${hexToRgba(primary, 0.3)}; }
.beta-export-toc--minimal a { border-radius: 6px; }
.beta-export-section-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 14px;
}
.beta-export-section-tags span {
  max-width: 100%;
  overflow-wrap: anywhere;
  border: 1px solid color-mix(in srgb, var(--section-accent, var(--primary)) 24%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--section-accent, var(--primary)) 8%, transparent);
  color: var(--section-accent, var(--primary));
  padding: 3px 9px;
  font-size: 11px;
  font-weight: 600;
}
.beta-export-about-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-auto-rows: minmax(32px, auto);
  gap: 12px;
  margin-top: 16px;
}
.beta-export-about-card {
  grid-column: span 6;
  min-width: 0;
  border: 1px solid color-mix(in srgb, var(--section-accent, var(--primary)) 22%, transparent);
  border-radius: var(--radius);
  background: var(--section-surface, var(--surface));
  padding: 16px;
}
.beta-export-about-card[data-about-positioned="false"] { grid-row: auto; }
[data-about-layout="story-card"] .beta-export-about-card[data-about-positioned="false"],
[data-about-layout="editorial-poster"] .beta-export-about-card[data-about-positioned="false"] {
  grid-column: span 12;
}
.beta-export-about-card[data-about-positioned="true"] { min-height: 100%; }
.beta-export-about-card h3 { margin: 0 0 8px; color: var(--section-accent, var(--primary)); }
[data-about-frame="soft"] .beta-export-about-card { border-radius: 20px; box-shadow: 0 6px 20px -14px var(--section-accent, var(--primary)); }
[data-about-frame="glass"] .beta-export-about-card {
  border-radius: 24px;
  background: color-mix(in srgb, var(--section-surface, var(--surface)) 75%, transparent);
  backdrop-filter: blur(12px);
  box-shadow: 0 12px 32px -22px var(--section-accent, var(--primary));
}
[data-about-frame="elevated"] .beta-export-about-card { box-shadow: 0 16px 32px -18px var(--section-accent, var(--primary)); }
[data-about-frame="outline"] .beta-export-about-card { border-width: 2px; }
[data-about-frame="dashed"] .beta-export-about-card { border: 2px dashed var(--section-accent, var(--primary)); }
[data-about-frame="editorial"] .beta-export-about-card { border-width: 0 0 0 4px; border-radius: 0; }
.beta-export-section[data-section-motif="geometric-dots"] {
  background-image: radial-gradient(color-mix(in srgb, var(--section-accent, var(--primary)) 12%, transparent) 1px, transparent 1px);
  background-size: 18px 18px;
}
[data-section-motif="soft-paper-waves"] { background-image: radial-gradient(ellipse at top, color-mix(in srgb, var(--section-accent, var(--primary)) 8%, transparent), transparent 70%); }
.btn-print {
  border: 1px solid var(--primary);
  background: var(--primary);
  color: #fff;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.container {
  position: relative;
  z-index: 1;
  max-width: 1120px;
  margin: 0 auto;
  padding: 32px 20px 64px;
}
section { padding: 32px 0; }
.surface-block, .chapter-article {
  background: var(--surface);
  border: 1px solid ${hexToRgba(primary, 0.18)};
  border-radius: var(--radius);
  padding: clamp(20px, 3vw, 32px);
  margin-bottom: 24px;
  box-shadow: ${doc.motion.cardElevation ? `0 14px 32px -18px ${hexToRgba(primary, 0.25)}` : 'none'};
}
.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 28px;
  align-items: center;
}
.hero-avatar {
  width: 100%;
  max-width: 320px;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  border-radius: var(--radius);
  border: 2px solid ${hexToRgba(primary, 0.25)};
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid ${hexToRgba(primary, 0.28)};
  background: ${hexToRgba(primary, 0.08)};
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
}
.btn-outline {
  border: 1px solid var(--primary);
  background: transparent;
  color: var(--primary);
  border-radius: 999px;
  padding: 7px 14px;
  font-size: 12px;
  font-weight: 700;
}
.section-heading {
  font-size: clamp(24px, 3.5vw, 36px);
  margin: 0 0 14px;
  color: var(--primary);
}
.highlights-grid, .skills-grid, .conclusion-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  margin-top: 16px;
}
.highlight-card, .skill-card, .conclusion-card {
  background: var(--surface);
  border: 1px solid ${hexToRgba(primary, 0.18)};
  border-radius: var(--radius);
  padding: 18px;
}
.chapter-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
}
.chapter-num {
  font-size: 28px;
  font-weight: 800;
  color: var(--primary);
}
.chapter-eyebrow {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--secondary);
}
.chapter-title {
  margin: 6px 0 0;
  font-size: clamp(20px, 2.5vw, 28px);
  color: var(--text);
}
.chapter-label {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: var(--primary);
  text-transform: uppercase;
}
.project-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 24px;
  align-items: start;
}
.project-grid.no-media {
  grid-template-columns: 1fr;
}
.project-media-stack {
  display: grid;
  gap: 14px;
}
.project-media-item {
  position: relative;
  border-radius: var(--radius);
  overflow: hidden;
  border: 1px solid ${hexToRgba(primary, 0.18)};
  background: var(--bg);
}
.project-img {
  display: block;
  width: 100%;
  max-height: 360px;
  object-fit: cover;
}
.project-video-frame {
  aspect-ratio: 16 / 9;
  width: 100%;
  background: #0f172a;
}
.project-video, .project-video-iframe {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}
.project-video-footer {
  padding: 10px 12px;
  display: flex;
  justify-content: flex-end;
}
.media-badge {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 2;
  background: rgba(15, 23, 42, 0.78);
  color: #fff;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}
.takeaway-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 6px;
}
.takeaway-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--primary);
  margin-right: 6px;
}
.metrics-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}
.metric-chip {
  padding: 6px 12px;
  border-radius: 12px;
  background: ${hexToRgba(primary, 0.08)};
  font-size: 12px;
}
.prompt-compare-box {
  margin-top: 14px;
  padding: 14px;
  border-radius: 14px;
  border: 1px dashed ${hexToRgba(primary, 0.35)};
  background: ${hexToRgba(primary, 0.04)};
  font-size: 13px;
}
.conclusion-panels {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
  margin-top: 18px;
}
.conclusion-panel {
  background: var(--surface);
  border: 1px solid ${hexToRgba(primary, 0.2)};
  border-radius: var(--radius);
  padding: 18px;
}
.conclusion-closing-note {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid ${hexToRgba(primary, 0.2)};
  font-size: 12px;
  opacity: 0.85;
}
.contact-box {
  background: var(--primary);
  color: #fff;
  border-radius: var(--radius);
  padding: clamp(22px, 4vw, 36px);
}
.contact-box a { color: #fff; }
/* Medical Ruby parity */
.medical-ruby-hero { padding: 12px 0 24px; }
.medical-ribbon {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--primary);
  color: #fff;
  padding: 6px 18px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  margin-bottom: 18px;
  border: 1.5px solid #C29B38;
}
.medical-syllabus-box {
  border: 1.5px solid ${hexToRgba(primary, 0.25)};
  border-radius: 18px;
  padding: 16px;
  background: var(--surface);
  margin-top: 18px;
}
.medical-syllabus-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid ${hexToRgba(primary, 0.18)};
  padding-bottom: 8px;
  margin-bottom: 10px;
}
.medical-pill {
  font-size: 10px;
  font-weight: 700;
  color: #854D0E;
  background: #FEF3C7;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid #FCD34D;
}
.medical-syllabus-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 8px;
  font-size: 12px;
}
.medical-syllabus-item {
  padding: 8px 10px;
  border-radius: 8px;
  background: ${hexToRgba(primary, 0.05)};
  border: 1px solid ${hexToRgba(primary, 0.12)};
}
.medical-arch-frame {
  position: relative;
  border-radius: 160px 160px 24px 24px;
  border: 4px solid var(--primary);
  padding: 4px;
  background: var(--surface);
  box-shadow: 0 0 0 2px #C29B38, 0 16px 36px -10px rgba(123, 17, 19, 0.35);
}
.medical-frame-badge {
  position: absolute;
  bottom: -12px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--primary);
  color: #fff;
  border: 1.5px solid #C29B38;
  padding: 4px 14px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}
@media (max-width: 768px) {
  .hero-grid, .project-grid { grid-template-columns: 1fr; }
  .beta-export-about-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .beta-export-about-card { grid-column: span 2 !important; grid-row: auto !important; }
  .beta-export-toc--floating { margin-right: 12px; margin-left: 12px; }
}
@media print {
  .no-print { display: none !important; }
}
`;
}

function renderSectionAppearanceAttributes(
  section: PortfolioSection,
  className = 'beta-export-section',
): string {
  const styles = [
    section.accentColor &&
      `--section-accent:${safeCssColor(section.accentColor, 'var(--primary)')}`,
    section.backgroundColor &&
      `background-color:${safeCssColor(section.backgroundColor, 'transparent')}`,
    section.surfaceColor &&
      `--section-surface:${safeCssColor(section.surfaceColor, 'var(--surface)')}`,
    section.textColor &&
      `color:${safeCssColor(section.textColor, 'var(--text)')}`,
    section.headingColor &&
      `--section-heading:${safeCssColor(section.headingColor, 'var(--primary)')}`,
    section.headingFont &&
      `--section-heading-font:${safeFontFamily(section.headingFont) ?? 'var(--font-heading)'}`,
    section.bodyFont &&
      `font-family:${safeFontFamily(section.bodyFont) ?? 'var(--font-body)'}`,
  ]
    .filter(Boolean)
    .join(';');
  return `class="${className}" data-section-motif="${escapeHtml(section.motif ?? 'none')}"${styles ? ` style="${styles}"` : ''}`;
}

function renderSectionTagsHtml(section: PortfolioSection): string {
  if (!section.tags?.length) return '';
  return `<div class="beta-export-section-tags" aria-label="Thẻ mục">${section.tags
    .map((tag) => `<span>#${escapeHtml(tag)}</span>`)
    .join('')}</div>`;
}

function renderSectionHeadingHtml(
  section: PortfolioSection,
  title: string,
): string {
  const styles = [
    section.headingColor &&
      `color:${safeCssColor(section.headingColor, 'var(--primary)')}`,
    section.headingFont &&
      `font-family:${safeFontFamily(section.headingFont) ?? 'var(--font-heading)'}`,
  ]
    .filter(Boolean)
    .join(';');
  return `<h2 class="section-heading"${styles ? ` style="${styles}"` : ''}>${escapeHtml(title)}</h2>`;
}

function renderTableOfContentsHtml(
  sections: PortfolioSection[],
  config: TableOfContentsConfig,
): string {
  const seen = new Set<PortfolioSection['type']>();
  const items = sections.flatMap((section) => {
    if (seen.has(section.type)) return [];
    seen.add(section.type);
    const label =
      'title' in section && section.title.trim()
        ? section.title.trim()
        : NAV_LABELS[section.type] ?? section.type;
    return [{ id: section.type, label }];
  });
  if (!items.length) return '';

  const links = items
    .map(
      ({ id, label }) =>
        `<li><a href="#${id}">${escapeHtml(label)}</a></li>`,
    )
    .join('');
  const classes = `beta-export-toc beta-export-toc--${config.placement} beta-export-toc--${config.side} beta-export-toc--${config.style}`;
  const attributes = `class="${classes}" data-placement="${config.placement}" data-side="${config.side}" data-style="${config.style}"`;
  if (config.placement === 'top') {
    return `<nav ${attributes} aria-label="Mục lục portfolio"><ul>${links}</ul></nav>`;
  }
  return `<details ${attributes}><summary>Mục lục</summary><nav aria-label="Mục lục portfolio"><ul>${links}</ul></nav></details>`;
}

function renderHeroSectionHtml(
  hero: HeroSection,
  resolveSrc: (url: string) => string,
  templateId: TemplateId,
  forceTemplateVariants = false,
): string {
  const defaultVariants = getArchetypeDefaultVariants(templateId);
  const activeHeroVariant = forceTemplateVariants
    ? defaultVariants.hero
    : hero.variant || defaultVariants.hero;
  const isMedicalRuby = activeHeroVariant === 'medical-arch';
  const safeAvatarUrl = safeImgSrc(hero.avatar.url);
  const showAvatar = hero.showAvatar !== false && Boolean(safeAvatarUrl);
  const customText = (key: string, fallback: string) => {
    const val = hero.customTexts?.[key];
    return val !== undefined && val !== '' ? escapeHtml(val) : fallback;
  };

  if (isMedicalRuby) {
    return `<section id="hero" ${renderSectionAppearanceAttributes(hero)} data-beta-reveal>
      <div class="medical-ruby-hero">
        <div class="medical-ribbon">
          <span>🏆 ${customText('hero_med_badge', 'HỒ SƠ NĂNG LỰC DƯỢC HỌC • CHUẨN GMP/GSP • CLINICAL PHARMACY')}</span>
        </div>
        <div class="hero-grid">
          <div>
            <p class="chapter-eyebrow">${customText('hero_med_eyebrow', 'DƯỢC SĨ ĐẠI HỌC • NGHIÊN CỨU &amp; BÀO CHẾ')}</p>
            <h1 class="font-editorial" style="font-size:clamp(32px,5vw,52px);margin:10px 0;">${escapeHtml(hero.fullName)}</h1>
            <p style="font-size:18px;font-weight:600;font-style:italic;color:var(--primary);margin:0 0 12px;">${escapeHtml(hero.roleTitle)}</p>
            <p style="margin:0 0 18px;">${escapeHtml(hero.shortBio)}</p>
            <div class="medical-syllabus-box">
              <div class="medical-syllabus-header">
                <span style="font-weight:700;color:var(--primary);font-size:12px;">📖 ${customText('hero_med_syllabus_title', 'MỤC LỤC HỒ SƠ CHUYÊN MÔN DƯỢC')}</span>
                <span class="medical-pill">${customText('hero_med_syllabus_badge', 'SYLLABUS 2024')}</span>
              </div>
              <div class="medical-syllabus-grid">
                <div class="medical-syllabus-item"><strong>01.</strong> ${customText('hero_med_item_1', 'Lý lịch Dược sĩ &amp; Y đức')}</div>
                <div class="medical-syllabus-item"><strong>02.</strong> ${customText('hero_med_item_2', 'Chuyên môn Lâm sàng &amp; Bào chế')}</div>
                <div class="medical-syllabus-item"><strong>03.</strong> ${customText('hero_med_item_3', 'Đề tài &amp; Dự án trọng điểm')}</div>
                <div class="medical-syllabus-item"><strong>04.</strong> ${customText('hero_med_item_4', 'Chứng chỉ &amp; Tiêu chuẩn GMP')}</div>
              </div>
            </div>
          </div>
          <div style="display:flex;justify-content:center;">
            ${
              showAvatar && safeAvatarUrl
                ? `<div class="medical-arch-frame">
                    <img src="${escapeHtml(resolveSrc(safeAvatarUrl))}" alt="${escapeHtml(hero.fullName)}" style="width:100%;max-width:300px;height:390px;object-fit:cover;border-radius:156px 156px 20px 20px;" />
                    <div class="medical-frame-badge">${customText('hero_med_avatar_badge', 'TIÊU CHUẨN GMP/GSP • BỘ Y TẾ')}</div>
                  </div>`
                : ''
            }
          </div>
        </div>
      </div>
    </section>`;
  }

  return `<section id="hero" ${renderSectionAppearanceAttributes(hero, 'surface-block beta-export-section')} data-beta-reveal>
    <div class="hero-grid">
      <div>
        <p class="chapter-eyebrow">${escapeHtml(hero.headline)}</p>
        <h1 class="font-editorial" style="font-size:clamp(30px,5vw,48px);margin:10px 0;">${escapeHtml(hero.fullName)}</h1>
        <p style="font-size:17px;font-weight:600;color:var(--primary);margin:0 0 12px;">${escapeHtml(hero.roleTitle)}</p>
        <p style="margin:0 0 16px;">${escapeHtml(hero.shortBio)}</p>
        ${renderSectionTagsHtml(hero)}
        ${
          hero.quickTags.length
            ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;">${hero.quickTags
                .map((tag) => `<span class="pill">#${escapeHtml(tag)}</span>`)
                .join('')}</div>`
            : ''
        }
        ${
          hero.ctaButtons.length
            ? `<div style="display:flex;flex-wrap:wrap;gap:10px;">${hero.ctaButtons
                .map(
                  (btn) =>
                    `<a href="${escapeHtml(safeHref(btn.href))}" class="pill" style="text-decoration:none;">${escapeHtml(btn.label)}</a>`,
                )
                .join('')}</div>`
            : ''
        }
      </div>
      ${
        showAvatar && safeAvatarUrl
          ? `<div style="display:flex;justify-content:center;">
              <img class="hero-avatar" src="${escapeHtml(resolveSrc(safeAvatarUrl))}" alt="${escapeHtml(hero.fullName)}" />
            </div>`
          : ''
      }
    </div>
  </section>`;
}

function renderAboutSectionHtml(about: AboutSection): string {
  const hiddenContactFields = new Set(about.contactInfo.hiddenFields ?? []);
  const contactDetails = [
    !hiddenContactFields.has('email') && about.contactInfo.email
      ? `Email: ${escapeHtml(about.contactInfo.email)}`
      : '',
    !hiddenContactFields.has('phone') && about.contactInfo.phone
      ? `Điện thoại: ${escapeHtml(about.contactInfo.phone)}`
      : '',
    !hiddenContactFields.has('location') && about.contactInfo.location
      ? `Địa điểm: ${escapeHtml(about.contactInfo.location)}`
      : '',
    !hiddenContactFields.has('website') && about.contactInfo.website
      ? `Website: ${escapeHtml(about.contactInfo.website)}`
      : '',
    ...(about.contactInfo.customItems ?? []).map(
      (item) => `${escapeHtml(item.label)}: ${escapeHtml(item.value)}`,
    ),
  ].filter(
    (value): value is string => typeof value === 'string' && value.length > 0,
  );
  const cardContent = {
    contact: contactDetails.length ? contactDetails.join('<br />') : '',
    education: [
      about.educationSchool,
      about.educationDegree,
      about.educationPeriod,
    ]
      .filter(
        (value): value is string =>
          typeof value === 'string' && value.length > 0,
      )
      .map(escapeHtml)
      .join('<br />'),
    learningGoals: about.learningGoals ? escapeHtml(about.learningGoals) : '',
    portfolioObjective: about.portfolioObjective
      ? escapeHtml(about.portfolioObjective)
      : '',
  };
  const cardIds = [
    ...(about.cardOrder ?? []),
    'contact',
    'education',
    'learningGoals',
    'portfolioObjective',
  ].filter(
    (id, index, list): id is keyof typeof cardContent =>
      id in cardContent && list.indexOf(id) === index,
  );
  const cardsHtml = cardIds
    .filter((id) => cardContent[id])
    .map((id) => {
      const position = about.cardPositions?.[id];
      const column = position
        ? Math.max(0, Math.min(11, Math.trunc(position.column)))
        : 0;
      const row = position
        ? Math.max(0, Math.min(100, Math.trunc(position.row)))
        : 0;
      const width = position
        ? Math.max(1, Math.min(12 - column, Math.trunc(position.width)))
        : 6;
      const height = position
        ? Math.max(1, Math.min(12, Math.trunc(position.height)))
        : 1;
      const positionStyle = position
        ? `grid-column:${column + 1} / span ${width};grid-row:${row + 1} / span ${height};`
        : '';
      const headingStyle = about.cardHeadingFont
        ? `font-family:${safeFontFamily(about.cardHeadingFont) ?? 'var(--font-heading)'};`
        : '';
      const bodyStyle = about.cardBodyFont
        ? `font-family:${safeFontFamily(about.cardBodyFont) ?? 'var(--font-body)'};`
        : '';
      const title =
        about.cardTitles?.[id] ??
        ({
          contact: 'Thông tin liên hệ',
          education: 'Đào tạo',
          learningGoals: 'Mục tiêu học tập',
          portfolioObjective: 'Mục tiêu Portfolio',
        } as const)[id];
      return `<article class="beta-export-about-card" data-about-card="${id}" data-about-positioned="${position ? 'true' : 'false'}" style="${positionStyle}">
        <h3 style="${headingStyle}">${escapeHtml(title)}</h3>
        <div style="${bodyStyle}white-space:pre-line;overflow-wrap:anywhere;">${cardContent[id]}</div>
      </article>`;
    })
    .join('');
  const aboutFrame = about.cardFrame ?? 'template';

  return `<section id="about" ${renderSectionAppearanceAttributes(about, 'surface-block beta-export-section')} data-about-layout="${escapeHtml(about.variant)}" data-about-frame="${escapeHtml(aboutFrame)}" data-beta-reveal>
    ${renderSectionHeadingHtml(about, about.title)}
    ${renderSectionTagsHtml(about)}
    <p>${escapeHtml(about.biography)}</p>
    ${
      about.highlights.length
        ? `<div class="highlights-grid">${about.highlights
            .map(
              (item) =>
                `<div class="highlight-card"><div class="chapter-eyebrow">${escapeHtml(item.label)}</div><strong style="font-size:17px;">${escapeHtml(item.value)}</strong></div>`,
            )
            .join('')}</div>`
        : ''
    }
    ${cardsHtml ? `<div class="beta-export-about-grid">${cardsHtml}</div>` : ''}
  </section>`;
}

function renderSkillsSectionHtml(skills: SkillsSection): string {
  return `<section id="skills" ${renderSectionAppearanceAttributes(skills, 'surface-block beta-export-section')} data-beta-reveal>
    ${renderSectionHeadingHtml(skills, skills.title)}
    ${renderSectionTagsHtml(skills)}
    <div class="skills-grid">
      ${skills.categories
        .map(
          (cat) => `<div class="skill-card">
            <h3 style="margin:0 0 10px;font-size:17px;color:var(--primary);">${escapeHtml(cat.name)}</h3>
            <ul style="margin:0;padding-left:18px;">
              ${cat.skills
                .map(
                  (skill) =>
                    `<li>${escapeHtml(skill.name)}${typeof skill.level === 'number' ? ` <strong>(${skill.level}%)</strong>` : ''}</li>`,
                )
                .join('')}
            </ul>
          </div>`,
        )
        .join('')}
    </div>
  </section>`;
}

function renderExperienceSectionHtml(exp: ExperienceSection): string {
  return `<section id="experience" ${renderSectionAppearanceAttributes(exp, 'surface-block beta-export-section')} data-beta-reveal>
    ${renderSectionHeadingHtml(exp, exp.title)}
    ${renderSectionTagsHtml(exp)}
    ${exp.items
      .map(
        (item) => `<div style="margin-bottom:14px;">
          <strong>${escapeHtml(item.role)}</strong> — ${escapeHtml(item.organization)} <span>(${escapeHtml(item.period)})</span>
          <p style="margin:6px 0 0;">${escapeHtml(item.description)}</p>
        </div>`,
      )
      .join('')}
  </section>`;
}

function renderEducationSectionHtml(edu: EducationSection): string {
  return `<section id="education" ${renderSectionAppearanceAttributes(edu, 'surface-block beta-export-section')} data-beta-reveal>
    ${renderSectionHeadingHtml(edu, edu.title)}
    ${renderSectionTagsHtml(edu)}
    ${edu.items
      .map(
        (item) => `<div style="margin-bottom:12px;">
          <strong>${escapeHtml(item.school)}</strong> — ${escapeHtml(item.degree)} <span>(${escapeHtml(item.period)})</span>
          ${item.details ? `<p style="margin:6px 0 0;">${escapeHtml(item.details)}</p>` : ''}
        </div>`,
      )
      .join('')}
  </section>`;
}

function renderTakeawaysHtml(
  keyTakeaways: string[],
  shape: ProjectItem['takeawayBulletShape'] = 'none',
): string {
  const clean = keyTakeaways.filter((item) => item.trim());
  if (!clean.length) return '';

  const effectiveShape = shape || 'none';
  if (effectiveShape === 'none') {
    return `<ul class="takeaway-list" data-bullet-shape="none">${clean
      .map(
        (item) =>
          `<li style="display:block;padding-left:0;"><p style="margin:0;">${escapeHtml(item)}</p></li>`,
      )
      .join('')}</ul>`;
  }

  const markerHtml =
    effectiveShape === 'hyphen'
      ? '<span style="font-weight:bold;color:var(--primary);margin-right:6px;">—</span>'
      : effectiveShape === 'square'
        ? '<span class="takeaway-dot" style="border-radius:0;"></span>'
        : effectiveShape === 'star'
          ? '<span style="color:var(--primary);font-size:12px;margin-right:6px;">★</span>'
          : effectiveShape === 'check'
            ? '<span style="color:var(--primary);font-weight:bold;font-size:12px;margin-right:6px;">✔</span>'
            : effectiveShape === 'diamond'
              ? '<span style="color:var(--primary);font-size:12px;margin-right:6px;">◆</span>'
              : '<span class="takeaway-dot"></span>';

  return `<ul class="takeaway-list" data-bullet-shape="${effectiveShape}">${clean
    .map(
      (item) =>
        `<li style="display:flex;align-items:flex-start;">${markerHtml}<span>${escapeHtml(item)}</span></li>`,
    )
    .join('')}</ul>`;
}

function renderProjectsSectionHtml(
  projectsSec: ProjectsSection,
  resolveSrc: (url: string) => string,
  templateId: TemplateId,
  forceTemplateVariants = false,
): string {
  const defaultVariants = getArchetypeDefaultVariants(templateId);
  const activeVariant = forceTemplateVariants
    ? defaultVariants.projects
    : projectsSec.variant || defaultVariants.projects;
  const isMedicalRuby = activeVariant === 'medical-spread';
  const sectionTitle = isMedicalRuby
    ? 'Highlight Projects'
    : projectsSec.title;

  return `<section id="projects" ${renderSectionAppearanceAttributes(projectsSec)} data-beta-reveal>
    ${renderSectionHeadingHtml(projectsSec, sectionTitle)}
    ${renderSectionTagsHtml(projectsSec)}
    ${projectsSec.subtitle ? `<p>${escapeHtml(projectsSec.subtitle)}</p>` : ''}
    ${projectsSec.projects
      .map((proj, idx) => {
        const chapterNum = String(idx + 1).padStart(2, '0');
        const videoMode = isProjectVideoMode(proj);
        const effectiveVideoUrl = getEffectiveProjectVideoUrl(proj);
        const videoEmbedUrl = effectiveVideoUrl
          ? parseVideoEmbedUrl(effectiveVideoUrl)
          : null;
        const hasVideoMedia = videoMode && Boolean(effectiveVideoUrl);
        const safeProjectMedia = proj.media
          .map((m) => ({ media: m, safeUrl: safeImgSrc(m.url) }))
          .filter(
            (item): item is { media: ProjectMediaItem; safeUrl: string } =>
              Boolean(item.safeUrl),
          );
        const hasImageMedia = !hasVideoMedia && safeProjectMedia.length > 0;
        const hasMedia = hasVideoMedia || hasImageMedia;

        const mediaHtml = hasVideoMedia && effectiveVideoUrl
          ? `<div class="project-media-stack">${renderVideoMediaHtml(
              proj,
              effectiveVideoUrl,
              videoEmbedUrl,
            )}</div>`
          : hasImageMedia
            ? `<div class="project-media-stack">${safeProjectMedia
                .map(({ media: m, safeUrl }) => {
                  const sourceLabel =
                    m.sourceType === 'docx-extracted'
                      ? '📄 Ảnh từ DOCX'
                      : m.sourceType === 'ai-generated'
                        ? '✨ Ảnh AI'
                        : '🖼️ Ảnh tải lên';
                  return `<div class="project-media-item">
                    <span class="media-badge">${sourceLabel}</span>
                    <img class="project-img" loading="lazy" decoding="async" src="${escapeHtml(resolveSrc(safeUrl))}" alt="${escapeHtml(m.caption || proj.title)}" />
                  </div>`;
                })
                .join('')}</div>`
            : '';

        return `<article id="project-item-${idx}" class="chapter-article" data-beta-reveal>
          <div class="chapter-header">
            ${proj.showChapter !== false ? `<span class="chapter-num font-editorial">${chapterNum}</span>` : ''}
            <div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                ${proj.showChapter !== false ? `<p class="chapter-eyebrow">${escapeHtml(proj.chapterTitle || `CHƯƠNG ${idx + 1} : ${proj.category}`)}</p>` : ''}
                ${proj.showExercise !== false ? `<span class="pill">${escapeHtml(proj.exerciseNumber || `Bài tập ${idx + 1}`)}</span>` : ''}
                ${proj.sourceDocxFileName ? `<span class="pill">📄 ${escapeHtml(proj.sourceDocxFileName)}</span>` : ''}
                ${renderDocxLink(proj.docxUrl, proj.docxLinkLabel)}
                ${(proj.links || []).map((l) => renderDocxLink(l.url, l.label)).join('')}
              </div>
              <h3 class="chapter-title font-editorial">${escapeHtml(proj.title)}</h3>
            </div>
          </div>

          <div class="project-grid ${hasMedia ? '' : 'no-media'}" style="${hasMedia ? '' : 'grid-template-columns: 1fr;'}">
            <div>
              ${
                proj.assignmentBrief ||
                proj.keyTakeaways.some((item) => item.trim())
                  ? `<div style="margin-bottom:16px;">
                      <h4 class="chapter-label">${isMedicalRuby ? 'MỤC TIÊU TRỌNG TÂM' : 'MỤC TIÊU'}</h4>
                      ${proj.assignmentBrief ? `<p style="margin:0 0 10px;">${escapeHtml(proj.assignmentBrief)}</p>` : ''}
                      ${renderTakeawaysHtml(proj.keyTakeaways, proj.takeawayBulletShape)}
                    </div>`
                  : ''
              }
              <div style="margin-bottom:14px;">
                <h4 class="chapter-label">${isMedicalRuby ? 'QUY TRÌNH THỰC HIỆN' : 'QUY TRÌNH &amp; KẾT QUẢ'}</h4>
                <p style="margin:0;">${escapeHtml(proj.summary)}</p>
              </div>
              ${
                proj.showPromptComparison === true && proj.promptComparison
                  ? `<div class="prompt-compare-box">
                      <strong>So sánh Prompt AI:</strong>
                      <p style="margin:6px 0 4px;"><strong>Ban đầu:</strong> ${escapeHtml(proj.promptComparison.initialPrompt)}</p>
                      <p style="margin:4px 0;"><strong>Cải tiến:</strong> ${escapeHtml(proj.promptComparison.improvedPrompt)}</p>
                      <p style="margin:4px 0 0;"><strong>Kết quả AI:</strong> ${escapeHtml(proj.promptComparison.aiOutput)}</p>
                    </div>`
                  : ''
              }
              ${
                proj.metrics.length
                  ? `<div class="metrics-row">${proj.metrics
                      .map(
                        (m) =>
                          `<div class="metric-chip"><span style="color:var(--primary);">${escapeHtml(m.label)}: </span><strong>${escapeHtml(m.value)}</strong></div>`,
                      )
                      .join('')}</div>`
                  : ''
              }
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;">
                <div style="display:flex;flex-wrap:wrap;gap:8px;font-size:12px;font-weight:600;color:var(--primary);">
                  ${proj.tags.map((t) => `<span>#${escapeHtml(t)}</span>`).join('')}
                </div>
                <a class="pill no-print" style="text-decoration:none;" href="projects/project-${idx + 1}.html">Trang riêng ↗</a>
              </div>
            </div>
            ${mediaHtml}
          </div>
        </article>`;
      })
      .join('')}
  </section>`;
}

function renderConclusionHtml(
  config: ConclusionConfig,
  projects: ProjectItem[] = [],
  section?: ContactSection,
): string {
  const accentColor = safeCssColor(config.accentColor) ?? 'var(--primary)';
  const cardBorder = safeCssColor(config.cardBorderColor) ?? 'var(--primary)';

  const cardsHtml = config.cards
    .map((card) => {
      const shape = card.bulletShape || 'none';
      const bulletsHtml = card.bullets.length
        ? shape === 'none'
          ? `<div class="conclusion-card__bullets" data-bullet-shape="none">${card.bullets
              .map(
                (line) =>
                  `<p style="margin:0 0 6px;">${escapeHtml(line)}</p>`,
              )
              .join('')}</div>`
          : `<ul data-bullet-shape="${shape}" style="padding-left:0;list-style:none;margin:10px 0 0;">${card.bullets
              .map((line) => {
                const bulletChar =
                  shape === 'hyphen'
                    ? '— '
                    : shape === 'square'
                      ? '■ '
                      : shape === 'star'
                        ? '★ '
                        : shape === 'check'
                          ? '✔ '
                          : shape === 'diamond'
                            ? '◆ '
                            : '• ';
                return `<li style="display:flex;gap:6px;margin-bottom:6px;"><span style="color:${accentColor};font-weight:700;">${bulletChar}</span><span>${escapeHtml(line)}</span></li>`;
              })
              .join('')}</ul>`
        : '';

      return `<article class="conclusion-card" data-conclusion-card-id="${escapeHtml(card.id)}">
        <p style="margin:0 0 6px;font-weight:700;color:${accentColor};">${escapeHtml(card.number)}</p>
        <h3 style="margin:0 0 8px;">${escapeHtml(card.title)}</h3>
        ${card.body ? `<p style="margin:0;">${escapeHtml(card.body)}</p>` : ''}
        ${bulletsHtml}
      </article>`;
    })
    .join('');

  const projectLinks = config.projectLinks.length
    ? config.projectLinks
    : projects.map((project, index) => ({
        id: project.id || `project-${index + 1}`,
        title: project.title,
        text: '',
        href: `#project-item-${index}`,
      }));

  const projectLinksHtml = projectLinks
    .map((item, idx) => {
      const href = item.href ? safeHref(item.href) : '';
      const label = `${escapeHtml(item.title)}${item.text ? `: ${escapeHtml(item.text)}` : ''}`;
      return `<li><span style="color:${accentColor};font-weight:700;">${String(idx + 1).padStart(2, '0')}.</span> ${href ? `<a href="${escapeHtml(href)}">${label}</a>` : label}</li>`;
    })
    .join('');

  const sectionAppearance = section
    ? renderSectionAppearanceAttributes(
        section,
        'conclusion-export beta-export-section',
      )
    : 'class="conclusion-export"';

  return `<section id="conclusion" ${sectionAppearance} data-conclusion-layout="${config.layout}" data-beta-reveal>
    ${section ? renderSectionTagsHtml(section) : ''}
    <p class="chapter-eyebrow" style="color:${accentColor};">${escapeHtml(config.eyebrow)}</p>
    <h2 class="section-heading">${escapeHtml(config.title)}</h2>
    <div class="conclusion-grid">${cardsHtml}</div>
    <div class="conclusion-panels">
      ${
        projectLinksHtml
          ? `<section class="conclusion-panel" style="border-color:${cardBorder};"><h3>${escapeHtml(config.projectLinksTitle)}</h3><ol>${projectLinksHtml}</ol></section>`
          : ''
      }
    </div>
    ${config.closingNote ? `<p class="conclusion-closing-note">${escapeHtml(config.closingNote)}</p>` : ''}
  </section>`;
}

function renderContactSectionHtml(
  contact: ContactSection,
  about: AboutSection | undefined,
  hero: HeroSection | undefined,
  projects: ProjectItem[] = [],
  profileOwner?: { fullName?: string },
): string {
  const courseInfo = contact.courseInfo;
  const studentName =
    courseInfo?.studentName ||
    profileOwner?.fullName ||
    hero?.fullName ||
    'Sinh viên';
  const studentNamePosition = courseInfo?.studentNamePosition || 'left';
  const studentNameJustify =
    studentNamePosition === 'center'
      ? 'center'
      : studentNamePosition === 'right'
        ? 'flex-end'
        : 'flex-start';
  const studentId = courseInfo?.studentId || '25010001';
  const studentClass = courseInfo?.studentClass || 'K18 - INF2501';
  const courseCode = courseInfo?.courseCode ?? 'INF2501';
  const courseName =
    courseInfo?.courseName ??
    'Nhập môn Công nghệ số và ứng dụng trí tuệ nhân tạo';
  const institution = courseInfo?.institution ?? 'Trường Đại học';

  const footerCourseText = [courseCode, courseName]
    .filter(Boolean)
    .map((s) => escapeHtml(s))
    .join(' - ');

  const courseFooterHtml = `
    <footer data-testid="rubric-course-footer" style="margin-top:32px;border-top:1px solid rgba(0,0,0,0.1);background:#1c1917;padding:16px 24px;color:#d6d3d1;font-size:12px;border-radius:16px;">
      <div style="max-width:1100px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:12px;">
        <div style="display:flex;flex:1 1 55%;flex-wrap:wrap;align-items:center;gap:4px 12px;justify-content:${studentNameJustify};">
          <span style="font-weight:700;color:#fff;font-size:13px;">${escapeHtml(studentName)}</span>
          <span style="background:#292524;padding:2px 8px;border-radius:4px;font-family:monospace;">MSSV: ${escapeHtml(studentId)}</span>
          <span style="color:#a8a29e;">Lớp: ${escapeHtml(studentClass)}</span>
        </div>
        <div style="text-align:right;">
          ${footerCourseText ? `<p style="margin:0;font-weight:600;color:#f5f5f4;">${footerCourseText}</p>` : ''}
          ${institution ? `<p style="margin:2px 0 0;color:#a8a29e;font-size:11px;">${escapeHtml(institution)}</p>` : ''}
        </div>
      </div>
    </footer>`;

  const conclusionHtml = renderConclusionHtml(
    contact.conclusion ?? DEFAULT_CONCLUSION_CONFIG,
    projects,
    contact,
  );

  return `${conclusionHtml}<section id="contact" ${renderSectionAppearanceAttributes(contact)} data-beta-reveal>
    <div class="contact-box">
      <p style="text-transform:uppercase;letter-spacing:0.18em;font-size:12px;opacity:0.85;margin:0;">${escapeHtml(contact.thankYouMessage)}</p>
      <h2 style="margin:8px 0;">${escapeHtml(contact.title)}</h2>
      <p style="opacity:0.92;">${escapeHtml(contact.subtitle)}</p>
      ${
        about?.contactInfo.email
          ? `<p>Email: <a href="mailto:${escapeHtml(about.contactInfo.email)}">${escapeHtml(about.contactInfo.email)}</a></p>`
          : ''
      }
      ${
        about?.contactInfo.location
          ? `<p>Địa điểm: ${escapeHtml(about.contactInfo.location)}</p>`
          : ''
      }
    </div>
    ${courseFooterHtml}
  </section>`;
}

function renderStandaloneProjectPageHtml(
  doc: BetaPortfolioDocument,
  project: ProjectItem,
  projectIndex: number,
  allProjects: ProjectItem[],
  assetMap: Map<string, BetaCollectedAsset>,
): string {
  const resolveSrc = (url: string) => {
    const found = assetMap.get(url);
    return found ? `../${found.zipPath}` : url;
  };
  const projectNumber = projectIndex + 1;
  const previousProject = projectIndex > 0 ? projectIndex - 1 : -1;
  const nextProject =
    projectIndex < allProjects.length - 1 ? projectIndex + 1 : -1;
  const docxHref = safeDocxHref(project.docxUrl);
  const videoMode = isProjectVideoMode(project);
  const effectiveVideoUrl = getEffectiveProjectVideoUrl(project);
  const videoEmbedUrl = effectiveVideoUrl
    ? parseVideoEmbedUrl(effectiveVideoUrl)
    : null;

  const safeProjectMedia = project.media
    .map((m) => ({ media: m, safeUrl: safeImgSrc(m.url) }))
    .filter(
      (item): item is { media: ProjectMediaItem; safeUrl: string } =>
        Boolean(item.safeUrl),
    );

  const mediaHtml =
    videoMode && effectiveVideoUrl
      ? renderVideoMediaHtml(project, effectiveVideoUrl, videoEmbedUrl)
      : safeProjectMedia
          .map(
            ({ media: m, safeUrl }) =>
              `<figure class="project-media-item"><img class="project-img" src="${escapeHtml(resolveSrc(safeUrl))}" alt="${escapeHtml(m.caption || project.title)}" /><figcaption style="padding:10px 12px;font-size:12px;">${escapeHtml(m.caption || project.title)}</figcaption></figure>`,
          )
          .join('');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(project.title)} | ${escapeHtml(doc.base.seo.title)}</title>
  <link rel="stylesheet" href="../assets/styles.css" />
</head>
<body data-beta-archetype="${escapeHtml(doc.betaArchetype)}" data-project-detail="${projectNumber}">
  <main class="container">
    <div class="surface-block" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
      <a class="pill" style="text-decoration:none;" href="../index.html#projects">← Về portfolio</a>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${previousProject >= 0 ? `<a class="pill" style="text-decoration:none;" href="project-${previousProject + 1}.html">← Bài trước</a>` : ''}
        <span class="pill">${String(projectNumber).padStart(2, '0')} / ${String(allProjects.length).padStart(2, '0')}</span>
        ${nextProject >= 0 ? `<a class="pill" style="text-decoration:none;" href="project-${nextProject + 1}.html">Bài tiếp theo →</a>` : ''}
      </div>
    </div>
    <article class="chapter-article">
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <span class="pill">${escapeHtml(project.category)}</span>
        ${project.sourceDocxFileName ? `<span class="pill">DOCX · ${escapeHtml(project.sourceDocxFileName)}</span>` : ''}
        ${docxHref ? `<a class="pill" style="text-decoration:none;" href="${escapeHtml(docxHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(project.docxLinkLabel || 'Mở file DOCX')} ↗</a>` : ''}
        ${(project.links || []).map((l) => renderDocxLink(l.url, l.label)).join('')}
      </div>
      <h1 class="font-editorial" style="margin:0 0 16px;">${escapeHtml(project.title)}</h1>
      <div class="project-grid ${mediaHtml ? '' : 'no-media'}">
        <div>
          ${project.assignmentBrief ? `<h2 class="chapter-label">MỤC TIÊU</h2><p>${escapeHtml(project.assignmentBrief)}</p>` : ''}
          <h2 class="chapter-label">QUY TRÌNH &amp; KẾT QUẢ</h2>
          <p>${escapeHtml(project.summary)}</p>
          ${renderTakeawaysHtml(project.keyTakeaways, project.takeawayBulletShape)}
          ${
            project.showPromptComparison === true && project.promptComparison
              ? `<div class="prompt-compare-box">
                  <strong>So sánh Prompt AI:</strong>
                  <p><strong>Ban đầu:</strong> ${escapeHtml(project.promptComparison.initialPrompt)}</p>
                  <p><strong>Cải tiến:</strong> ${escapeHtml(project.promptComparison.improvedPrompt)}</p>
                  <p><strong>Kết quả AI:</strong> ${escapeHtml(project.promptComparison.aiOutput)}</p>
                </div>`
              : ''
          }
        </div>
        ${mediaHtml ? `<div class="project-media-stack">${mediaHtml}</div>` : ''}
      </div>
    </article>
  </main>
</body>
</html>`;
}

export function exportBetaPortfolioHtml(
  doc: BetaPortfolioDocument,
  options?: BetaExportOptions,
): string {
  const base = doc.base;
  const inlineCss = options?.inlineCss ?? true;
  const assetMap = options?.assetMap ?? new Map<string, BetaCollectedAsset>();
  const resolveSrc = (url: string) => assetMap.get(url)?.bundleRelPath || url;
  const baseTemplateId = resolveBaseTemplateId(doc.betaArchetype);
  const forceTemplateVariants = base.templateId !== baseTemplateId;
  const motionAssets =
    options?.motionAssets ?? buildBetaStandaloneMotionAssets(doc.motion);

  const hero = base.sections.find((s): s is HeroSection => s.type === 'hero');
  const about = base.sections.find((s): s is AboutSection => s.type === 'about');
  const projectsSec = base.sections.find(
    (s): s is ProjectsSection => s.type === 'projects',
  );

  let backgroundLayerHtml = '';
  const background = base.theme.backgroundIllustration;
  if (background && background.mode !== 'none') {
    const opacity = Math.max(0, Math.min(1, background.opacity ?? 0.35));
    const blur = Math.max(0, Math.min(20, background.blur ?? 0));
    const position = background.position ?? 'cover';
    const backgroundAttributes = `data-background-position="${position}" data-background-blur="${blur}"`;
    const backgroundStyle = `opacity:${opacity};--background-blur:${blur}px;`;
    const safeCustomBgUrl = safeImgSrc(background.customUrl);
    if (background.mode === 'custom' && safeCustomBgUrl) {
      const objectPosition =
        position === 'top-right'
          ? 'right top'
          : position === 'bottom-left'
            ? 'left bottom'
            : 'center';
      backgroundLayerHtml = `<div class="portfolio-export-background" ${backgroundAttributes} style="${backgroundStyle}" aria-hidden="true"><img class="portfolio-export-background-art" style="object-position:${objectPosition};" src="${escapeHtml(resolveSrc(safeCustomBgUrl))}" alt="" /></div>`;
    } else if (background.mode === 'preset') {
      const preset = getBackgroundPreset(background.presetId);
      if (preset) {
        const safeBgColor = safeCssColor(base.theme.primaryColor, '#735340');
        backgroundLayerHtml = `<div class="portfolio-export-background" ${backgroundAttributes} style="${backgroundStyle}color:${escapeHtml(safeBgColor)};" aria-hidden="true">${preset.rawSvg.replace('<svg ', '<svg width="100%" height="100%" ')}</div>`;
      }
    }
  }

  const navLinks: Array<{ id: string; label: string }> = [];
  const seenTypes = new Set<string>();
  for (const sec of base.sections) {
    if (seenTypes.has(sec.type)) continue;
    seenTypes.add(sec.type);
    if (sec.type === 'contact') {
      navLinks.push({ id: 'conclusion', label: 'Lời kết' });
    }
    navLinks.push({ id: sec.type, label: NAV_LABELS[sec.type] || sec.type });
  }

  const sectionsHtml = base.sections
    .map((sec) => {
      switch (sec.type) {
        case 'hero':
          return renderHeroSectionHtml(
            sec,
            resolveSrc,
            baseTemplateId,
            forceTemplateVariants,
          );
        case 'about':
          return renderAboutSectionHtml(sec);
        case 'skills':
          return renderSkillsSectionHtml(sec);
        case 'experience':
          return renderExperienceSectionHtml(sec);
        case 'education':
          return renderEducationSectionHtml(sec);
        case 'projects':
          return renderProjectsSectionHtml(
            sec,
            resolveSrc,
            baseTemplateId,
            forceTemplateVariants,
          );
        case 'contact':
          return renderContactSectionHtml(
            sec,
            about,
            hero,
            projectsSec?.projects ?? [],
            base.profileOwner,
          );
      }
    })
    .join('\n');

  const cssBlock = inlineCss
    ? `<style>${renderBetaStylesheet(doc)}\n${motionAssets.css}</style>`
    : `<link rel="stylesheet" href="./assets/styles.css" />\n  <style>${motionAssets.css}</style>`;

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(base.seo.title)}</title>
  <meta name="description" content="${escapeHtml(base.seo.description)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Merriweather:ital,wght@0,400;0,700;1,400&family=Playfair+Display:ital,wght@0,400;0,600;0,700;0,800;1,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
  ${cssBlock}
</head>
<body data-beta-archetype="${escapeHtml(doc.betaArchetype)}" data-reveal-style="${escapeHtml(doc.motion.revealStyle)}" data-transition-preset="${escapeHtml(doc.motion.transitionPreset)}">
  <div class="portfolio-export-root">
    ${backgroundLayerHtml}
    <nav class="nav no-print" aria-label="Điều hướng Portfolio v2">
      <div class="nav-inner">
        <strong class="font-editorial">${escapeHtml(hero?.fullName || base.seo.title)}</strong>
        <div class="nav-links">
          ${navLinks.map((item) => `<a href="#${item.id}">${escapeHtml(item.label)}</a>`).join('')}
          <button type="button" class="btn-print" onclick="window.print()">Xuất PDF</button>
        </div>
      </div>
    </nav>
    ${base.theme.tableOfContents ? renderTableOfContentsHtml(base.sections, base.theme.tableOfContents) : ''}
    <main class="container">
      ${sectionsHtml}
    </main>
  </div>
  <script>${motionAssets.script}</script>
</body>
</html>`;
}

export async function exportBetaPortfolioZip(
  doc: BetaPortfolioDocument,
  options?: Omit<BetaExportOptions, 'inlineCss'>,
): Promise<Blob> {
  const zip = new JSZip();
  const rootDirectory = options?.rootDirectory;
  if (
    rootDirectory !== undefined &&
    !/^[a-z0-9][a-z0-9_-]{0,79}$/.test(rootDirectory)
  ) {
    throw new Error('Thư mục gói ZIP không hợp lệ.');
  }
  const bundle = rootDirectory ? zip.folder(rootDirectory) : zip;
  if (!bundle) throw new Error('Không thể tạo thư mục gói ZIP.');
  const assetMap = options?.assetMap ?? (await collectBetaAssets(doc.base));
  const motionAssets =
    options?.motionAssets ?? buildBetaStandaloneMotionAssets(doc.motion);

  const html = exportBetaPortfolioHtml(doc, {
    inlineCss: false,
    motionAssets,
    assetMap,
  });
  const css = renderBetaStylesheet(doc);

  const mapAssetReferences = (value: unknown): unknown => {
    if (typeof value === 'string') {
      const found = assetMap.get(value);
      return found ? `portfolio-asset:${found.zipPath}` : value;
    }
    if (Array.isArray(value)) {
      return value.map(mapAssetReferences);
    }
    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value).map(([k, v]) => [k, mapAssetReferences(v)]),
      );
    }
    return value;
  };

  const manifest: PortfolioSourceManifest = PortfolioSourceManifestSchema.parse({
    format: PORTFOLIO_SOURCE_FORMAT,
    version: PORTFOLIO_SOURCE_VERSION,
    exportedAt: new Date().toISOString(),
    document: mapAssetReferences({
      ...doc.base,
      templateId: resolveBaseTemplateId(doc.betaArchetype),
    }) as PortfolioDocument,
  });

  bundle.file('index.html', html);
  bundle.file('assets/styles.css', css);
  bundle.file(
    PORTFOLIO_SOURCE_MANIFEST_FILENAME,
    JSON.stringify(manifest, null, 2),
  );

  assetMap.forEach((asset) => {
    bundle.file(asset.zipPath, asset.data, { compression: 'STORE' });
  });

  const projectsSec = doc.base.sections.find(
    (s): s is ProjectsSection => s.type === 'projects',
  );
  if (projectsSec && projectsSec.projects.length > 0) {
    projectsSec.projects.forEach((proj, idx) => {
      const projHtml = renderStandaloneProjectPageHtml(
        doc,
        proj,
        idx,
        projectsSec.projects,
        assetMap,
      );
      bundle.file(`projects/project-${idx + 1}.html`, projHtml);

      if (proj.slug) {
        const safeSlug = sanitizeSlug(proj.slug);
        if (safeSlug && safeSlug !== `project-${idx + 1}`) {
          bundle.file(`projects/${safeSlug}.html`, projHtml);
        }
      }
      if (proj.id) {
        const safeId = sanitizeSlug(proj.id);
        if (safeId && safeId !== `project-${idx + 1}`) {
          bundle.file(`projects/${safeId}.html`, projHtml);
        }
      }
    });
  }

  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}
