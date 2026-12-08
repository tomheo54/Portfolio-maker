import fs from "node:fs";
import path from "node:path";
import { chromium, type Page } from "playwright";

type Viewport = { name: string; width: number; height: number };
type InteractionResult = {
  id: string;
  kind: string;
  selector: string;
  text: string;
  viewport: Viewport;
  action: string;
  screenshotBefore: string;
  screenshotAfter: string;
  changedStyles: Record<string, { before: string; after: string }>;
  visibleLayersBefore: string[];
  visibleLayersAfter: string[];
  mutations: Array<{ type: string; target: string; attribute?: string }>;
  animationsBefore: unknown[];
  animationsAfter: unknown[];
  skippedReason?: string;
};

const url = process.argv[2];
const outDir = process.argv[3] || "refs/ref-custom";
if (!url) {
  console.error("Usage: npx tsx src/scripts/extract-interactions.ts <url> [outDir]");
  process.exit(1);
}

const viewports: Viewport[] = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

const unsafeText = /delete|remove|logout|sign.?out|submit|send|pay|purchase|checkout|buy|download|upload|login|log.?in|register|book|hire|contact|mailto|external|twitter|facebook|instagram|linkedin/i;

function safeName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "control";
}

async function installRecorder(page: Page) {
  await page.addInitScript(() => {
    (window as Window & { __motionTrace?: unknown }).__motionTrace = { mutations: [], events: [] };
    const trace = (window as unknown as Window & { __motionTrace: { mutations: unknown[]; events: unknown[] } }).__motionTrace;
    const describe = (node: Node | null) => {
      const element = node instanceof Element ? node : null;
      if (!element) return "unknown";
      return `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${typeof element.className === "string" && element.className ? `.${element.className.trim().split(/\s+/).slice(0, 2).join(".")}` : ""}`;
    };
    new MutationObserver((records) => {
      for (const record of records.slice(0, 200)) {
        trace.mutations.push({ type: record.type, target: describe(record.target), attribute: record.attributeName || undefined });
      }
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "aria-expanded", "aria-hidden", "data-state", "open"] });
    for (const eventName of ["click", "pointerdown", "pointerup", "keydown", "focusin"] as const) {
      document.addEventListener(eventName, (event) => {
        const target = event.target instanceof Element ? event.target : null;
        trace.events.push({ type: eventName, target: describe(target), key: event instanceof KeyboardEvent ? event.key : undefined });
      }, true);
    }
  });
}

async function pageState(page: Page) {
  return page.evaluate(() => {
    const describe = (el: Element) => `${el.tagName.toLowerCase()}${(el as HTMLElement).id ? `#${(el as HTMLElement).id}` : ""}`;
    const visible = Array.from(document.querySelectorAll<HTMLElement>("[role='dialog'], dialog, [aria-modal='true'], [data-state='open'], [aria-expanded='true'], [class*='modal'], [class*='drawer'], [class*='menu'], [class*='popover'], [class*='tooltip']"))
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== "hidden" && getComputedStyle(el).display !== "none"; })
      .slice(0, 30).map(describe);
    const animations = typeof document.getAnimations === "function" ? document.getAnimations().slice(0, 100).map((animation) => {
      const effect = animation.effect as KeyframeEffect | null;
      const target = effect?.target as HTMLElement | null;
      const timing = effect?.getComputedTiming();
      return { name: (animation as CSSAnimation).animationName || animation.id || "waapi", target: target ? describe(target) : "unknown", duration: timing?.duration, easing: timing?.easing, currentTime: animation.currentTime, playState: animation.playState, frames: effect?.getKeyframes().slice(0, 8) };
    }) : [];
    return { visibleLayers: visible, animations, scrollY: window.scrollY };
  });
}

async function styleState(page: Page, sourceSelector: string, index: number) {
  return page.locator(sourceSelector).nth(index).evaluate((element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const values: Record<string, string> = {};
    for (const property of ["transform", "opacity", "color", "backgroundColor", "borderColor", "boxShadow", "filter", "clipPath", "outline", "maxHeight", "height"]) values[property] = style[property as keyof CSSStyleDeclaration] as string;
    return { values, text: (element.textContent || (element as HTMLInputElement).value || "").replace(/\s+/g, " ").trim().slice(0, 80), rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } };
  });
}

async function discoverCandidates(page: Page) {
  return page.evaluate(() => {
    const selectors = [
      "button", "[role='button']", "[role='tab']", "[role='menuitem']", "[aria-expanded]",
      "summary", "details", "input[type='range']", "[data-state]", "[class*='accordion']",
      "[class*='toggle']", "[class*='dropdown']", "[class*='carousel']", "[class*='slider']",
    ];
    const seen = new Set<string>();
    return selectors.flatMap((selector) => Array.from(document.querySelectorAll<HTMLElement>(selector)).map((element) => {
      const index = Array.from(document.querySelectorAll(selector)).indexOf(element);
      const text = (element.innerText || element.getAttribute("aria-label") || element.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 100);
      const key = `${selector}::${index}`;
      if (seen.has(key)) return null;
      seen.add(key);
      const safe = !/submit|reset|file|password/.test((element.getAttribute("type") || "").toLowerCase()) && !/delete|remove|logout|sign.?out|submit|send|pay|purchase|checkout|buy|download|upload|login|log.?in|register|book|hire|contact|mailto|external|twitter|facebook|instagram|linkedin/i.test(text);
      return { selector: `${selector}:nth-of-type(${Math.max(index + 1, 1)})`, sourceSelector: selector, index, text, safe, tag: element.tagName.toLowerCase() };
    })).filter(Boolean).slice(0, 80);
  });
}

