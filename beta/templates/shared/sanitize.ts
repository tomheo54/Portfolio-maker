/**
 * URL, CSS, and SVG sanitization utilities for `beta/templates/`.
 * Blocks `javascript:`, `vbscript:`, `data:text/html`, `data:application/`,
 * protocol-relative `//`, backslash `/\`, control-char/whitespace obfuscation,
 * CSS `url()`/`expression()`/`[;{}\r\n]`, and hardened SVG payloads
 * (strict base64, charset allowlist, UTF-16/32 BOM & NUL rejection, fatal UTF-8,
 * entity decoding, XML-illegal control chars, dangerous SVG tags/schemes/@import).
 */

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

  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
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

export function safeHref(url?: string | null): string {
  if (!url || typeof url !== 'string') return '#';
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
    (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\'))
  ) {
    return trimmed;
  }

  return '#';
}

export function safeDocxHref(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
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
    (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\'))
  ) {
    return trimmed;
  }

  return null;
}

export function safeVideoUrl(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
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
    (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\'))
  ) {
    return trimmed;
  }

  return null;
}

export function safeCssColor(value?: string | null, fallback?: string): string | undefined {
  if (!value || typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (/[;{}\r\n]|url\s*\(|expression\s*\(/i.test(trimmed)) {
    return fallback;
  }
  if (
    /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed) ||
    /^(?:rgb|rgba|hsl|hsla)\(\s*[0-9.,%\s/+-]+\s*\)$/i.test(trimmed)
  ) {
    return trimmed;
  }
  return fallback;
}

export function safeFontFamily(value?: string | null, fallback?: string): string | undefined {
  if (!value || typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (/[;{}<>\r\n]|url\s*\(|expression\s*\(/i.test(trimmed)) {
    return fallback;
  }
  if (!/^[a-zA-Z0-9\s,'"-]+$/.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}
