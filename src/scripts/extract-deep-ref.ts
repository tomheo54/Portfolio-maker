import { chromium, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/**
 * Deep Reference Extractor for Portfolio Factory
 * Captures:
 *  - Viewport screenshots (desktop scroll checkpoints + mobile check)
 *  - Design tokens (CSS variables, top colors, gradients, borders, radii, shadows)
 *  - Typography scale & loaded Google Fonts / @font-face
 *  - CSS @keyframes + active Web Animations API (document.getAnimations)
 *  - Scroll choreography (sticky/fixed chrome, bg/text color shifts, transform/opacity deltas)
 *  - Hover micro-interaction diffs on nav, buttons, cards, and project rows
 *  - Special visual layers (SVG patterns/filters, Canvas/WebGL, Marquee tracks)
 *  - Section-by-section DOM blueprint (with commercial-bloat flags for student portfolios)
 *  - Auto-generated Turn 1, Turn 2, and Full prompts tailored for Antigravity
 */

interface ColorEntry {
  value: string;
  count: number;
  usage: string;
}

interface TypographySample {
  role: string;
  selector: string;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  lineHeight: string;
  letterSpacing: string;
  textTransform: string;
  color: string;
  sampleText: string;
}

interface KeyframeInfo {
  name: string;
  rules: string[];
}

interface ActiveAnimationInfo {
  name: string;
  target: string;
  duration: string;
  easing: string;
  iterations: string;
  delay: string;
  playState?: string;
  currentTime?: string;
  keyframes?: string[];
}

interface TransitionSample {
  target: string;
  properties: string[];
  duration: string;
  easing: string;
}

interface InteractionProbe {
  role: string;
  selector: string;
  text: string;
  states: Array<"hover" | "focus" | "active">;
  before: Record<string, string>;
  after: Record<string, string>;
  eventEffects: string[];
}

interface ScrollElementSample {
  target: string;
  position: string;
  transform: string;
  opacity: string;
  backgroundColor: string;
  className: string;
}

interface ScrollStateSample {
  percent: number;
  scrollY: number;
  scrollTop: number;
  scrollContainer: string;
  elements: ScrollElementSample[];
  activeAnimations: ActiveAnimationInfo[];
}

interface FixedChromeInfo {
  position: string;
  corner: string;
  tag: string;
  rect: { x: number; y: number; w: number; h: number };
  bg: string;
  border: string;
  backdropFilter: string;
  text: string;
}

interface SectionBlueprint {
  index: number;
  tag: string;
  id: string;
  heading: string;
  heightPx: number;
  heightVh: number;
  bg: string;
  bgImage: string;
  textColor: string;
  layout: string;
  maxWidth: string;
  paddingX: string;
  hasStickyChild: boolean;
  hasCanvas: boolean;
  svgCount: number;
  cardCount: number;
  commercialFlag: string | null;
}

interface ScrollDeltaPoint {
  percent: number;
  scrollY: number;
  bodyBg: string;
  bodyColor: string;
  stickyActive: string[];
  animatedElementsCount: number;
}

interface HoverDiffInfo {
  role: string;
  text: string;
  changes: Record<string, { before: string; after: string }>;
}

interface ExtractedSpec {
  url: string;
  title: string;
  extractedAt: string;
  viewport: { width: number; height: number; scrollHeight: number };
  cssVariables: Record<string, string>;
  palette: ColorEntry[];
  googleFonts: string[];
  typography: TypographySample[];
  fixedChrome: FixedChromeInfo[];
  sections: SectionBlueprint[];
  keyframes: KeyframeInfo[];
  activeAnimations: ActiveAnimationInfo[];
  transitions: TransitionSample[];
  interactionProbes: InteractionProbe[];
  scrollStates: ScrollStateSample[];
  mediaQueries: string[];
  scrollChoreography: ScrollDeltaPoint[];
  hoverDiffs: HoverDiffInfo[];
  specialLayers: {
    canvasCount: number;
    svgCount: number;
    hasNoiseOrGrain: boolean;
    hasMarquee: boolean;
    hasCustomCursor: boolean;
    hasBackdropBlur: boolean;
    hasGridLines: boolean;
  };
  screenshots: {
    allDesktop: string[];
    keyDesktop: string[];
    mobile: string[];
  };
}

function parseArgs() {
  const args = process.argv.slice(2);
  const url = args[0];
  const outDir = args[1] || "refs/ref-custom";
  const templateFile = args[2] || "StudioAtelierTemplate.tsx";

  if (!url) {
    console.error(
      "Usage: npx tsx src/scripts/extract-deep-ref.ts <URL> <OUT_DIR> [TEMPLATE_FILE]"
    );
    process.exit(1);
  }
  return { url, outDir, templateFile };
}

async function waitForPageReady(page: Page) {
  await page.waitForLoadState("domcontentloaded");
  // Polyfill esbuild/tsx keepNames helper inside browser context
  await page.evaluate("window.__name = window.__name || ((t) => t);");
  try {
    await page.waitForLoadState("networkidle", { timeout: 8000 });
  } catch {
    // Sites with continuous animations/streams may never hit networkidle
  }
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 3000)),
      ]);
    }
  });
  await page.waitForTimeout(1200);
}

