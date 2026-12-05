# Cinematic Cobalt Portfolio Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the 11 recently added v1 portfolio templates feel art-directed and polished, with accessible motion and layouts that work at phone, tablet, and desktop sizes.

**Architecture:** Keep the existing portfolio data model, Studio callbacks, and shared section blocks. Give the six academic templates distinct visual compositions through their existing archetype variants and block markup, then refine the five dedicated renderers and share a reduced-motion-aware motion treatment.

**Tech Stack:** Next.js 14.2, React 18, Tailwind CSS 3, existing CSS and `IntersectionObserver`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-cinematic-cobalt-portfolio-redesign-design.md`

## Global Constraints

- Work only in the isolated `main` worktree; `src/` on the active `portfolio-v2` checkout is protected by R3.
- Keep compatibility with Next.js 14.2, React 18, and Tailwind 3.
- Do not change portfolio schema, Studio state/storage, export behavior, or existing portfolio data.
- Do not add a new animation dependency or heavyweight 3D renderer.
- Preserve user-controlled theme colors, editability, existing section IDs, URL sanitization, and public AI/video exclusions.
- At 375, 768, 1024, and 1440 CSS pixels, do not allow horizontal overflow or clipped headings/media.
- Under `prefers-reduced-motion`, show content immediately and disable parallax and decorative loops.
- Do not commit or push; the isolated worktree already contains unrelated uncommitted work.

## Review Focus

- **Long Vietnamese names/headlines at 375px:** text may clip or overwhelm the hero; test long copy at mobile width in Task 1.
- **Missing avatar or project media:** no broken frame or empty media column; include no-media fixtures in Task 2.
- **User-customized light/dark colors:** decoration must not reduce text contrast or overwrite theme values; verify both theme polarities in Task 2.
- **Reduced-motion preference:** reveal content must not stay hidden and loops/parallax must stop; test in Task 3.
- **Studio editability and keyboard use:** new layout wrappers must retain section selection, inline editing, focus visibility, and operable controls; test in Tasks 2 and 4.

---

### Task 1: Add Responsive Visual Regression Coverage

**Files:**
- Modify: `tests/template-catalog.spec.ts`
- Reference: `src/app/studio/page.tsx` (existing Desktop/Tablet/Mobile preview controls)

**Interfaces:**
- Consumes: the existing template IDs and Studio selector `getByRole('combobox', { name: 'Chọn bộ Template' })`.
- Produces: a Playwright regression test for the 11-template catalog at 375, 768, 1024, and 1440 CSS pixels.

- [ ] **Step 1: Write a failing Playwright test named `all upgraded templates fit phone, tablet, and desktop previews`**

  Select each of the 11 template IDs; at each viewport width, assert the preview root and `#hero` are visible, and that the preview document's `scrollWidth` is no greater than its `clientWidth`.

- [ ] **Step 2: Run the focused test on an unused port**

  Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/template-catalog.spec.ts`
  
  Expected: existing layout overflow or viewport mismatch fails the new assertion; do not use or stop ports 3000, 3210, or 3219.

- [ ] **Step 3: Keep the test isolated from the active user's draft**

  Use `/studio?new=1`, select templates only in the Playwright-owned page, and set viewport sizes through Playwright.

- [ ] **Step 4: Re-run the focused test after the visual tasks**

  Expected: all 11 templates pass at each required width.

### Task 2: Redesign the Six Academic Compositions

**Files:**
- Modify: `src/templates/blocks/HeroBlock.tsx`
- Modify: `src/templates/blocks/AboutBlock.tsx`
- Modify: `src/templates/blocks/ProjectsShowcaseBlock.tsx`
- Modify: `src/templates/archetypes/archetypeStyles.ts`
- Modify: `src/app/globals.css`
- Test: `tests/template-catalog.spec.ts`

**Interfaces:**
- Consumes: `TemplateShell`'s existing `archetypeId`, `getArchetypeDefaultVariants`, `InlineEditableText`, and block callback contracts.
- Produces: distinct compositions for `assignment-dossier`, `study-scrapbook`, `swiss-casestudy`, `academic-bento`, `editorial-magazine`, and `academic-print-cv` without changing the portfolio schema.

- [ ] **Step 1: Add a failing test named `academic templates keep hero content readable without layout collisions`**

  For each academic template, assert the hero heading and available avatar are visible and do not overlap at 375px and 1440px. Add a no-avatar/no-project-media case and assert the text content occupies the available width without an empty frame.

- [ ] **Step 2: Run the focused academic test**

  Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/template-catalog.spec.ts --grep "academic templates"`
  
  Expected: FAIL where the shared composition clips or collides with its content.

