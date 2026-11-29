/**
 * Pure-TypeScript standalone motion/transition asset generator for Portfolio v2.
 *
 * Contains ZERO React or CSS module imports so Node.js, `tsx`, and Playwright
 * scripts without a CSS loader can import `buildBetaStandaloneMotionAssets`
 * directly from `'@beta/effects/motion-assets'`.
 * (Next.js / bundler consumers may import from `'@beta/effects'` or `'@beta/effects/motion-assets'`.)
 */

import type {
  BetaMotionConfig,
  BetaRevealStyle,
  BetaTransitionPreset,
} from '@beta/core/types';
import type { BetaMotionAssets } from '@beta/core/export-v2';

const VALID_REVEAL_STYLES: readonly BetaRevealStyle[] = [
  'blur-fade',
  'slide-up',
  'none',
];

const VALID_TRANSITION_PRESETS: readonly BetaTransitionPreset[] = [
  'smooth-scroll',
  'fade-morph',
  'slide-deck',
];

interface NormalizedStandaloneConfig {
  revealStyle: BetaRevealStyle;
  staggerMs: number;
  transitionPreset: BetaTransitionPreset;
  cardElevation: boolean;
  enableReplay: boolean;
  enableHswControls: boolean;
}

function normalizeStandaloneConfig(
  input?: Partial<BetaMotionConfig> | null,
): NormalizedStandaloneConfig {
  const rawReveal = input?.revealStyle;
  const revealStyle: BetaRevealStyle =
    rawReveal && VALID_REVEAL_STYLES.includes(rawReveal)
      ? rawReveal
      : 'blur-fade';

  const rawPreset = input?.transitionPreset;
  const transitionPreset: BetaTransitionPreset =
    rawPreset && VALID_TRANSITION_PRESETS.includes(rawPreset)
      ? rawPreset
      : 'smooth-scroll';

  const rawStagger = Number(input?.staggerMs);
  const staggerMs = Number.isFinite(rawStagger)
    ? Math.max(0, Math.min(300, Math.round(rawStagger)))
    : 70;

  return {
    revealStyle,
    staggerMs,
    transitionPreset,
    cardElevation:
      typeof input?.cardElevation === 'boolean' ? input.cardElevation : true,
    enableReplay:
      typeof input?.enableReplay === 'boolean' ? input.enableReplay : true,
    enableHswControls:
      typeof input?.enableHswControls === 'boolean'
        ? input.enableHswControls
        : true,
  };
}

function sanitizeEmbeddedAsset(source: string): string {
  return source
    .replace(/<\/style/gi, '')
    .replace(/<\/script/gi, '')
    .replace(/<!--/g, '');
}

