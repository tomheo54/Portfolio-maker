/**
 * URL, CSS, and SVG sanitization utilities for `beta/templates/`.
 * Blocks `javascript:`, `vbscript:`, `data:text/html`, `data:application/`,
 * protocol-relative `//`, backslash `/\`, control-char/whitespace obfuscation,
 * CSS `url()`/`expression()`/`[;{}\r\n]`, and unsafe raw SVG `<script>`/`on*=` payloads.
 */

const CONTROL_AND_SPACE_RE = /[\u0000-\u0020\u007F]+/g;
const DANGEROUS_SCHEME_RE = /^(?:javascript|vbscript|file):/i;
const SAFE_DATA_IMG_RE =
  /^data:image\/(png|jpe?g|webp|gif|svg\+xml|avif|x-icon|vnd\.microsoft\.icon)(?:;[a-z0-9.+-]+(?:=[^;,]+)?)*(?:;base64)?,/i;
const UNSAFE_SVG_CONTENT_RE = /<\s*script\b|\bon[a-z]+\s*=|javascript:/i;

function decodeSafeSvgPayload(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return '';
  const meta = dataUrl.slice(0, commaIdx).toLowerCase();
  const payload = dataUrl.slice(commaIdx + 1);
  if (meta.includes(';base64')) {
    try {
      if (typeof atob === 'function') {
        return atob(payload);
      }
      if (typeof Buffer !== 'undefined') {
        return Buffer.from(payload, 'base64').toString('utf8');
      }
    } catch {
      return '<script>';
    }
    return '';
  }
  try {
    return decodeURIComponent(payload);
  } catch {
    return payload;
  }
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
    if (/^data:image\/svg\+xml/i.test(compact)) {
      const decoded = decodeSafeSvgPayload(trimmed);
      if (UNSAFE_SVG_CONTENT_RE.test(decoded)) {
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