async function extractStaticAndMotion(page: Page) {
  return page.evaluate(() => {
    const cleanText = (s: string | null | undefined, max = 70) =>
      (s || "").replace(/\s+/g, " ").trim().slice(0, max);

    // 1. CSS Variables on :root & body
    const cssVariables: Record<string, string> = {};
    const rootStyle = getComputedStyle(document.documentElement);
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules || [])) {
          if (
            rule instanceof CSSStyleRule &&
            (rule.selectorText === ":root" ||
              rule.selectorText === "html" ||
              rule.selectorText === "body")
          ) {
            for (let i = 0; i < rule.style.length; i++) {
              const prop = rule.style[i];
              if (prop.startsWith("--")) {
                const val = rootStyle.getPropertyValue(prop).trim();
                if (val && val.length < 120) {
                  cssVariables[prop] = val;
                }
              }
            }
          }
        }
      } catch {
        // Cross-origin stylesheet
      }
    }

    // 2. Google Fonts & Font links
    const googleFonts: string[] = [];
    document
      .querySelectorAll('link[rel="stylesheet"], style')
      .forEach((el) => {
        const href = el.getAttribute("href") || "";
        if (href.includes("fonts.googleapis.com") || href.includes("fonts.gstatic")) {
          googleFonts.push(href);
        }
      });
    const loadedFontFamilies = new Set<string>();
    if (document.fonts) {
      document.fonts.forEach((f) => {
        if (f.status === "loaded") {
          loadedFontFamilies.add(f.family.replace(/["']/g, ""));
        }
      });
    }

    // 3. Color Palette frequency (bg, text, border)
    const colorMap = new Map<string, { count: number; usage: Set<string> }>();
    const addColor = (val: string, usage: string) => {
      if (
        !val ||
        val === "rgba(0, 0, 0, 0)" ||
        val === "transparent" ||
        val === "none"
      )
        return;
      const entry = colorMap.get(val) || { count: 0, usage: new Set<string>() };
      entry.count += 1;
      entry.usage.add(usage);
      colorMap.set(val, entry);
    };

    const allEls = Array.from(document.querySelectorAll("*")).slice(0, 1200);
    let hasBackdropBlur = false;
    let hasGridLines = false;
    let hasNoiseOrGrain = false;
    let hasMarquee = false;
    let hasCustomCursor = false;

    for (const el of allEls) {
      const st = getComputedStyle(el);
      addColor(st.backgroundColor, "bg");
      addColor(st.color, "text");
      if (st.borderTopWidth !== "0px" && st.borderTopStyle !== "none") {
        addColor(st.borderTopColor, "border");
      }
      if (st.backdropFilter && st.backdropFilter !== "none") {
        hasBackdropBlur = true;
      }
      if (
        st.backgroundImage.includes("linear-gradient") &&
        (st.backgroundSize.includes("px") || st.backgroundImage.includes("1px"))
      ) {
        hasGridLines = true;
      }
      if (
        st.backgroundImage.includes("feTurbulence") ||
        st.backgroundImage.includes("noise") ||
        (el.className &&
          typeof el.className === "string" &&
          /noise|grain/i.test(el.className))
      ) {
        hasNoiseOrGrain = true;
      }
      if (
        el.className &&
        typeof el.className === "string" &&
        /marquee|ticker/i.test(el.className)
      ) {
        hasMarquee = true;
      }
      if (
        st.cursor === "none" ||
        (el.className &&
          typeof el.className === "string" &&
          /custom-cursor|cursor-dot|cursor-ring/i.test(el.className))
      ) {
        hasCustomCursor = true;
      }
    }

    const palette = Array.from(colorMap.entries())
      .map(([value, info]) => ({
        value,
        count: info.count,
        usage: Array.from(info.usage).join("/"),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 16);

    // 4. Typography hierarchy
    const roleSelectors: Array<[string, string]> = [
      ["Hero H1", "h1"],
      ["Section H2", "h2"],
      ["Card/Sub H3", "h3"],
      ["Body Text", "p, main"],
      ["Nav Item", "nav a, header a"],
      ["Button/CTA", "button, a[class*='btn'], a[class*='button']"],
      ["Mono/Meta", "code, pre, [class*='mono'], [class*='meta'], [class*='tag']"],
    ];

    const typography: TypographySample[] = [];
    for (const [role, selector] of roleSelectors) {
      const candidates = Array.from(document.querySelectorAll(selector)).filter(
        (el) => {
          const r = el.getBoundingClientRect();
          return r.width > 10 && r.height > 8 && cleanText(el.textContent).length > 0;
        }
      );
      const el = candidates[0];
      if (el) {
        const st = getComputedStyle(el);
        typography.push({
          role,
          selector,
          fontFamily: st.fontFamily,
          fontSize: st.fontSize,
          fontWeight: st.fontWeight,
          lineHeight: st.lineHeight,
          letterSpacing: st.letterSpacing,
          textTransform: st.textTransform,
          color: st.color,
          sampleText: cleanText(el.textContent, 45),
        });
      }
    }

    // 5. Fixed / Sticky Chrome elements
    const fixedChrome: FixedChromeInfo[] = [];
    for (const el of allEls) {
      const st = getComputedStyle(el);
      if (st.position === "fixed" || st.position === "sticky") {
        const r = el.getBoundingClientRect();
        if (r.width < 20 || r.height < 16) continue;
        if (st.position === "sticky" && r.height > window.innerHeight * 0.7) {
          // Sticky stage, handled in sections
          continue;
        }
        const vPos = r.top < window.innerHeight / 2 ? "top" : "bottom";
        const hPos =
          r.width > window.innerWidth * 0.65
            ? "full-bar"
            : r.left < window.innerWidth / 2
              ? "left"
              : "right";
        fixedChrome.push({
          position: st.position,
          corner: `${vPos}-${hPos}`,
          tag: el.tagName.toLowerCase(),
          rect: {
            x: Math.round(r.left),
            y: Math.round(r.top),
            w: Math.round(r.width),
            h: Math.round(r.height),
          },
          bg: st.backgroundColor,
          border: st.borderBottom !== "0px none rgb(0, 0, 0)" ? st.borderBottom : st.border,
          backdropFilter: st.backdropFilter,
          text: cleanText(el.textContent, 80),
        });
      }
    }

    // 6. CSS @keyframes, transitions and media-query rules. Walk nested rules so
    // CSS-in-JS and responsive layers are not silently omitted.
    const keyframes: KeyframeInfo[] = [];
    const mediaQueries: string[] = [];
    const transitions: TransitionSample[] = [];
    const visitRules = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        try {
          if (rule instanceof CSSKeyframesRule) {
            const subRules = Array.from(rule.cssRules)
              .slice(0, 20)
              .map((kr) => kr.cssText.replace(/\s+/g, " ").trim());
            keyframes.push({ name: rule.name, rules: subRules });
          } else if (rule instanceof CSSMediaRule) {
            mediaQueries.push(rule.conditionText);
            visitRules(rule.cssRules);
          } else if (rule instanceof CSSGroupingRule) {
            visitRules(rule.cssRules);
          }
        } catch {
          // Cross-origin or browser-protected stylesheet rule.
        }
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        visitRules(sheet.cssRules);
      } catch {
        // Cross-origin stylesheet.
      }
    }

    for (const el of allEls) {
      const st = getComputedStyle(el);
      if (st.transitionProperty !== "all" && st.transitionProperty !== "none") {
        transitions.push({
          target: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}`,
          properties: st.transitionProperty.split(",").map((v) => v.trim()).slice(0, 12),
          duration: st.transitionDuration,
          easing: st.transitionTimingFunction,
        });
      }
    }

    // 7. Web Animations API (running animations)
    const activeAnimations: ActiveAnimationInfo[] = [];
    if (typeof document.getAnimations === "function") {
      for (const anim of document.getAnimations().slice(0, 30)) {
        const eff = anim.effect as KeyframeEffect | null;
        const timing = eff?.getComputedTiming();
        const targetEl = eff?.target as HTMLElement | null;
        const targetDesc = targetEl
          ? `${targetEl.tagName.toLowerCase()}${targetEl.id ? "#" + targetEl.id : ""}${
              typeof targetEl.className === "string" && targetEl.className
                ? "." + targetEl.className.trim().split(/\s+/).slice(0, 2).join(".")
                : ""
            }`
          : "unknown";
        const animName =
          (anim as CSSAnimation).animationName || anim.id || "waapi-anim";
        if (/marquee|scroll|ticker/i.test(animName)) hasMarquee = true;
        activeAnimations.push({
          name: animName,
          target: targetDesc,
          duration: timing?.duration ? `${timing.duration}ms` : "auto",
          easing: timing?.easing || "linear",
          iterations:
            timing?.iterations === Infinity
              ? "infinite"
              : String(timing?.iterations ?? 1),
          delay: timing?.delay ? `${timing.delay}ms` : "0ms",
          playState: anim.playState,
          currentTime:
            typeof anim.currentTime === "number" ? `${Math.round(anim.currentTime)}ms` : undefined,
          keyframes: eff?.getKeyframes().slice(0, 12).map((frame) =>
            Object.entries(frame)
              .filter(([key]) => key !== "offset" && key !== "computedOffset")
              .map(([key, value]) => `${key}:${String(value)}`)
              .join(";")
          ),
        });
      }
    }

    // 8. Section-by-Section DOM Blueprint
    const commercialRegex =
      /book a call|schedule a call|pricing|brand kit|design system|under nda|open for freelance|available for hire|client testimonials|trusted by/i;

    const sectionCandidates = Array.from(
      document.querySelectorAll("header, main > section, main > div, body > section, footer")
    ).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.height >= 120 && r.width >= 300;
    });

    // Deduplicate nested elements: keep outermost meaningful sections
    const filteredSections = sectionCandidates.filter(
      (el) =>
        !sectionCandidates.some(
          (other) => other !== el && other.contains(el) && other.tagName !== "MAIN"
        )
    );

    const sections: SectionBlueprint[] = filteredSections
      .slice(0, 14)
      .map((el, idx) => {
        const r = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        const headingEl = el.querySelector("h1, h2, h3");
        const innerContainer =
          el.querySelector('[class*="max-w-"], [class*="container"]') || el;
        const innerSt = getComputedStyle(innerContainer);
        const textContent = el.textContent || "";
        const commercialMatch = textContent.match(commercialRegex);

        let hasStickyChild = false;
        el.querySelectorAll("*").forEach((child) => {
          if (getComputedStyle(child).position === "sticky") {
            hasStickyChild = true;
          }
        });

        const layoutParts: string[] = [st.display];
        if (st.display === "grid") layoutParts.push(`cols:${st.gridTemplateColumns}`);
        if (st.display === "flex") layoutParts.push(st.flexDirection);

        return {
          index: idx + 1,
          tag: el.tagName.toLowerCase(),
          id: el.id || "",
          heading: cleanText(headingEl?.textContent, 60) || "(no heading)",
          heightPx: Math.round(r.height),
          heightVh: Number(((r.height / window.innerHeight) * 100).toFixed(0)),
          bg: st.backgroundColor,
          bgImage:
            st.backgroundImage !== "none"
              ? st.backgroundImage.slice(0, 100)
              : "none",
          textColor: st.color,
          layout: layoutParts.join(" "),
          maxWidth: innerSt.maxWidth,
          paddingX: `${innerSt.paddingLeft} / ${innerSt.paddingRight}`,
          hasStickyChild,
          hasCanvas: el.querySelectorAll("canvas").length > 0,
          svgCount: el.querySelectorAll("svg").length,
          cardCount: el.querySelectorAll("article, [class*='card'], li").length,
          commercialFlag: commercialMatch ? commercialMatch[0] : null,
        };
      });

    return {
      title: document.title,
      scrollHeight: document.documentElement.scrollHeight,
      cssVariables,
      palette,
      googleFonts:
        googleFonts.length > 0
          ? googleFonts
          : Array.from(loadedFontFamilies).map((f) => `Loaded font: ${f}`),
      typography,
      fixedChrome: fixedChrome.slice(0, 10),
      sections,
      keyframes: keyframes.slice(0, 40),
      activeAnimations,
      transitions: transitions.slice(0, 80),
      mediaQueries: Array.from(new Set(mediaQueries)).slice(0, 80),
      specialLayers: {
        canvasCount: document.querySelectorAll("canvas").length,
        svgCount: document.querySelectorAll("svg").length,
        hasNoiseOrGrain:
          hasNoiseOrGrain ||
          document.querySelectorAll("feTurbulence").length > 0,
        hasMarquee,
        hasCustomCursor,
        hasBackdropBlur,
        hasGridLines,
      },
    };
  });
}

async function sampleHoverInteractions(page: Page): Promise<HoverDiffInfo[]> {
  const results: HoverDiffInfo[] = [];
  const targets: Array<{ role: string; selector: string }> = [
    { role: "Nav Link", selector: "header a, nav a" },
    { role: "Primary Button", selector: "button, a[class*='btn']" },
    {
      role: "Project Card/Row",
      selector: "article, [class*='project'], [class*='card'], table tr",
    },
  ];

  const props = [
    "transform",
    "color",
    "backgroundColor",
    "borderColor",
    "opacity",
    "boxShadow",
  ] as const;

  for (const target of targets) {
    try {
      const locator = page.locator(target.selector).first();
      if ((await locator.count()) === 0) continue;
      if (!(await locator.isVisible())) continue;

      const before = await locator.evaluate((el, pList) => {
        const st = getComputedStyle(el);
        const out: Record<string, string> = {};
        for (const p of pList) out[p] = st[p];
        return {
          styles: out,
          text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40),
        };
      }, props);

      await locator.hover({ force: true, timeout: 1500 });
      await page.waitForTimeout(350);

      const after = await locator.evaluate((el, pList) => {
        const st = getComputedStyle(el);
        const out: Record<string, string> = {};
        for (const p of pList) out[p] = st[p];
        return out;
      }, props);

      const changes: Record<string, { before: string; after: string }> = {};
      for (const p of props) {
        if (before.styles[p] !== after[p]) {
          changes[p] = { before: before.styles[p], after: after[p] };
        }
      }

      if (Object.keys(changes).length > 0) {
        results.push({
          role: target.role,
          text: before.text || target.selector,
          changes,
        });
      }
      // Move mouse away
      await page.mouse.move(0, 0);
    } catch {
      // Ignore hover errors on off-screen or covered elements
    }
  }
  return results;
}

async function sampleInteractionProbes(page: Page): Promise<InteractionProbe[]> {
  const results: InteractionProbe[] = [];
  const targets: Array<{ role: string; selector: string }> = [
    { role: "Navigation", selector: "header a, nav a" },
    { role: "Button", selector: "button, [role='button'], a[class*='btn'], a[class*='button']" },
    { role: "Card", selector: "article, [class*='project'], [class*='card'], li" },
    { role: "Form Control", selector: "input, textarea, select" },
  ];
  const props = [
    "transform", "color", "backgroundColor", "borderColor", "opacity",
    "boxShadow", "filter", "outlineColor", "textDecorationLine",
  ] as const;

  for (const target of targets) {
    const locator = page.locator(target.selector);
    const count = Math.min(await locator.count(), 3);
    for (let index = 0; index < count; index += 1) {
      const item = locator.nth(index);
      try {
        if (!(await item.isVisible())) continue;
        const before = await item.evaluate((el, pList) => {
          const st = getComputedStyle(el);
          const styles: Record<string, string> = {};
          for (const property of pList) styles[property] = st[property as keyof CSSStyleDeclaration] as string;
          return {
            styles,
            text: (el.textContent || (el as HTMLInputElement).value || "").replace(/\s+/g, " ").trim().slice(0, 60),
          };
        }, props);
        const states: Array<"hover" | "focus" | "active"> = [];
        const eventEffects: string[] = [];
        let after = before.styles;

        await item.hover({ force: true, timeout: 1500 });
        await page.waitForTimeout(250);
        after = await item.evaluate((el, pList) => {
          const st = getComputedStyle(el);
          const styles: Record<string, string> = {};
          for (const property of pList) styles[property] = st[property as keyof CSSStyleDeclaration] as string;
          return styles;
        }, props);
        if (JSON.stringify(after) !== JSON.stringify(before.styles)) states.push("hover");

        await item.focus();
        await page.waitForTimeout(150);
        const focused = await item.evaluate((el, pList) => {
          const st = getComputedStyle(el);
          const styles: Record<string, string> = {};
          for (const property of pList) styles[property] = st[property as keyof CSSStyleDeclaration] as string;
          return styles;
        }, props);
        if (JSON.stringify(focused) !== JSON.stringify(before.styles)) states.push("focus");
        after = focused;

        await page.mouse.down();
        await page.waitForTimeout(120);
        const pressed = await item.evaluate((el, pList) => {
          const st = getComputedStyle(el);
          const styles: Record<string, string> = {};
          for (const property of pList) styles[property] = st[property as keyof CSSStyleDeclaration] as string;
          return styles;
        }, props);
        await page.mouse.up();
        if (JSON.stringify(pressed) !== JSON.stringify(before.styles)) states.push("active");
        after = pressed;

        if (states.length > 0) {
          eventEffects.push(...Array.from(new Set(states.map((state) => `${state}:computed-style-change`))));
          results.push({
            role: `${target.role} #${index + 1}`,
            selector: target.selector,
            text: before.text || target.selector,
            states: Array.from(new Set(states)),
            before: before.styles,
            after,
            eventEffects,
          });
        }
        await page.mouse.move(0, 0);
      } catch {
        // Ignore inaccessible, covered, or navigation-triggering controls.
      }
    }
  }
  return results;
}
async function sampleScrollStates(page: Page): Promise<ScrollStateSample[]> {
  return page.evaluate(async () => {
    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const candidates = [
      document.scrollingElement,
      ...Array.from(document.querySelectorAll<HTMLElement>("body *")),
    ].filter((el): el is HTMLElement => {
      if (!el) return false;
      const st = getComputedStyle(el);
      return (st.overflowY === "auto" || st.overflowY === "scroll") && el.scrollHeight > el.clientHeight + 80;
    });
    const container = candidates.sort((a, b) => b.scrollHeight - a.scrollHeight)[0] || document.documentElement;
    const maxScroll = Math.max(container.scrollHeight - container.clientHeight, 0);
    const watched = Array.from(document.querySelectorAll<HTMLElement>("header, nav, main h1, main h2, [class*='hero'], [class*='project'], [class*='card']"))
      .filter((el) => el.getBoundingClientRect().width > 20)
      .slice(0, 40);
    const descriptor = (el: HTMLElement): ScrollElementSample => {
      const st = getComputedStyle(el);
      return {
        target: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}`,
        position: st.position,
        transform: st.transform,
        opacity: st.opacity,
        backgroundColor: st.backgroundColor,
        className: typeof el.className === "string" ? el.className.slice(0, 120) : "",
      };
    };
    const samples: ScrollStateSample[] = [];
    const positions = Array.from({ length: Math.floor(maxScroll / 800) + 1 }, (_, index) => Math.min(index * 800, maxScroll));
    if (positions[positions.length - 1] !== maxScroll) positions.push(maxScroll);
    for (const y of positions) {
      const ratio = maxScroll > 0 ? y / maxScroll : 0;
      container.scrollTop = y;
      window.scrollTo(0, y);
      await sleep(600);
      const activeAnimations: ActiveAnimationInfo[] = typeof document.getAnimations === "function"
        ? document.getAnimations().slice(0, 40).map((anim) => {
            const effect = anim.effect as KeyframeEffect | null;
            const timing = effect?.getComputedTiming();
            const target = effect?.target as HTMLElement | null;
            return {
              name: (anim as CSSAnimation).animationName || anim.id || "waapi-anim",
              target: target ? `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ""}` : "unknown",
              duration: timing?.duration ? `${timing.duration}ms` : "auto",
              easing: timing?.easing || "linear",
              iterations: timing?.iterations === Infinity ? "infinite" : String(timing?.iterations ?? 1),
              delay: timing?.delay ? `${timing.delay}ms` : "0ms",
              playState: anim.playState,
              currentTime: typeof anim.currentTime === "number" ? `${Math.round(anim.currentTime)}ms` : undefined,
            };
          })
        : [];
      samples.push({
        percent: Math.round(ratio * 100),
        scrollY: y,
        scrollTop: container.scrollTop,
        scrollContainer: container === document.documentElement ? "document" : `${container.tagName.toLowerCase()}${container.id ? `#${container.id}` : ""}`,
        elements: watched.map(descriptor),
        activeAnimations,
      });
    }
    container.scrollTop = 0;
    window.scrollTo(0, 0);
    return samples;
  });
}

function buildSpecMarkdown(spec: ExtractedSpec): string {
  const lines: string[] = [];
  lines.push(`- **URL:** ${spec.url}`);
  lines.push(`- **Title:** ${spec.title}`);
  lines.push(
    `- **Viewport:** ${spec.viewport.width}x${spec.viewport.height} (Total scroll height: ${spec.viewport.scrollHeight}px)`
  );
  lines.push(`- **Extracted:** ${spec.extractedAt}`);
  lines.push("");

  lines.push(`## 1. Visual Signature & Special Layers`);
  lines.push(
    `- Canvas/WebGL: ${spec.specialLayers.canvasCount} | Inline SVGs: ${spec.specialLayers.svgCount}`
  );
  lines.push(
    `- Grain/Noise Texture: ${spec.specialLayers.hasNoiseOrGrain ? "YES" : "No"} | Background Grid Lines: ${spec.specialLayers.hasGridLines ? "YES" : "No"}`
  );
  lines.push(
    `- Marquee/Ticker: ${spec.specialLayers.hasMarquee ? "YES" : "No"} | Backdrop Blur: ${spec.specialLayers.hasBackdropBlur ? "YES" : "No"} | Custom Cursor: ${spec.specialLayers.hasCustomCursor ? "YES" : "No"}`
  );
  lines.push("");

  lines.push(`## 2. Color Palette & CSS Variables`);
  const varEntries = Object.entries(spec.cssVariables).slice(0, 20);
  if (varEntries.length > 0) {
    lines.push(`### CSS Custom Properties (\`:root\`)`);
    for (const [k, v] of varEntries) {
      lines.push(`- \`${k}: ${v}\``);
    }
  }
  lines.push(`### Dominant Computed Colors`);
  for (const c of spec.palette.slice(0, 12)) {
    lines.push(`- \`${c.value}\` — usage: ${c.usage} (count: ${c.count})`);
  }
  lines.push("");

  lines.push(`## 3. Typography & Fonts`);
  for (const f of spec.googleFonts.slice(0, 8)) {
    lines.push(`- ${f}`);
  }
  lines.push("");
  lines.push(
    `| Role | Font Family | Size / Weight | Line-Height / Tracking | Transform | Color |`
  );
  lines.push(`| --- | --- | --- | --- | --- | --- |`);
  for (const t of spec.typography) {
    lines.push(
      `| ${t.role} | ${t.fontFamily.split(",")[0]} | ${t.fontSize} / ${t.fontWeight} | ${t.lineHeight} / ${t.letterSpacing} | ${t.textTransform} | \`${t.color}\` |`
    );
  }
  lines.push("");

  lines.push(`## 4. Fixed / Sticky Chrome`);
  if (spec.fixedChrome.length === 0) {
    lines.push(`- No fixed chrome detected.`);
  } else {
    for (const c of spec.fixedChrome) {
      lines.push(
        `- **${c.corner}** (\`${c.position}\`, ${c.rect.w}x${c.rect.h}px, bg: \`${c.bg}\`, blur: \`${c.backdropFilter}\`): "${c.text}"`
      );
    }
  }
  lines.push("");

  lines.push(`## 5. Section-by-Section Architecture`);
  for (const s of spec.sections) {
    const flags: string[] = [];
    if (s.hasStickyChild) flags.push("STICKY-STAGE");
    if (s.hasCanvas) flags.push("CANVAS");
    if (s.commercialFlag)
      flags.push(`TRIM-COMMERCIAL("${s.commercialFlag}")`);
    const flagStr = flags.length ? ` **[${flags.join(", ")}]**` : "";
    lines.push(
      `${s.index}. **<${s.tag}${s.id ? "#" + s.id : ""}>** "${s.heading}" — ${s.heightPx}px (${s.heightVh}vh) | bg: \`${s.bg}\` | text: \`${s.textColor}\` | layout: \`${s.layout}\` | max-w: \`${s.maxWidth}\` | padX: \`${s.paddingX}\`${flagStr}`
    );
  }
  lines.push("");

  lines.push(`## 6. Motion, Keyframes & Scroll Choreography`);
  if (spec.keyframes.length > 0) {
    lines.push(`### CSS @keyframes`);
    for (const kf of spec.keyframes.slice(0, 12)) {
      lines.push(`- \`@keyframes ${kf.name}\`: ${kf.rules.join(" | ")}`);
    }
  }
  if (spec.activeAnimations.length > 0) {
    lines.push(`### Active Running Animations (WAAPI)`);
    for (const a of spec.activeAnimations.slice(0, 12)) {
      lines.push(
        `- \`${a.name}\` on \`${a.target}\` — duration: ${a.duration}, easing: ${a.easing}, iterations: ${a.iterations}, delay: ${a.delay}`
      );
    }
  }
  if (spec.activeAnimations.length > 0) {
    lines.push(`### Active Running Animations (WAAPI)`);
    for (const a of spec.activeAnimations.slice(0, 12)) {
      lines.push(
        `- \`${a.name}\` on \`${a.target}\` — duration: ${a.duration}, easing: ${a.easing}, iterations: ${a.iterations}, delay: ${a.delay}, state: ${a.playState || "unknown"}`
      );
    }
  }
  if (spec.transitions.length > 0) {
    lines.push(`### CSS Transitions`);
    for (const transition of spec.transitions.slice(0, 24)) {
      lines.push(`- \`${transition.target}\`: ${transition.properties.join(", ")} — ${transition.duration}, ${transition.easing}`);
    }
  }
  if (spec.mediaQueries.length > 0) {
    lines.push(`### Responsive Media Queries`);
    for (const query of spec.mediaQueries.slice(0, 30)) lines.push(`- \`${query}\``);
  }
  lines.push(`### Scroll Checkpoints (Color Shifts & Sticky Triggers)`);
  for (const sc of spec.scrollChoreography) {
    const stickyNote = sc.stickyActive.length
      ? ` | sticky: ${sc.stickyActive.join(", ")}`
      : "";
    lines.push(
      `- **${sc.percent}%** (y=${sc.scrollY}px): bg=\`${sc.bodyBg}\`, color=\`${sc.bodyColor}\`, activeAnims=${sc.animatedElementsCount}${stickyNote}`
    );
  }
  lines.push("");

  lines.push(`## 7. Hover, Focus & Active Interactions`);
  if (spec.interactionProbes.length === 0) {
    lines.push(`- No computed state changes captured on sampled controls.`);
  } else {
    for (const probe of spec.interactionProbes.slice(0, 30)) {
      const changed = Object.entries(probe.after)
        .filter(([key, value]) => value !== probe.before[key])
        .map(([key, value]) => `${key}: \`${probe.before[key]}\` -> \`${value}\``)
        .join("; ");
      lines.push(`- **${probe.role}** (${probe.states.join(" + ")}) "${probe.text}": ${changed || "event detected"}`);
    }
  }
  lines.push(`### Scroll-linked element samples`);
  for (const state of spec.scrollStates.slice(0, 11)) {
    const changedCount = state.elements.filter((element, index) => {
      const first = spec.scrollStates[0]?.elements[index];
      return first && (first.transform !== element.transform || first.opacity !== element.opacity || first.backgroundColor !== element.backgroundColor);
    }).length;
    lines.push(`- **${state.percent}%** (${state.scrollContainer}, top=${state.scrollTop}px): ${changedCount} watched element changes, ${state.activeAnimations.length} active animations`);
  }
  lines.push("");

  lines.push(`## 8. Hover Micro-Interactions (Legacy Diff)`);
  if (spec.hoverDiffs.length === 0) {
    lines.push(`- No computed hover diffs captured on sampled elements.`);
  } else {
    for (const h of spec.hoverDiffs) {
      const diffStr = Object.entries(h.changes)
        .map(([k, v]) => `${k}: \`${v.before}\` -> \`${v.after}\``)
        .join("; ");
      lines.push(`- **${h.role}** ("${h.text}"): ${diffStr}`);
    }
  }
  lines.push("");

  lines.push(`## 9. Key Screenshots`);
  lines.push(`- Desktop frames (${spec.screenshots.allDesktop.length}, every 800px): ${spec.screenshots.allDesktop.join(", ")}`);
  lines.push(`- Desktop key frames: ${spec.screenshots.keyDesktop.join(", ")}`);
  lines.push(`- Mobile frames (${spec.screenshots.mobile.length}): ${spec.screenshots.mobile.join(", ")}`);
  lines.push(`- Interaction screenshots: open a before/after pair only when interaction-data.json records a real visual/state delta; cap visual interaction review at four relevant pairs per implementation pass.`);

  return lines.join("\n");
}

function buildPrompts(
  spec: ExtractedSpec,
  outDir: string,
  templateFile: string
) {
  const topColors = spec.palette
    .slice(0, 6)
    .map((c) => `${c.value} (${c.usage})`)
    .join(", ");

  const fontSummary = spec.typography
    .slice(0, 4)
    .map((t) => `${t.role}: ${t.fontFamily.split(",")[0]} ${t.fontSize}/${t.fontWeight}`)
    .join(" | ");

  const motionHints: string[] = [];
  if (spec.specialLayers.hasMarquee) motionHints.push("Marquee/Ticker liên tục");
  if (spec.specialLayers.hasGridLines) motionHints.push("Lưới nền hairline");
  if (spec.specialLayers.hasNoiseOrGrain) motionHints.push("Texture grain/noise");
  if (spec.specialLayers.hasBackdropBlur) motionHints.push("Glass/backdrop-blur");
  if (spec.keyframes.length > 0) {
    motionHints.push(
      `Keyframes: ${spec.keyframes
        .slice(0, 5)
        .map((k) => k.name)
        .join(", ")}`
    );
  }
  if (spec.hoverDiffs.length > 0) {
    motionHints.push(`Hover micro-interactions (${spec.hoverDiffs.length} mẫu đã bóc trong spec.md)`);
  }
  if (spec.interactionProbes.length > 0) {
    motionHints.push(`Hover/focus/active states (${spec.interactionProbes.length} probe)`);
  }
  if (spec.scrollStates.length > 0) {
    motionHints.push(`Scroll-linked timeline (${spec.scrollStates.length} checkpoints, 800px)`);
  }
  if (spec.transitions.length > 0) {
    motionHints.push(`CSS transitions (${spec.transitions.length} targets)`);
  }

  const keyImgs = spec.screenshots.keyDesktop;
  const mobileImgs = spec.screenshots.mobile;
  const desktopReviewSet = keyImgs.slice(0, 5);
  const turn1Imgs = [...desktopReviewSet.slice(0, 3), mobileImgs[0]].filter(Boolean);
  const turn2Imgs = [...desktopReviewSet.slice(2, 5), mobileImgs[mobileImgs.length - 1]].filter(Boolean);
  const fullReviewSet = [...desktopReviewSet, mobileImgs[0]].filter(Boolean);
  const interactionImages = "interaction-data.json (chỉ mở cặp before/after khi scenario có changedStyles, visibleLayersAfter khác trước, mutation đáng kể hoặc animation mới; tối đa 4 cặp liên quan mỗi lượt)";
  const imageReviewRule = `Bộ ảnh ưu tiên (${desktopReviewSet.length} desktop key frames + ${mobileImgs.length} mobile frames trong archive): chỉ xem ảnh được liệt kê ở từng nhiệm vụ; tối đa ${fullReviewSet.length} ảnh chính mỗi lượt. ${interactionImages}. Các view_*.png còn lại chỉ mở khi spec/motion-data cho thấy một trạng thái chưa rõ.`;

  const headerContext = [
    `${imageReviewRule} Đọc ${outDir}/spec.md và ${outDir}/motion-data.json trước; chỉ xem ảnh được liệt kê trong nhiệm vụ. Mở interaction-data.json và ảnh before/after có chọn lọc khi dữ liệu xác nhận state thay đổi; không xem các probe không có delta.`,
    `Dùng src/templates/archetypes/FolioFlowTemplate.tsx làm khuôn mẫu tích hợp duy nhất (props theo portfolio.schema.ts, theme.schema.ts, visual-primitives, AssignmentDetailModal, MotionPreferenceProvider, không làm gãy beta/templates/TempArchetypeBridge.tsx).`,
    ``,
    `### THÔNG SỐ ĐÃ BÓC TÁCH TỪ WEB MẪU (${spec.url}):`,
    `- **Bảng màu cốt lõi (Override Rule ưu tiên cao hơn mặc định):** ${topColors || "Xem mục 2 trong spec.md"}`,
    `- **Typography:** ${fontSummary || "Xem mục 3 trong spec.md"} (Kiểm tra src/app/layout.tsx để nạp đủ font qua next/font/google với subsets: ["latin", "vietnamese"]).`,
    `- **Chữ ký Motion & Visual:** ${motionHints.join(" · ") || "Xem mục 6-7 trong spec.md"}`,
    ``,
    `### QUY TẮC CHỐNG "XẤU / GENERIC" & TINH GỌN CHO SINH VIÊN:`,
    `- **Bám sát 95% thẩm mỹ web mẫu:** Tuyệt đối KHÔNG dùng lại thanh navbar/progress bar cũ của TemplateShell, KHÔNG biến bố cục mẫu thành các card bo tròn trắng/xám đại trà của Tailwind. Giữ đúng tỷ lệ khoảng trắng, đường kẻ chỉ (hairline), nhịp typography lớn/nhỏ và chrome góc/bar như ảnh mẫu.`,
    `- **Cắt sạch yếu tố thương mại thừa:** Bỏ toàn bộ "Book a Call", "Pricing", "Design System/Brand Kit", "Wireframe slider", nhãn "Open for freelance" hay "Under NDA". Ánh xạ toàn bộ section sang **Portfolio Bài Tập Sinh Viên** (Giới thiệu, Kỹ năng, Bài tập/Dự án, Học vấn, Liên hệ).`,
    `- **Hiệu ứng thật bằng \`motion/react\` (KHÔNG import \`framer-motion\`):** Dựng đủ hiệu ứng cuộn, hover, marquee/sticky/transition đã liệt kê ở Mục 6 & 7 của \`spec.md\`. Mọi \`useScroll\` / \`IntersectionObserver\` / nút nhảy section PHẢI tự dò scroll container cha gần nhất (\`overflow-y-auto\` trong \`/studio/preview\` hoặc \`window\` ở public).`,
    `- **Không vỡ layout:** Khóa chiều rộng container rõ ràng, cấm chữ \`absolute\` đè lên nội dung chính, không tràn ngang trên mobile \`390x844\`, test với \`src/data/portfolio-mau-hoan-chinh.json\`, tuyệt đối không sửa \`data/portfolios/\`.`,
  ].join("\n");

  const promptTurn1 = [
    headerContext,
    ``,
    `### NHIỆM VỤ LƯỢT 1/2 — KHUNG CHROME + HERO + ABOUT + SKILLS:`,
    `- **Ảnh xem lượt 1 (${turn1Imgs.length} ảnh):** ${turn1Imgs.join(String.fromCharCode(44,32))} trong ${outDir}/. Đây là các ảnh đại diện cho hero, phần trên/giữa và mobile; không mở frame khác nếu spec không chỉ ra điểm chưa rõ.`,
    `- Đập đi xây lại \`src/templates/archetypes/${templateFile}\` cho phần nửa trên:`,
    `  1. Nạp/kiểm tra Google Fonts trong \`src/app/layout.tsx\` (có \`"vietnamese"\`).`,
    `  2. Dựng hệ thống màu/texture nền/grid và Chrome điều hướng (Navbar hoặc Corner Chrome đúng như Mục 4 của \`spec.md\`).`,
    `  3. Dựng trọn vẹn **Hero Section** (đúng kích thước chữ display, nhịp khoảng trắng, hiệu ứng nền/marquee/quỹ đạo trong Mục 6).`,
    `  4. Dựng **Section Giới thiệu (About)** dùng \`AvatarFrame\` và **Section Kỹ năng (Skills)** đúng lưới và thẻ của web mẫu.`,
    `  5. Chừa sẵn khung anchor gọn cho phần Projects / Education / Contact (sẽ hoàn thiện chi tiết ở Lượt 2).`,
    `- **Kiểm tra cuối Lượt 1:** Chỉ chạy \`npm run typecheck\`. Không tự chạy Playwright hàng loạt.`,
  ].join("\n");

  const promptTurn2 = [
    `Tiếp tục LƯỢT 2/2 cho src/templates/archetypes/${templateFile}. Đọc ${outDir}/spec.md và motion-data.json; xem ${turn2Imgs.length} ảnh đại diện: ${turn2Imgs.join(", ")} (trong ${outDir}/). Chỉ mở tối đa 4 cặp interaction before/after nếu interaction-data.json có state delta liên quan tới Projects/Contact.`,
    ``,
    `### NHIỆM VỤ LƯỢT 2/2 — PROJECTS + EDUCATION + CONTACT + MOTION POLISH:`,
    `1. **Section Bài tập / Dự án (Projects):** Dựng đúng kiểu hiển thị của web mẫu (bảng mục lục, sân khấu sticky, hoặc gallery xen kẽ theo Mục 5 & 6 của \`spec.md\`), dùng \`MediaFrame\`, có bộ lọc mượt bằng \`motion/react\` (\`layoutId\`) nếu phù hợp, dựng đúng hiệu ứng hover ở Mục 7, click mở \`AssignmentDetailModal\`.`,
    `2. **Section Học vấn / Kinh nghiệm (Education):** Tự động ẩn sạch nếu dữ liệu trống.`,
    `3. **Section Liên hệ & Footer (Contact):** Bám sát bố cục cuối trang trong \`${keyImgs[keyImgs.length - 1] || "spec.md"}\`, bỏ mọi nút đặt lịch thương mại.`,
    `4. **Rà soát Scroll & Mobile 390px:** Đảm bảo \`useScroll\` / \`IntersectionObserver\` chạy mượt cả trong \`/studio/preview\` (\`overflow-y-auto\`) lẫn trang public, không tràn ngang ở \`390x844\`, và tôn trọng \`MotionPreferenceProvider\`.`,
    `5. **Kiểm tra gọn nhẹ:** Chạy \`npm run typecheck\` và cập nhật bảng trạng thái ngắn gọn (ghi đè, dưới 40 dòng) vào \`Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md\`. Không chạy chụp ảnh Playwright.`,
  ].join("\n");

  const promptFull = [
    headerContext,
    ``,
    `### NHIỆM VỤ (BẢN GỘP 1 LƯỢT):`,
    `- **Ảnh tham chiếu (${fullReviewSet.length} ảnh tối đa):** ${fullReviewSet.join(String.fromCharCode(44,32))} trong ${outDir}/. Chỉ mở thêm tối đa 4 cặp interaction before/after nếu JSON xác nhận state delta quan trọng.`,
    `- Đập đi xây lại hoàn toàn \`src/templates/archetypes/${templateFile}\` từ đầu đến cuối (Chrome/Navbar -> Hero -> About -> Skills -> Projects + \`AssignmentDetailModal\` -> Education -> Contact), bám sát 95% \`${outDir}/spec.md\`.`,
    `- **Kiểm tra gọn nhẹ:** Chạy \`npm run typecheck\` và cập nhật bảng trạng thái ngắn gọn (<40 dòng) vào \`Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md\`. Không chạy chụp ảnh Playwright.`,
  ].join("\n");

  return { promptTurn1, promptTurn2, promptFull };
}

async function main() {
  const { url, outDir, templateFile } = parseArgs();
  fs.mkdirSync(outDir, { recursive: true });

  console.log(`[DeepExtract] Launching headless Chromium for: ${url}`);
  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Desktop extraction (1440x900)
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    await context.addInitScript("window.__name = window.__name || ((t) => t);");
    const page = await context.newPage();

    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    await waitForPageReady(page);

    console.log("[DeepExtract] Extracting CSS tokens, typography, DOM & animations...");
    const baseData = await extractStaticAndMotion(page);

    console.log("[DeepExtract] Sampling hover, focus and active interaction states...");
    const hoverDiffs = await sampleHoverInteractions(page);
    const interactionProbes = await sampleInteractionProbes(page);

    // Capture scroll-linked visual states from the real scroll container, including
    // sticky/transform/opacity changes and animation timelines at each checkpoint.
    console.log("[DeepExtract] Sampling scroll-linked animation states...");
    const scrollStates = await sampleScrollStates(page);

    // 2. Scroll choreography & 11 desktop screenshots (0% -> 100%)
    console.log("[DeepExtract] Capturing scroll choreography & desktop frames...");
    const scrollMetrics = await page.evaluate(() => {
      const candidates = [document.scrollingElement, ...Array.from(document.querySelectorAll<HTMLElement>("body *"))]
        .filter((el): el is HTMLElement => {
          if (!el) return false;
          const st = getComputedStyle(el);
          return (st.overflowY === "auto" || st.overflowY === "scroll") && el.scrollHeight > el.clientHeight + 80;
        });
      const container = candidates.sort((a, b) => b.scrollHeight - a.scrollHeight)[0] || document.documentElement;
      return { maxScroll: Math.max(container.scrollHeight - container.clientHeight, 0), isDocument: container === document.documentElement };
    });
    const totalScroll = scrollMetrics.maxScroll;
    const allDesktop: string[] = [];
    const scrollChoreography: ScrollDeltaPoint[] = [];
    const scrollPoints = Array.from(
      { length: Math.floor(totalScroll / 800) + 1 },
      (_, index) => Math.min(index * 800, totalScroll)
    );
    if (scrollPoints[scrollPoints.length - 1] !== totalScroll) scrollPoints.push(totalScroll);

    for (let i = 0; i < scrollPoints.length; i += 1) {
      const y = scrollPoints[i];
      const ratio = totalScroll > 0 ? y / totalScroll : 0;
      await page.evaluate(({ scrollY, isDocument }) => {
        const candidates = [document.scrollingElement, ...Array.from(document.querySelectorAll<HTMLElement>("body *"))]
          .filter((el): el is HTMLElement => {
            if (!el) return false;
            const st = getComputedStyle(el);
            return (st.overflowY === "auto" || st.overflowY === "scroll") && el.scrollHeight > el.clientHeight + 80;
          });
        const container = candidates.sort((a, b) => b.scrollHeight - a.scrollHeight)[0] || document.documentElement;
        container.scrollTop = scrollY;
        if (isDocument) window.scrollTo(0, scrollY);
      }, { scrollY: y, isDocument: scrollMetrics.isDocument });
      await page.waitForTimeout(600);

      const fileName = `view_${String(i).padStart(2, "0")}.png`;
      await page.screenshot({ path: path.join(outDir, fileName) });
      allDesktop.push(fileName);

      const delta = await page.evaluate(() => {
        const bodySt = getComputedStyle(document.body);
        const stickyActive: string[] = [];
        document.querySelectorAll("*").forEach((el) => {
          const st = getComputedStyle(el);
          if (st.position === "sticky") {
            const r = el.getBoundingClientRect();
            if (r.top <= 120 && r.bottom > 100 && r.height > 150) {
              stickyActive.push(
                `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}`
              );
            }
          }
        });
        const animCount =
          typeof document.getAnimations === "function"
            ? document.getAnimations().length
            : 0;
        return {
          bodyBg: bodySt.backgroundColor,
          bodyColor: bodySt.color,
          stickyActive: Array.from(new Set(stickyActive)).slice(0, 4),
          animatedElementsCount: animCount,
        };
      });

      scrollChoreography.push({
        percent: Math.round(ratio * 100),
        scrollY: y,
        ...delta,
      });
    }

    await context.close();

    // 3. Mobile check (390x844)
    console.log("[DeepExtract] Capturing mobile reference frames (390x844)...");
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
    });
    await mobileCtx.addInitScript("window.__name = window.__name || ((t) => t);");
    const mobilePage = await mobileCtx.newPage();
    await mobilePage.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    await waitForPageReady(mobilePage);

    const mobileImgs: string[] = [];
    await mobilePage.screenshot({ path: path.join(outDir, "mobile_01.png") });
    mobileImgs.push("mobile_01.png");

    const mobileHeight = await mobilePage.evaluate(
      () => document.documentElement.scrollHeight
    );
    await mobilePage.evaluate(
      (y) => window.scrollTo(0, y),
      Math.round(Math.max(mobileHeight - 844, 0) * 0.45)
    );
    await mobilePage.waitForTimeout(450);
    await mobilePage.screenshot({ path: path.join(outDir, "mobile_02.png") });
    mobileImgs.push("mobile_02.png");
    await mobileCtx.close();

    // 4. Pick 5 representative desktop frames (0%, 20%, 50%, 80%, 100%)
    const keyIndices = [0, 0.2, 0.5, 0.8, 1].map((ratio) =>
      Math.round(ratio * Math.max(allDesktop.length - 1, 0))
    );
    const keyDesktop = keyIndices
      .map((i) => allDesktop[Math.min(i, allDesktop.length - 1)])
      .filter((v, i, a) => Boolean(v) && a.indexOf(v) === i);

    const fullSpec: ExtractedSpec = {
      url,
      title: baseData.title,
      extractedAt: new Date().toISOString(),
      viewport: {
        width: 1440,
        height: 900,
        scrollHeight: baseData.scrollHeight,
      },
      cssVariables: baseData.cssVariables,
      palette: baseData.palette,
      googleFonts: baseData.googleFonts,
      typography: baseData.typography,
      fixedChrome: baseData.fixedChrome,
      sections: baseData.sections,
      keyframes: baseData.keyframes,
      activeAnimations: baseData.activeAnimations,
      transitions: baseData.transitions,
      mediaQueries: baseData.mediaQueries,
      interactionProbes,
      scrollStates,
      scrollChoreography,
      hoverDiffs,
      specialLayers: baseData.specialLayers,
      screenshots: {
        allDesktop,
        keyDesktop,
        mobile: mobileImgs,
      },
    };

    // Write spec.md, motion-data.json, and 3 prompt files
    const specMd = buildSpecMarkdown(fullSpec);
    fs.writeFileSync(path.join(outDir, "spec.md"), specMd, "utf8");
    fs.writeFileSync(
      path.join(outDir, "motion-data.json"),
      JSON.stringify(fullSpec, null, 2),
      "utf8"
    );

    const { promptTurn1, promptTurn2, promptFull } = buildPrompts(
      fullSpec,
      outDir,
      templateFile
    );
    fs.writeFileSync(path.join(outDir, "prompt-turn1.txt"), promptTurn1, "utf8");
    fs.writeFileSync(path.join(outDir, "prompt-turn2.txt"), promptTurn2, "utf8");
    fs.writeFileSync(path.join(outDir, "prompt-full.txt"), promptFull, "utf8");
    // Keep prompt.txt pointing to Turn 1 by default for backward compatibility
    fs.writeFileSync(path.join(outDir, "prompt.txt"), promptTurn1, "utf8");

    console.log(`[DeepExtract] Done! Saved spec.md, motion-data.json & 3 prompts in ${outDir}/`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("[DeepExtract] Error:", err);
  process.exit(1);
});