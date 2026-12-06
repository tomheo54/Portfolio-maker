# FolioFlow Reference Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild FolioFlow as a responsive cobalt-and-cream editorial portfolio closely guided by `refs/ref-01/`, without breaking Studio, public, project-detail, or visual-primitive behavior.

**Architecture:** Keep `FolioFlowTemplate` as the dedicated renderer consuming the unchanged `PortfolioDocument` and `ArchetypeTemplateProps` contracts. Add small reusable motion wrappers under `src/components/motion/`, then compose the existing sections and project data into a chapter-led layout while preserving section anchors, theme customization, callbacks, and `AssignmentDetailModal`.

**Tech Stack:** Next.js 14.2, React 18, Tailwind CSS 3, `motion/react`, existing Visual Primitives, Playwright.

**Spec:** `refs/ref-01/spec.md`; broader constraints in `docs/superpowers/specs/2026-12-05-reference-driven-v1-redesign-design.md`.

## Global Constraints

- Preserve schema props, Studio edit selection/layout controls, section anchors, project-modal keyboard access, URL sanitization, and public/ZIP content exclusions.
- Preserve `AvatarFrame`, `MediaFrame`, `BackgroundIllustrationLayer`, `DecorationLayer`, and `VisualEffectsLayer` integration.
- Keep all content visible under `prefers-reduced-motion`; do not use linear transitions except continuous decorative loops.
- Use reference measurements as art direction, not as a pixel-for-pixel copy or source of copied text/assets.
- Do not modify schema, portfolio data, Batch, exporter, `src/app/globals.css`, or unrelated Studio files.
- Never stop/restart ports 3000, 3220, or 3222; do not build into the active `.next`.

## Review Focus

- Studio-selected hero image side and visibility must still control the composition; verify with the FolioFlow Studio test.
- Vietnamese headings and project titles can be long; verify wrapped bounds and no horizontal overflow at 390px.
- Missing project media must retain a useful numbered cover treatment; verify with a project fixture lacking media.
- Project detail remains keyboard-operable and includes full project content; verify with existing modal regression.
- Reduced motion must suppress entrance, parallax, and looping effects while preserving navigation; verify via Playwright reduced-motion emulation.

## File Map

- `src/components/motion/PortfolioMotionPrimitives.tsx` — small reusable reveal, stagger, spotlight, and decorative-parallax primitives that honor reduced motion.
- `src/templates/archetypes/FolioFlowTemplate.tsx` — FolioFlow-specific page structure, responsive visual system, and motion composition.
- `tests/v1-template-design.spec.ts` — regression tests for FolioFlow art direction, layout inputs, missing media, keyboard, and reduced motion.
- `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md` — current state, changed paths, verification, and exact next step.
- `Rule/10_live_progress_upgrade.md` — verified FolioFlow progress and caveats only.

---

### Task 1: Pin FolioFlow contracts and visual behavior

**Files:**
- Modify: `tests/v1-template-design.spec.ts`
- Read-only fixture: `src/data/presets/portfolio-mau-hoan-chinh.json`

**Interfaces:**
- Consumes: Studio route, FolioFlow template selector, `ArchetypeTemplateProps`, and existing sample portfolio.
- Produces: named Playwright coverage proving FolioFlow renders user sections, exposes its editorial signature, respects hero layout controls, and opens project detail by keyboard.

- [ ] Add focused assertions for the FolioFlow-specific heading, cobalt/cream chapter surfaces, project index, and footer contact without asserting private CSS implementation details.
- [ ] Cover long Vietnamese heading text, missing media, and reduced motion in the same FolioFlow scenario.
- [ ] Run the focused FolioFlow test and record the current baseline.

### Task 2: Add shared reduced-motion-aware primitives

**Files:**
- Create: `src/components/motion/PortfolioMotionPrimitives.tsx`
- Modify: `src/components/motion/index.ts` (only if an index exists)

**Interfaces:**
- Consumes: the app's `MotionPreferenceProvider`/`LazyMotion` context and `motion/react`.
- Produces: typed `PortfolioReveal`, `PortfolioStagger`, `PortfolioSpotlight`, and `PortfolioParallax` wrappers; each renders children normally when reduced motion is requested.

- [ ] Implement wrappers with opacity/transform-only entrance, modest stagger, pointer-safe spotlight, and decorative-only parallax.
- [ ] Keep components SSR-safe and ensure motion imports use the existing lazy feature provider.
- [ ] Run typecheck and the focused reduced-motion assertions.

### Task 3: Recompose FolioFlow

**Files:**
- Modify: `src/templates/archetypes/FolioFlowTemplate.tsx`

**Interfaces:**
- Consumes: unchanged `ArchetypeTemplateProps`, all current portfolio section fields, shared visual primitives, Task 2 motion wrappers.
- Produces: responsive hero, alternating editorial surface rhythm, skills/profile compositions, accessible project spreads, circular process motif, and closing contact/conclusion.

- [ ] Apply reference palette, measured typography scale, grid spacing, persistent chapter controls, numbered counter, and ticker through section-aware CSS variables that still honor user section colors/fonts.
- [ ] Rebuild the hero and profile hierarchy while keeping `variant`, `mediaPosition`, `layoutInverted`, `showAvatar`, avatar URL, decorations, and hero CTA behavior intact.
- [ ] Present all project summaries/media/tags/metrics and preserve `AssignmentDetailModal` navigation and keyboard activation.
- [ ] Retain education, experience, skills, conclusion, contact, and course fields in their existing user-defined section order.
- [ ] Run Task 1 regression plus reduced-motion, mobile overflow, and Studio hero-layout tests.

### Task 4: Browser validation and handover

**Files:**
- Modify: `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md`
- Modify: `Rule/10_live_progress_upgrade.md`

**Interfaces:**
- Consumes: completed renderer and focused test results.
- Produces: desktop/mobile viewport evidence, exact commands/results, modified file list, and next Giai đoạn 14 step.

- [ ] Inspect live FolioFlow at 1440x900 and 390x844, with slow 800px scroll increments and 600ms pauses; capture viewport screenshots and computed styles.
- [ ] Run `tests/v1-template-design.spec.ts`, `tests/motion-experience.spec.ts`, `tests/public-portfolio-mobile-overflow.spec.ts`, typecheck, and `git diff --check` using the existing safe preview setup.
- [ ] Record only verified results and note any test/build limitation; do not touch portfolio data or restart existing servers.
