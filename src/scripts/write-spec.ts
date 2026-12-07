import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const url = process.argv[2];
const outDir = process.argv[3];
if (!url || !outDir) process.exit(1);

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1000);

  const data = await page.evaluate(() => {
    const cssVars: Record<string, string> = {};
    const keyframes: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules)) {
          if (rule instanceof CSSKeyframesRule) keyframes.push(rule.cssText.slice(0, 450));
          if (rule instanceof CSSStyleRule && (rule.selectorText === ":root" || rule.selectorText === "body")) {
            for (const p of Array.from(rule.style)) {
              if (p.startsWith("--")) cssVars[p] = rule.style.getPropertyValue(p).trim();
            }
          }
        }
      } catch {}
    }

    const inspect = (el: Element | null) => {
      if (!el) return null;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        text: (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40),
        size: `${Math.round(r.width)}x${Math.round(r.height)}`,
        color: s.color,
        bg: s.backgroundColor,
        font: `${s.fontFamily.split(",")[0].replace(/['"]/g, "")} ${s.fontSize}/${s.fontWeight}`,
        tracking: s.letterSpacing,
        padding: s.padding,
        gap: s.gap,
        border: s.border !== "0px none rgb(0, 0, 0)" ? s.border : "none",
        radius: s.borderRadius,
        shadow: s.boxShadow !== "none" ? s.boxShadow : "none",
        transition: s.transition !== "all 0s ease 0s" ? s.transition : "none",
      };
    };

    const pick = (sel: string, n = 5) =>
      Array.from(document.querySelectorAll(sel))
        .filter((e) => e.getBoundingClientRect().width > 0)
        .slice(0, n)
        .map(inspect);

    return {
      title: document.title,
      cssVars,
      body: inspect(document.body),
      sections: pick("section, [id]", 8),
      headings: pick("h1, h2, h3", 8),
      cards: pick("article, [class*='card'], [class*='project']", 4),
      buttons: pick("header a, header button, nav a, nav button, button", 6),
      keyframes: keyframes.slice(0, 12),
      animations: document.getAnimations().slice(0, 15).map((a) => ({
        name: (a as CSSAnimation).animationName || a.id || "waapi",
        duration: a.effect?.getTiming().duration,
        easing: a.effect?.getTiming().easing,
      })),
    };
  });

  const md = [
    `# Reference Spec — ${data.title || url}`,
    `- **URL:** ${url}`,
    `\n## CSS Variables\n\`\`\`json\n${JSON.stringify(data.cssVars, null, 2)}\n\`\`\``,
    `\n## Body & Sections\n\`\`\`json\n${JSON.stringify({ body: data.body, sections: data.sections }, null, 2)}\n\`\`\``,
    `\n## Headings\n\`\`\`json\n${JSON.stringify(data.headings, null, 2)}\n\`\`\``,
    `\n## Cards & Buttons\n\`\`\`json\n${JSON.stringify({ cards: data.cards, buttons: data.buttons }, null, 2)}\n\`\`\``,
    `\n## Motion & Keyframes\n\`\`\`json\n${JSON.stringify({ animations: data.animations, keyframes: data.keyframes }, null, 2)}\n\`\`\``,
  ].join("\n");

  fs.writeFileSync(path.join(outDir, "spec.md"), md, "utf8");
  await browser.close();
}
main();