async function runScenario(page: Page, candidate: { sourceSelector: string; index: number; text: string; tag: string; safe: boolean }, viewport: Viewport, outDir: string, id: string): Promise<InteractionResult> {
  const selector = `${candidate.sourceSelector}:nth-of-type(${candidate.index + 1})`;
  const beforePath = path.join(outDir, `${id}-before.png`);
  const afterPath = path.join(outDir, `${id}-after.png`);
  if (!candidate.safe) {
    return { id, kind: candidate.sourceSelector, selector, text: candidate.text, viewport, action: "skipped", screenshotBefore: "", screenshotAfter: "", changedStyles: {}, visibleLayersBefore: [], visibleLayersAfter: [], mutations: [], animationsBefore: [], animationsAfter: [], skippedReason: "text/type may submit, navigate, mutate data, or leave the reference site" };
  }
  try {
    const locator = page.locator(candidate.sourceSelector).nth(candidate.index);
    if (!(await locator.count()) || !(await locator.isVisible())) throw new Error("not visible");
    await locator.scrollIntoViewIfNeeded();
    const before = await styleState(page, candidate.sourceSelector, candidate.index);
    const beforeState = await pageState(page);
    await page.screenshot({ path: beforePath });
    const start = await page.evaluate(() => (window as Window & { __motionTrace?: unknown }).__motionTrace);

    if (candidate.sourceSelector === "input[type='range']") {
      await locator.focus();
      await page.keyboard.press("ArrowRight");
    } else if (candidate.tag === "summary" || candidate.sourceSelector.includes("tab") || candidate.sourceSelector.includes("menuitem") || candidate.sourceSelector.includes("aria-expanded") || candidate.sourceSelector.includes("accordion") || candidate.sourceSelector.includes("toggle") || candidate.sourceSelector.includes("dropdown")) {
      await locator.click({ force: true, timeout: 1500 });
    } else {
      await locator.hover({ force: true, timeout: 1500 });
      await page.waitForTimeout(250);
      await locator.focus();
      await page.keyboard.press("Enter").catch(() => undefined);
    }
    await page.waitForTimeout(700);
    const after = await styleState(page, candidate.sourceSelector, candidate.index).catch(() => ({ values: {}, text: candidate.text, rect: { x: 0, y: 0, width: 0, height: 0 } }));
    const afterState = await pageState(page);
    const trace = await page.evaluate(() => (window as unknown as Window & { __motionTrace?: { mutations?: unknown[]; events?: unknown[] } }).__motionTrace || { mutations: [], events: [] });
    const changedStyles: Record<string, { before: string; after: string }> = {};
    const beforeValues = before.values as Record<string, string>;
    const afterValues = after.values as Record<string, string>;
    for (const key of Object.keys(beforeValues)) if (beforeValues[key] !== afterValues[key]) changedStyles[key] = { before: beforeValues[key], after: afterValues[key] };
    await page.screenshot({ path: afterPath });
    return { id, kind: candidate.sourceSelector, selector, text: candidate.text, viewport, action: "hover + focus + safe activation", screenshotBefore: path.basename(beforePath), screenshotAfter: path.basename(afterPath), changedStyles, visibleLayersBefore: beforeState.visibleLayers, visibleLayersAfter: afterState.visibleLayers, mutations: [...(trace.mutations || []) as Array<{ type: string; target: string; attribute?: string }>].slice(0, 100), animationsBefore: beforeState.animations, animationsAfter: afterState.animations };
  } catch (error) {
    return { id, kind: candidate.sourceSelector, selector, text: candidate.text, viewport, action: "failed", screenshotBefore: "", screenshotAfter: "", changedStyles: {}, visibleLayersBefore: [], visibleLayersAfter: [], mutations: [], animationsBefore: [], animationsAfter: [], skippedReason: error instanceof Error ? error.message : "probe failed" };
  }
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const results: InteractionResult[] = [];
  try {
    for (const viewport of viewports) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      await installRecorder(page);
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
      await page.waitForTimeout(1200);
      const candidates = await discoverCandidates(page);
      await page.screenshot({ path: path.join(outDir, `interaction-${viewport.name}-baseline.png`) });
      for (let index = 0; index < candidates.length; index += 1) {
        const candidate = candidates[index] as { sourceSelector: string; index: number; text: string; tag: string; safe: boolean };
        if (!candidate.safe) { results.push(await runScenario(page, candidate, viewport, outDir, `${viewport.name}-${index}-${safeName(candidate.text)}`)); continue; }
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
        await page.waitForTimeout(700);
        results.push(await runScenario(page, candidate, viewport, outDir, `${viewport.name}-${index}-${safeName(candidate.text)}`));
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(outDir, "interaction-data.json"), JSON.stringify({ url, extractedAt: new Date().toISOString(), viewports, total: results.length, successful: results.filter((result) => result.action !== "skipped" && result.action !== "failed").length, results }, null, 2), "utf8");
  console.log(`[InteractionExtract] Saved interaction-data.json with ${results.length} scenarios to ${outDir}`);
}

main().catch((error) => { console.error("[InteractionExtract] Error:", error); process.exit(1); });