- [ ] **Step 3: Implement six template-specific layouts using existing archetype variants**

  Keep inline editing and section selection wired through the existing block props. Use the existing theme CSS variables for accents; do not hardcode a replacement palette over user colors. Keep text readable when avatar or project media is absent.

- [ ] **Step 4: Verify the academic test and inspect screenshots**

  Run the focused Playwright test at 375px and 1440px. Review the six first screens in a real browser; each should have a recognizable composition, not only a different border, shadow, or radius.

### Task 3: Add Purposeful Shared Motion

**Files:**
- Modify: `src/templates/archetypes/TemplateShell.tsx`
- Modify: `src/app/globals.css`
- Test: `tests/template-catalog.spec.ts`

**Interfaces:**
- Consumes: the current reveal classes, `IntersectionObserver`, `theme.effects`, and template root `data-effect-*` attributes.
- Produces: a finite hero entrance, once-only scroll reveals with a short capped stagger, and restrained hover depth on pointer devices; no new runtime dependency.

- [ ] **Step 1: Add a failing test named `reduced motion leaves all template content visible and stops motion`**

  Emulate `prefers-reduced-motion: reduce`; assert reveal targets have final opacity, transitions/animations are disabled, and content remains readable before scrolling.

- [ ] **Step 2: Run the reduced-motion test**

  Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/template-catalog.spec.ts --grep "reduced motion"`
  
  Expected: FAIL if any reveal remains hidden or any decorative loop/parallax remains active.

- [ ] **Step 3: Implement motion in the shared shell and CSS**

  Assign stagger delays capped at 350ms; keep card tilt hover-only and gated to hover-capable pointers. Under reduced motion, skip scroll-driven entrance states and disable parallax/loops while preserving all final content.

- [ ] **Step 4: Verify normal and reduced-motion behavior**

  Run the focused motion tests; confirm the first viewport appears immediately and later sections reveal once without scroll-jacking.

### Task 4: Responsive QA for the Five Dedicated Renderers

**Files:**
- Review and modify only where visual QA fails:
  - `src/templates/archetypes/FolioFlowTemplate.tsx`
  - `src/templates/archetypes/StudioAtelierTemplate.tsx`
  - `src/templates/archetypes/ContourTelemetryTemplate.tsx`
  - `src/templates/archetypes/CyberLanyardTemplate.tsx`
  - `src/templates/archetypes/KineticGalleryTemplate.tsx`
- Modify: `src/app/globals.css` (only if shared responsive fixes are appropriate)
- Test: `tests/template-catalog.spec.ts`

**Interfaces:**
- Consumes: existing dedicated renderer props and current motion/accessibility behavior.
- Produces: touch-friendly compositions at 375px and 768px while preserving desktop layouts and each renderer's existing interactions.

- [ ] **Step 1: Add a failing test named `dedicated templates work with touch viewports and keep their controls operable`**

  For the five dedicated IDs, verify no horizontal overflow at 375px and 768px, and that their primary navigation/project controls remain visible and keyboard-operable.

- [ ] **Step 2: Run the dedicated-renderer test**

  Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/template-catalog.spec.ts --grep "dedicated templates"`
  
  Expected: any current mobile/tablet overflow or hidden control is reported before changing its renderer.

- [ ] **Step 3: Fix only observed responsive or motion defects**

  Remove cursor-follow/tilt dependence on touch; simplify ambient effects at small widths; retain each renderer's theme, section IDs, and interaction behavior.

- [ ] **Step 4: Re-run the dedicated-renderer test and inspect 768px/1024px screenshots**

  Expected: controls fit, content hierarchy remains clear, and no clipped media or headings remain.

### Task 5: Final Verification and Handover

**Files:**
- Modify: `Rule/10_live_progress_upgrade.md`
- Verify: all files changed in Tasks 1–4

- [ ] **Step 1: Run the focused template suite**

  Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/template-catalog.spec.ts`
  
  Expected: all catalog, composition, responsive, reduced-motion, and existing export checks pass.

- [ ] **Step 2: Run typecheck and whitespace validation**

  Run: `npm.cmd run typecheck`
  
  Expected: exit code 0.
  
  Run: `git diff --check`
  
  Expected: no whitespace errors.

- [ ] **Step 3: Update the live progress rule**

  Record the exact responsive viewport matrix, reduced-motion checks, screenshot review, and test results. Do not claim a production build or deployment unless run separately.