function buildStandaloneCss(cfg: NormalizedStandaloneConfig): string {
  const initialCss =
    cfg.revealStyle === 'none'
      ? `
[data-beta-reveal] {
  opacity: 1;
  filter: none;
  transform: none;
  transition: none;
}`
      : cfg.revealStyle === 'slide-up'
        ? `
[data-beta-reveal] {
  opacity: 0;
  filter: none;
  transform: translateY(24px);
  transition:
    opacity 600ms cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 600ms cubic-bezier(0.2, 0.8, 0.2, 1);
  transition-delay: var(--beta-reveal-delay, 0ms);
}`
        : `
[data-beta-reveal] {
  opacity: 0;
  filter: blur(6px);
  transform: translateY(24px);
  transition:
    opacity 650ms cubic-bezier(0.2, 0.8, 0.2, 1),
    filter 650ms cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 650ms cubic-bezier(0.2, 0.8, 0.2, 1);
  transition-delay: var(--beta-reveal-delay, 0ms);
}`;

  const explicitRevealSelectors = `
[data-reveal-style="blur-fade"] [data-beta-reveal]:where(:not([data-beta-reveal="slide-up"]):not([data-beta-reveal="none"])),
[data-beta-reveal="blur-fade"] {
  opacity: 0;
  filter: blur(6px);
  transform: translateY(24px);
  transition:
    opacity 650ms cubic-bezier(0.2, 0.8, 0.2, 1),
    filter 650ms cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 650ms cubic-bezier(0.2, 0.8, 0.2, 1);
  transition-delay: var(--beta-reveal-delay, 0ms);
}
[data-reveal-style="slide-up"] [data-beta-reveal]:where(:not([data-beta-reveal="blur-fade"]):not([data-beta-reveal="none"])),
[data-beta-reveal="slide-up"] {
  opacity: 0;
  filter: none;
  transform: translateY(24px);
  transition:
    opacity 600ms cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 600ms cubic-bezier(0.2, 0.8, 0.2, 1);
  transition-delay: var(--beta-reveal-delay, 0ms);
}
[data-beta-reveal].is-in,
[data-beta-reveal].is-revealed,
[data-reveal-style] [data-beta-reveal].is-in,
[data-reveal-style] [data-beta-reveal].is-revealed {
  opacity: 1;
  filter: blur(0px);
  transform: translateY(0);
}
[data-reveal-style="none"] [data-beta-reveal]:where(:not([data-beta-reveal="blur-fade"]):not([data-beta-reveal="slide-up"])),
[data-beta-reveal="none"] {
  opacity: 1;
  filter: none;
  transform: none;
  transition: none;
}
[data-beta-reveal][data-beta-resetting="true"],
[data-beta-resetting="true"] {
  transition: none !important;
  animation: none !important;
}`;

  const transitionCss = `
html {
  scroll-behavior: ${cfg.transitionPreset === 'smooth-scroll' ? 'smooth' : 'auto'};
}
.portfolio-export-root,
main,
.container,
.beta-transition-shell {
  max-width: 100%;
  min-width: 0;
  overflow-x: clip;
}
.beta-transition-inner {
  width: 100%;
  min-width: 0;
}
@keyframes betaSectionSmoothA {
  from { opacity: 0.92; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes betaSectionSmoothB {
  from { opacity: 0.92; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes betaSectionFadeMorphA {
  from { opacity: 0; filter: blur(6px); transform: translateY(8px) scale(0.992); }
  to { opacity: 1; filter: blur(0px); transform: translateY(0) scale(1); }
}
@keyframes betaSectionFadeMorphB {
  from { opacity: 0; filter: blur(6px); transform: translateY(8px) scale(0.992); }
  to { opacity: 1; filter: blur(0px); transform: translateY(0) scale(1); }
}
@keyframes betaSectionSlideDeckA {
  from { opacity: 0; transform: translateX(24px); }
  to { opacity: 1; transform: translateX(0); }
}
@keyframes betaSectionSlideDeckB {
  from { opacity: 0; transform: translateX(24px); }
  to { opacity: 1; transform: translateX(0); }
}
[data-transition-preset="smooth-scroll"] .beta-section-enter-a {
  animation: betaSectionSmoothA 220ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
[data-transition-preset="smooth-scroll"] .beta-section-enter-b {
  animation: betaSectionSmoothB 220ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
[data-transition-preset="fade-morph"] .beta-section-enter-a {
  animation: betaSectionFadeMorphA 340ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
[data-transition-preset="fade-morph"] .beta-section-enter-b {
  animation: betaSectionFadeMorphB 340ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
[data-transition-preset="slide-deck"] .beta-section-enter-a {
  animation: betaSectionSlideDeckA 360ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
[data-transition-preset="slide-deck"] .beta-section-enter-b {
  animation: betaSectionSlideDeckB 360ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}`;

  const hswCss = cfg.enableHswControls
    ? `
.hsw,
.beta-hsw {
  position: relative;
  display: block;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
}
.hsw-track {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  overflow-y: hidden;
  max-width: 100%;
  min-width: 0;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.hsw-track::-webkit-scrollbar {
  display: none;
}
.hsw-track > * {
  flex-shrink: 0;
}
.hsw.can-left .hsw-track,
.beta-hsw.can-left .hsw-track {
  -webkit-mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 100%);
  mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 100%);
}
.hsw.can-right .hsw-track,
.beta-hsw.can-right .hsw-track {
  -webkit-mask-image: linear-gradient(to right, #000 0, #000 calc(100% - 28px), transparent 100%);
  mask-image: linear-gradient(to right, #000 0, #000 calc(100% - 28px), transparent 100%);
}
.hsw.can-left.can-right .hsw-track,
.beta-hsw.can-left.can-right .hsw-track {
  -webkit-mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 calc(100% - 28px), transparent 100%);
  mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 calc(100% - 28px), transparent 100%);
}
.hsw-b {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 3;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  border: 1px solid rgba(28, 25, 23, 0.14);
  background: rgba(255, 255, 255, 0.94);
  color: #1c1917;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12);
  cursor: pointer;
  padding: 0;
  font-size: 18px;
  line-height: 1;
}
.hsw-b.l { left: 4px; }
.hsw-b.r { right: 4px; }
.hsw-b[hidden] { display: none !important; }
@media (hover: none) {
  .hsw-b { display: none !important; }
}`
    : '';

  const replayBtnCss = cfg.enableReplay
    ? `
.beta-replay-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 9999px;
  border: 1px solid rgba(146, 64, 14, 0.35);
  background: rgba(255, 255, 255, 0.92);
  color: #78350f;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 160ms ease, border-color 160ms ease;
}
.beta-replay-btn:hover {
  background: #fef3c7;
  border-color: rgba(146, 64, 14, 0.6);
}
.beta-replay-btn.is-floating {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 40;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.14);
}`
    : '';

  const cardElevationCss = cfg.cardElevation
    ? `
@media (hover: hover) {
  [data-card-elevation="true"] .surface-block,
  [data-card-elevation="true"] .chapter-article,
  [data-card-elevation="true"] .highlight-card,
  [data-card-elevation="true"] .skill-card,
  [data-card-elevation="true"] .conclusion-card,
  [data-card-elevation="true"] [data-beta-card],
  [data-card-elevation="enabled"] [data-beta-card] {
    transition:
      transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1),
      box-shadow 240ms ease;
  }
  [data-card-elevation="true"] .surface-block:hover,
  [data-card-elevation="true"] .chapter-article:hover,
  [data-card-elevation="true"] .highlight-card:hover,
  [data-card-elevation="true"] .skill-card:hover,
  [data-card-elevation="true"] .conclusion-card:hover,
  [data-card-elevation="true"] [data-beta-card]:hover,
  [data-card-elevation="enabled"] [data-beta-card]:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 28px -8px rgba(15, 23, 42, 0.14);
  }
}`
    : '';

  const reducedAndPrintCss = `
@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto !important;
  }
  [data-beta-reveal],
  [data-reveal-style] [data-beta-reveal] {
    opacity: 1 !important;
    transform: none !important;
    filter: none !important;
    transition: none !important;
  }
  .beta-section-enter-a,
  .beta-section-enter-b {
    animation: none !important;
    transform: none !important;
    filter: none !important;
  }
  .hsw-track {
    scroll-behavior: auto !important;
  }
  .surface-block,
  .chapter-article,
  .highlight-card,
  .skill-card,
  .conclusion-card,
  [data-beta-card] {
    transition: none !important;
    transform: none !important;
  }
}
@media print {
  [data-beta-reveal],
  [data-reveal-style] [data-beta-reveal] {
    opacity: 1 !important;
    transform: none !important;
    filter: none !important;
    transition: none !important;
  }
  .beta-replay-btn,
  .hsw-b {
    display: none !important;
  }
  .surface-block,
  .chapter-article,
  .highlight-card,
  .skill-card,
  .conclusion-card,
  [data-beta-card] {
    transition: none !important;
    transform: none !important;
    box-shadow: none !important;
  }
}`;

  return [
    initialCss,
    explicitRevealSelectors,
    transitionCss,
    hswCss,
    replayBtnCss,
    cardElevationCss,
    reducedAndPrintCss,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildStandaloneScript(cfg: NormalizedStandaloneConfig): string {
  const revealLiteral = JSON.stringify(cfg.revealStyle);
  const presetLiteral = JSON.stringify(cfg.transitionPreset);
  const staggerLiteral = String(cfg.staggerMs);
  const cardElevationLiteral = cfg.cardElevation ? 'true' : 'false';
  const enableReplayLiteral = cfg.enableReplay ? 'true' : 'false';
  const enableHswLiteral = cfg.enableHswControls ? 'true' : 'false';

  return `
(function () {
  var REVEAL_STYLE = ${revealLiteral};
  var TRANSITION_PRESET = ${presetLiteral};
  var STAGGER_MS = ${staggerLiteral};
  var CARD_ELEVATION = ${cardElevationLiteral};
  var ENABLE_REPLAY = ${enableReplayLiteral};
  var ENABLE_HSW = ${enableHswLiteral};

  function isReducedMotion() {
    return !!(
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function applyBodyAttributes() {
    if (!document.body) return;
    if (!document.body.getAttribute('data-reveal-style')) {
      document.body.setAttribute('data-reveal-style', REVEAL_STYLE);
    }
    if (!document.body.getAttribute('data-transition-preset')) {
      document.body.setAttribute('data-transition-preset', TRANSITION_PRESET);
    }
    document.body.setAttribute(
      'data-card-elevation',
      CARD_ELEVATION && !isReducedMotion() ? 'true' : 'false'
    );
  }

  var activeObserver = null;
  var activeScrollHandler = null;
  var activeFallbackTimer = null;

  function cleanupRevealListeners() {
    if (activeObserver) {
      activeObserver.disconnect();
      activeObserver = null;
    }
    if (activeScrollHandler) {
      window.removeEventListener('scroll', activeScrollHandler);
      activeScrollHandler = null;
    }
    if (activeFallbackTimer !== null) {
      clearTimeout(activeFallbackTimer);
      activeFallbackTimer = null;
    }
  }

  function revealNode(node) {
    node.classList.add('is-in');
    node.classList.add('is-revealed');
  }

  function isNearOrAboveViewport(node) {
    var rect = node.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    return rect.top <= vh + 24;
  }

  function startReveal() {
    cleanupRevealListeners();
    var nodes = document.querySelectorAll('[data-beta-reveal]');
    if (!nodes.length) return;

    var reduced = isReducedMotion();
    for (var i = 0; i < nodes.length; i++) {
      if (!nodes[i].getAttribute('data-beta-reveal')) {
        nodes[i].setAttribute('data-beta-reveal', REVEAL_STYLE);
      }
      var delay = (i % 8) * STAGGER_MS;
      nodes[i].style.setProperty('--beta-reveal-delay', delay + 'ms');
    }

    if (REVEAL_STYLE === 'none' || reduced || typeof IntersectionObserver === 'undefined') {
      for (var k = 0; k < nodes.length; k++) {
        revealNode(nodes[k]);
      }
      return;
    }

    var pending = [];
    for (var j = 0; j < nodes.length; j++) {
      if (isNearOrAboveViewport(nodes[j])) {
        revealNode(nodes[j]);
      } else {
        pending.push(nodes[j]);
      }
    }

    if (!pending.length) return;

    activeObserver = new IntersectionObserver(
      function (entries) {
        for (var eIdx = 0; eIdx < entries.length; eIdx++) {
          var entry = entries[eIdx];
          if (entry.isIntersecting || isNearOrAboveViewport(entry.target)) {
            revealNode(entry.target);
            if (activeObserver) {
              activeObserver.unobserve(entry.target);
            }
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -16px 0px' }
    );

    for (var p = 0; p < pending.length; p++) {
      activeObserver.observe(pending[p]);
    }

    activeScrollHandler = function () {
      for (var s = 0; s < pending.length; s++) {
        if (!pending[s].classList.contains('is-in') && isNearOrAboveViewport(pending[s])) {
          revealNode(pending[s]);
          if (activeObserver) {
            activeObserver.unobserve(pending[s]);
          }
        }
      }
    };
    window.addEventListener('scroll', activeScrollHandler, { passive: true });

    activeFallbackTimer = setTimeout(function () {
      for (var f = 0; f < pending.length; f++) {
        revealNode(pending[f]);
      }
      cleanupRevealListeners();
    }, 1500);
  }

  function replayAll() {
    var nodes = document.querySelectorAll('[data-beta-reveal]');
    if (!nodes.length) return;
    if (REVEAL_STYLE === 'none' || isReducedMotion()) {
      for (var i = 0; i < nodes.length; i++) {
        revealNode(nodes[i]);
      }
      return;
    }

    cleanupRevealListeners();
    for (var j = 0; j < nodes.length; j++) {
      nodes[j].setAttribute('data-beta-resetting', 'true');
      nodes[j].classList.remove('is-in');
      nodes[j].classList.remove('is-revealed');
    }

    var raf = window.requestAnimationFrame;
    if (typeof raf === 'function') {
      raf(function () {
        raf(function () {
          for (var r = 0; r < nodes.length; r++) {
            nodes[r].removeAttribute('data-beta-resetting');
          }
          startReveal();
        });
      });
    } else {
      for (var r = 0; r < nodes.length; r++) {
        nodes[r].removeAttribute('data-beta-resetting');
      }
      startReveal();
    }
  }

  function setupReplayControls() {
    if (!ENABLE_REPLAY) return;
    window.__betaReplayMotion = replayAll;
    window.BetaMotion = { replay: replayAll };

    var existing = document.querySelectorAll('[data-beta-replay]');
    if (existing.length > 0) {
      for (var i = 0; i < existing.length; i++) {
        existing[i].addEventListener('click', replayAll);
      }
      return;
    }

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'beta-replay-btn no-print';
    btn.setAttribute('data-beta-replay', 'true');
    btn.textContent = 'Ch\u1ea1y l\u1ea1i hi\u1ec7u \u1ee9ng';
    btn.addEventListener('click', replayAll);

    var navLinks = document.querySelector('.nav-links');
    if (navLinks) {
      var printBtn = navLinks.querySelector('.btn-print');
      if (printBtn) {
        navLinks.insertBefore(btn, printBtn);
      } else {
        navLinks.appendChild(btn);
      }
    } else if (document.body) {
      btn.className = 'beta-replay-btn is-floating no-print';
      document.body.appendChild(btn);
    }
  }

  function setupHswStrips() {
    if (!ENABLE_HSW) return;
    var strips = document.querySelectorAll('.hsw, .beta-hsw, [data-beta-hsw]');
    if (!strips.length) return;

    for (var i = 0; i < strips.length; i++) {
      (function (root) {
        if (root.getAttribute('data-hsw-bound') === 'true') return;
        root.setAttribute('data-hsw-bound', 'true');
        if (!root.classList.contains('hsw')) {
          root.classList.add('hsw');
        }

        var track = root.querySelector('.hsw-track');
        if (!track) {
          track = document.createElement('div');
          track.className = 'hsw-track';
          while (root.firstChild) {
            track.appendChild(root.firstChild);
          }
          root.appendChild(track);
        }

        var leftBtn = root.querySelector('.hsw-b.l');
        if (!leftBtn) {
          leftBtn = document.createElement('button');
          leftBtn.type = 'button';
          leftBtn.className = 'hsw-b l';
          leftBtn.setAttribute('aria-label', 'Cu\u1ed9n sang tr\u00e1i');
          leftBtn.textContent = '\u2039';
          root.appendChild(leftBtn);
        }

        var rightBtn = root.querySelector('.hsw-b.r');
        if (!rightBtn) {
          rightBtn = document.createElement('button');
          rightBtn.type = 'button';
          rightBtn.className = 'hsw-b r';
          rightBtn.setAttribute('aria-label', 'Cu\u1ed9n sang ph\u1ea3i');
          rightBtn.textContent = '\u203a';
          root.appendChild(rightBtn);
        }

        function update() {
          var isOverflow = track.scrollWidth > track.clientWidth + 1;
          var canLeft = isOverflow && track.scrollLeft > 1;
          var canRight =
            isOverflow && track.scrollLeft + track.clientWidth < track.scrollWidth - 1;
          if (isOverflow) root.classList.add('has-overflow');
          else root.classList.remove('has-overflow');
          if (canLeft) root.classList.add('can-left');
          else root.classList.remove('can-left');
          if (canRight) root.classList.add('can-right');
          else root.classList.remove('can-right');
          leftBtn.hidden = !canLeft;
          rightBtn.hidden = !canRight;
        }

        leftBtn.addEventListener('click', function () {
          var step = Math.max(160, Math.round(track.clientWidth * 0.65));
          if (typeof track.scrollBy === 'function') {
            track.scrollBy({ left: -step, behavior: isReducedMotion() ? 'auto' : 'smooth' });
          } else {
            track.scrollLeft -= step;
          }
        });

        rightBtn.addEventListener('click', function () {
          var step = Math.max(160, Math.round(track.clientWidth * 0.65));
          if (typeof track.scrollBy === 'function') {
            track.scrollBy({ left: step, behavior: isReducedMotion() ? 'auto' : 'smooth' });
          } else {
            track.scrollLeft += step;
          }
        });

        track.addEventListener('scroll', update, { passive: true });
        track.addEventListener(
          'wheel',
          function (e) {
            if (track.scrollWidth <= track.clientWidth + 1) return;
            if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.deltaY === 0) return;
            var atLeft = track.scrollLeft <= 0;
            var atRight = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
            if ((e.deltaY < 0 && !atLeft) || (e.deltaY > 0 && !atRight)) {
              e.preventDefault();
              track.scrollLeft += e.deltaY;
              update();
            }
          },
          { passive: false }
        );

        window.addEventListener('resize', update);
        if (typeof ResizeObserver !== 'undefined') {
          var ro = new ResizeObserver(update);
          ro.observe(track);
        }
        if (typeof MutationObserver !== 'undefined') {
          var mo = new MutationObserver(update);
          mo.observe(track, { childList: true, subtree: true, characterData: true });
        }

        update();
      })(strips[i]);
    }
  }

  var sectionAnimCycle = 0;
  function setupAnchorTransitions() {
    if (TRANSITION_PRESET === 'smooth-scroll') return;
    var links = document.querySelectorAll('a[href^="#"]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function (e) {
        if (isReducedMotion()) return;
        var href = this.getAttribute('href');
        if (!href || href.length < 2) return;
        var id = href.slice(1);
        var target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        if (typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        target.classList.remove('beta-section-enter-a');
        target.classList.remove('beta-section-enter-b');
        sectionAnimCycle += 1;
        var cls =
          sectionAnimCycle % 2 === 1
            ? 'beta-section-enter-a'
            : 'beta-section-enter-b';
        target.classList.add(cls);
        setTimeout(function () {
          target.classList.remove(cls);
        }, 480);
      });
    }
  }

  function init() {
    applyBodyAttributes();
    startReveal();
    setupReplayControls();
    setupHswStrips();
    setupAnchorTransitions();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
`.trim();
}

/**
 * Generates self-contained, XSS-sanitized CSS and vanilla ES5-compatible JS
 * for standalone HTML/ZIP portfolio exports.
 *
 * Node/`tsx`/Playwright scripts without a CSS loader MUST import this helper
 * from `'@beta/effects/motion-assets'` (Next.js/bundler consumers can use `'@beta/effects'`).
 */
export function buildBetaStandaloneMotionAssets(
  config: BetaMotionConfig,
): BetaMotionAssets {
  const normalized = normalizeStandaloneConfig(config);
  const css = sanitizeEmbeddedAsset(buildStandaloneCss(normalized));
  const script = sanitizeEmbeddedAsset(buildStandaloneScript(normalized));
  return { css, script };
}
