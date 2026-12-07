import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const url = process.argv[2];
const outDir = process.argv[3] || "refs/ref-01";

if (!url) {
  console.error("Usage: npx tsx src/scripts/extract-motion.ts <url> [outDir]");
  process.exit(1);
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });

  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1200);

  // 1. Lấy CSS variables, @keyframes, canvas/SVG noise và active WAAPI animations
  const staticMotion = await page.evaluate(() => {
    const keyframes: string[] = [];
    const cssVars: Record<string, string> = {};

    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules)) {
          if (rule instanceof CSSKeyframesRule) {
            keyframes.push(rule.cssText.slice(0, 600));
          } else if (
            rule instanceof CSSStyleRule &&
            (rule.selectorText === ":root" || rule.selectorText === "body")
          ) {
            for (const prop of Array.from(rule.style)) {
              if (prop.startsWith("--")) {
                cssVars[prop] = rule.style.getPropertyValue(prop).trim();
              }
            }
          }
        }
      } catch {
        // Bỏ qua stylesheet khác domain bị chặn CORS
      }
    }

    const activeAnimations = document
      .getAnimations()
      .slice(0, 25)
      .map((anim) => {
        const timing = anim.effect?.getTiming();
        const target = (anim.effect as KeyframeEffect | null)?.target as
          | HTMLElement
          | undefined;
        return {
          name: (anim as CSSAnimation).animationName || anim.id || "waapi",
          tag: target?.tagName,
          className: target?.className?.toString().slice(0, 80),
          duration: timing?.duration,
          easing: timing?.easing,
          iterations: timing?.iterations,
          keyframes: (anim.effect as KeyframeEffect | null)
            ?.getKeyframes()
            ?.slice(0, 4),
        };
      });

    return {
      cssVars,
      keyframes: keyframes.slice(0, 20),
      activeAnimations,
      visualLayers: {
        canvasCount: document.querySelectorAll("canvas").length,
        svgFilters: Array.from(document.querySelectorAll("filter")).map(
          (f) => f.id || f.innerHTML.slice(0, 120)
        ),
        stickyCount: Array.from(document.querySelectorAll("*")).filter(
          (el) => getComputedStyle(el).position === "sticky"
        ).length,
      },
    };
  });

  // 2. Đo hiệu ứng Hover trên các nút và card đầu tiên
  const hoverTargets = await page.locator("a, button, article, [class*='card']").all();
  const hoverDiffs: Array<Record<string, unknown>> = [];

  for (const el of hoverTargets.slice(0, 8)) {
    try {
      if (!(await el.isVisible())) continue;
      const readStyle = () =>
        el.evaluate((node) => {
          const s = getComputedStyle(node);
          return {
            tag: node.tagName,
            text: (node.textContent || "").trim().slice(0, 35),
            transition: s.transition,
            transform: s.transform,
            opacity: s.opacity,
            bg: s.backgroundColor,
            color: s.color,
            borderColor: s.borderColor,
            boxShadow: s.boxShadow,
          };
        });

      const before = await readStyle();
      await el.hover({ timeout: 2000 });
      await page.waitForTimeout(350);
      const after = await readStyle();

      const changed: Record<string, { before: string; after: string }> = {};
      for (const k of [
        "transform",
        "opacity",
        "bg",
        "color",
        "borderColor",
        "boxShadow",
      ] as const) {
        if (before[k] !== after[k]) {
          changed[k] = { before: before[k], after: after[k] };
        }
      }
      if (Object.keys(changed).length > 0) {
        hoverDiffs.push({
          tag: before.tag,
          text: before.text,
          transition: before.transition,
          changed,
        });
      }
    } catch {
      // Bỏ qua phần tử không hover được
    }
  }

  // 3. Đo hiệu ứng thay đổi khi cuộn trang (Scroll Probe) + chụp từng khung
  const totalH = await page.evaluate(() => document.body.scrollHeight);
  const scrollProbes: Array<Record<string, unknown>> = [];
  let idx = 1;

  for (let y = 0; y < totalH; y += 800) {
    await page.evaluate((pos) => window.scrollTo(0, pos), y);
    await page.waitForTimeout(650);
    await page.screenshot({ path: path.join(outDir, `view_${String(idx).padStart(2, "0")}.png`) });

    const animatedInView = await page.evaluate(() =>
      Array.from(document.querySelectorAll("section, [style*='transform'], [style*='opacity']"))
        .slice(0, 15)
        .map((el) => {
          const s = getComputedStyle(el);
          return {
            tag: el.tagName,
            className: el.className?.toString().slice(0, 70),
            inlineStyle: el.getAttribute("style")?.slice(0, 120),
            transform: s.transform !== "none" ? s.transform : undefined,
            transition: s.transition !== "all 0s ease 0s" ? s.transition : undefined,
          };
        })
        .filter((item) => item.inlineStyle || item.transform || item.transition)
    );

    scrollProbes.push({ scrollY: y, animatedInView });
    idx++;
  }

  const report = { url, ...staticMotion, hoverDiffs, scrollProbes };
  fs.writeFileSync(
    path.join(outDir, "motion-spec.json"),
    JSON.stringify(report, null, 2),
    "utf-8"
  );
  await browser.close();
  console.log(`Saved motion-spec.json + ${idx - 1} screenshots to ${outDir}`);
}

main();