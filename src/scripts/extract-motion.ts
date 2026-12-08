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

  // 1. Lấy CSS variables, nested @keyframes/media rules, transitions và WAAPI timeline
  const staticMotion = await page.evaluate(() => {
    const keyframes: string[] = [];
    const mediaQueries: string[] = [];
    const transitions: Array<Record<string, string>> = [];
    const cssVars: Record<string, string> = {};
    const visitRules = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        try {
          if (rule instanceof CSSKeyframesRule) {
            keyframes.push(`${rule.name}: ${Array.from(rule.cssRules).map((child) => child.cssText).join(" | ")}`.slice(0, 1800));
          } else if (rule instanceof CSSMediaRule) {
            mediaQueries.push(rule.conditionText);
            visitRules(rule.cssRules);
          } else if (rule instanceof CSSGroupingRule) {
            visitRules(rule.cssRules);
          } else if (rule instanceof CSSStyleRule && (rule.selectorText === ":root" || rule.selectorText === "html" || rule.selectorText === "body")) {
            for (const prop of Array.from(rule.style)) {
              if (prop.startsWith("--")) cssVars[prop] = rule.style.getPropertyValue(prop).trim();
            }
          }
        } catch {
          // Bỏ qua stylesheet khác domain bị chặn CORS
        }
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try { visitRules(sheet.cssRules); } catch { /* cross-origin stylesheet */ }
    }

    const allElements = Array.from(document.querySelectorAll<HTMLElement>("body *")).slice(0, 1800);
    for (const element of allElements) {
      const style = getComputedStyle(element);
      if (style.transitionProperty !== "none") {
        transitions.push({
          target: `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}`,
          properties: style.transitionProperty,
          duration: style.transitionDuration,
          easing: style.transitionTimingFunction,
        });
      }
    }

    const readAnimation = (anim: Animation) => {
      const effect = anim.effect as KeyframeEffect | null;
      const timing = effect?.getComputedTiming();
      const target = effect?.target as HTMLElement | null;
      return {
        name: (anim as CSSAnimation).animationName || anim.id || "waapi",
        target: target ? `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ""}` : "unknown",
        className: target?.className?.toString().slice(0, 100),
        duration: timing?.duration,
        easing: timing?.easing,
        iterations: timing?.iterations,
        delay: timing?.delay,
        playState: anim.playState,
        currentTime: anim.currentTime,
        keyframes: effect?.getKeyframes()?.slice(0, 12),
      };
    };

    return {
      cssVars,
      keyframes: Array.from(new Set(keyframes)).slice(0, 80),
      mediaQueries: Array.from(new Set(mediaQueries)).slice(0, 80),
      transitions: transitions.slice(0, 100),
      activeAnimations: typeof document.getAnimations === "function"
        ? document.getAnimations().slice(0, 80).map(readAnimation)
        : [],
      visualLayers: {
        canvasCount: document.querySelectorAll("canvas").length,
        svgFilters: Array.from(document.querySelectorAll("filter")).map((f) => f.id || f.innerHTML.slice(0, 120)),
        stickyCount: allElements.filter((el) => getComputedStyle(el).position === "sticky").length,
        svgCount: document.querySelectorAll("svg").length,
        backdropBlurCount: allElements.filter((el) => getComputedStyle(el).backdropFilter !== "none").length,
      },
    };
  });

  // 2. Đo hover/focus/active trên nhiều target cùng loại, không chỉ target đầu tiên
  const interactionTargets = await page.locator("a, button, [role='button'], article, [class*='card'], input, textarea, select").all();
  const hoverDiffs: Array<Record<string, unknown>> = [];
  const interactionProbes: Array<Record<string, unknown>> = [];

  for (const el of interactionTargets.slice(0, 24)) {
    try {
      if (!(await el.isVisible())) continue;
      const readStyle = () => el.evaluate((node) => {
        const s = getComputedStyle(node);
        return {
          tag: node.tagName,
          text: (node.textContent || (node as HTMLInputElement).value || "").replace(/\s+/g, " ").trim().slice(0, 60),
          transition: s.transition,
          transform: s.transform,
          opacity: s.opacity,
          bg: s.backgroundColor,
          color: s.color,
          borderColor: s.borderColor,
          boxShadow: s.boxShadow,
          filter: s.filter,
          outline: s.outline,
        };
      });

      const before = await readStyle();
      const states: string[] = [];
      await el.hover({ force: true, timeout: 2000 });
      await page.waitForTimeout(250);
      let after = await readStyle();
      if (JSON.stringify(before) !== JSON.stringify(after)) states.push("hover");

      await el.focus();
      await page.waitForTimeout(150);
      after = await readStyle();
      if (JSON.stringify(before) !== JSON.stringify(after)) states.push("focus");

      await page.mouse.down();
      await page.waitForTimeout(100);
      after = await readStyle();
      await page.mouse.up();
      if (JSON.stringify(before) !== JSON.stringify(after)) states.push("active");

      if (states.length > 0) {
        interactionProbes.push({ before, after, states: Array.from(new Set(states)) });
      }
      await page.mouse.move(0, 0);
    } catch {
      // Bỏ qua phần tử không hover/focus được hoặc điều hướng ngoài ý muốn
    }
  }
  // Giữ tên hoverDiffs để các consumer cũ không bị gãy.
  for (const probe of interactionProbes) {
    const before = probe.before as Record<string, string>;
    const after = probe.after as Record<string, string>;
    const changed: Record<string, { before: string; after: string }> = {};
    for (const key of ["transform", "opacity", "bg", "color", "borderColor", "boxShadow", "filter", "outline"] as const) {
      if (before[key] !== after[key]) changed[key] = { before: before[key], after: after[key] };
    }
    if (Object.keys(changed).length > 0) hoverDiffs.push({ tag: before.tag, text: before.text, states: probe.states, transition: before.transition, changed });
  }

  // 3. Đo scroll container thật theo từng mốc 800px, chờ 600ms và chụp viewport
  const scrollInfo = await page.evaluate(() => {
    const candidates = [document.scrollingElement, ...Array.from(document.querySelectorAll<HTMLElement>("body *"))]
      .filter((el): el is HTMLElement => {
        if (!el) return false;
        const style = getComputedStyle(el);
        return (style.overflowY === "auto" || style.overflowY === "scroll") && el.scrollHeight > el.clientHeight + 80;
      });
    const container = candidates.sort((a, b) => b.scrollHeight - a.scrollHeight)[0] || document.documentElement;
    return {
      maxScroll: Math.max(container.scrollHeight - container.clientHeight, 0),
      isDocument: container === document.documentElement,
      name: container === document.documentElement ? "document" : `${container.tagName.toLowerCase()}${container.id ? `#${container.id}` : ""}`,
    };
  });
  const scrollProbes: Array<Record<string, unknown>> = [];
  const scrollPoints = Array.from({ length: Math.floor(scrollInfo.maxScroll / 800) + 1 }, (_, index) => Math.min(index * 800, scrollInfo.maxScroll));
  if (scrollPoints[scrollPoints.length - 1] !== scrollInfo.maxScroll) scrollPoints.push(scrollInfo.maxScroll);

  for (let index = 0; index < scrollPoints.length; index += 1) {
    const y = scrollPoints[index];
    await page.evaluate(({ pos, isDocument }) => {
      const candidates = [document.scrollingElement, ...Array.from(document.querySelectorAll<HTMLElement>("body *"))]
        .filter((el): el is HTMLElement => {
          if (!el) return false;
          const style = getComputedStyle(el);
          return (style.overflowY === "auto" || style.overflowY === "scroll") && el.scrollHeight > el.clientHeight + 80;
        });
      const container = candidates.sort((a, b) => b.scrollHeight - a.scrollHeight)[0] || document.documentElement;
      container.scrollTop = pos;
      if (isDocument) window.scrollTo(0, pos);
    }, { pos: y, isDocument: scrollInfo.isDocument });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(outDir, `view_${String(index).padStart(2, "2")}.png`) });

    const probe = await page.evaluate(({ pos, name }) => {
      const targets = Array.from(document.querySelectorAll<HTMLElement>("header, nav, main h1, main h2, section, article, [class*='hero'], [class*='project'], [class*='card']"))
        .filter((el) => el.getBoundingClientRect().width > 20)
        .slice(0, 60)
        .map((el) => {
          const style = getComputedStyle(el);
          return {
            target: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}`,
            className: typeof el.className === "string" ? el.className.slice(0, 120) : "",
            position: style.position,
            transform: style.transform,
            opacity: style.opacity,
            backgroundColor: style.backgroundColor,
            transition: style.transition,
          };
        });
      const animations = typeof document.getAnimations === "function"
        ? document.getAnimations().slice(0, 80).map((animation) => {
            const effect = animation.effect as KeyframeEffect | null;
            const timing = effect?.getComputedTiming();
            const target = effect?.target as HTMLElement | null;
            return {
              name: (animation as CSSAnimation).animationName || animation.id || "waapi",
              target: target ? `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ""}` : "unknown",
              duration: timing?.duration,
              easing: timing?.easing,
              currentTime: animation.currentTime,
              playState: animation.playState,
            };
          })
        : [];
      return { scrollY: pos, scrollContainer: name, watchedElements: targets, activeAnimations: animations };
    }, { pos: y, name: scrollInfo.name });
    scrollProbes.push(probe);
  }
  const report = {
    url,
    extractedAt: new Date().toISOString(),
    viewport: { width: 1440, height: 900, scrollStep: 800, waitAfterScrollMs: 600 },
    ...staticMotion,
    hoverDiffs,
    interactionProbes,
    scrollInfo,
    scrollProbes,
  };
  fs.writeFileSync(
    path.join(outDir, "motion-spec.json"),
    JSON.stringify(report, null, 2),
    "utf-8"
  );
  await browser.close();
  console.log(`Saved motion-spec.json + ${scrollProbes.length} screenshots to ${outDir}`);
}

main();