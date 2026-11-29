import { safeFontFamily } from './sanitize';

/**
 * Resolves font stacks aligned with `src/app/layout.tsx` Google Font CSS variables
 * (`--font-body`, `--font-playfair`, `--font-lora`, `--font-jakarta`,
 * `--font-merriweather`, `--font-space-grotesk`).
 */
export function getBetaFontStack(fontName?: string | null): string {
  switch (fontName?.trim()) {
    case 'Playfair Display':
      return 'var(--font-playfair), "Playfair Display", Georgia, serif';
    case 'Lora':
      return 'var(--font-lora), "Lora", Georgia, serif';
    case 'Merriweather':
      return 'var(--font-merriweather), "Merriweather", var(--font-lora), Georgia, serif';
    case 'Plus Jakarta Sans':
      return 'var(--font-jakarta), "Plus Jakarta Sans", system-ui, sans-serif';
    case 'Space Grotesk':
      return 'var(--font-space-grotesk), "Space Grotesk", var(--font-jakarta), system-ui, sans-serif';
    case 'Be Vietnam Pro':
      return 'var(--font-body), "Be Vietnam Pro", system-ui, sans-serif';
    default: {
      const sanitized = safeFontFamily(fontName);
      if (sanitized) {
        return `${sanitized}, var(--font-body), "Be Vietnam Pro", system-ui, sans-serif`;
      }
      return 'var(--font-body), "Be Vietnam Pro", system-ui, sans-serif';
    }
  }
}
