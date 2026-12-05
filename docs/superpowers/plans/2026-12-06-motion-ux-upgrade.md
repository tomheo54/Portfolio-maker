# Motion UX Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add purposeful Motion.dev feedback to the existing Factory, Batch, Studio, and portfolio experiences without sacrificing accessibility, performance, or ZIP functionality.

**Architecture:** Add the `motion` React package and a small client-only reduced-motion provider, then use Motion only in the user-facing client boundaries that benefit from it. Use `LazyMotion` with async-loaded `domAnimation` features and `m` components; keep server-rendered page content and the current CSS/vanilla animation path for offline ZIP exports. Avoid animating text entry, drag transforms, or content required for first render.

**Tech Stack:** React 18, Next.js 14 App Router, Tailwind CSS 3, Motion.dev for React, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-motion-ux-upgrade-design.md`

## Global Constraints

- Confirm the current official Motion.dev React API and support for React 18 / Next.js 14 before adding the dependency.
- Prefer `LazyMotion` with `m` components and asynchronously loaded `domAnimation`; do not import the full `motion` component or the drag/layout feature bundle.
- The first release covers all existing user-facing routes: Factory, Batch, Studio, portfolio preview/public pages, project details, and login.
- Keep animation imports inside the smallest practical client components. Do not add a blanket client boundary to the root layout.
- Avoid running CSS reveal and Motion entrance effects on the same element. Existing static-export CSS remains the fallback for ZIP output.
- Keep initial content visible in server output; animations must not be needed to reveal information or controls.
- Respect `prefers-reduced-motion`, preserve keyboard focus and touch behavior, and avoid layout shifts.
- Keep motion feedback for existing actions only; do not change portfolio schema, storage, AI/DOCX processing, export data rules, theme choices, section IDs, URL sanitization, or public/ZIP exclusion rules.
- Keep any bundle increase localized to routes that use Motion and report the measured effect against the current build; no arbitrary numeric budget was supplied.
- Verify responsive and interaction behavior at 375, 768, 1024, and 1440 CSS pixels.
- Update `Rule/10_live_progress_upgrade.md` after each verified task with actual checks, caveats, and the next concrete handover step.
- Preserve the existing dirty worktree and open user pages; do not commit, push, merge, or deploy.

## File Map

- `package.json`, `package-lock.json` — add the single `motion` runtime dependency.
- `src/components/motion/MotionPreferenceProvider.tsx` — local client boundary for `LazyMotion`, `MotionConfig`, and the user's reduced-motion preference.
- `src/components/motion/motion-features.ts` — export only `domAnimation` for asynchronous feature loading.
- `src/app/page.tsx`, `src/app/login/page.tsx`, and focused client children under `src/components/motion/` — animate Factory/login entry feedback without converting server routes to client pages or interrupting password focus.
- `src/app/batch/page.tsx` — add restrained transitions to existing upload, progress, retry, and result states.
- `src/app/studio/page.tsx` and existing Studio dialog components — add presence feedback to existing dialogs and selection/status changes without interfering with dnd-kit or text entry.
- `src/engine/PortfolioRenderer.tsx`, `src/templates/archetypes/TemplateShell.tsx`, and shared project-detail UI — apply React-only Motion to preview/public interactions while retaining CSS for exported HTML.
- `tests/motion-experience.spec.ts` — regression tests for visible initial content, reduced motion, dialog focus, Batch status, and preview/export parity.
- `Rule/10_live_progress_upgrade.md` — incremental handover log updated after each task is verified.

## Review Focus

- Reduced motion enabled or changed while a page is mounted: content remains visible and no decorative movement persists; test in Tasks 1 and 4.
- Dialog opened by keyboard: focus stays predictable and returns to its trigger after close; test in Task 3.
- Batch item changes rapidly between progress, retry, success, and error: latest status remains readable and actionable; test in Task 2.
- Studio drag sorting and text editing: Motion does not capture drag transforms, interrupt typing, or move focus; test in Task 3.
- Public React view versus offline ZIP: content, controls, and static-export motion fallback remain usable; test in Task 4.

---

### Task 1: Add Motion Foundation and Factory/Login Entry Feedback

**Files:**
- Create: `src/components/motion/MotionPreferenceProvider.tsx`
- Create: `src/components/motion/FactoryHomeMotion.tsx`
- Create: `src/components/motion/LoginMotion.tsx`
- Modify: `src/app/page.tsx`
- Modify: `src/app/login/page.tsx`
- Modify: `package.json`, `package-lock.json`
- Test: `tests/motion-experience.spec.ts`
- Update: `Rule/10_live_progress_upgrade.md`

**Interfaces:**
- Consumes: the existing Factory content, login form, and password auto-focus behavior.
- Produces: a local `MotionPreferenceProvider({ children })` client component using `LazyMotion`, async `domAnimation`, and `MotionConfig reducedMotion="user"`, plus focused Factory and login motion wrappers. Use `useReducedMotion` where opacity effects must also be disabled; Factory and login routes remain usable without Motion JavaScript.

- [x] **Step 1: Add `Factory and login surfaces respect reduced motion without delaying content`**
  - Assert the Factory heading and primary links remain visible and operable.
  - Assert the login card is visible and the password field retains focus.
  - Under `prefers-reduced-motion: reduce`, assert both screens expose their content in the final visible state.
- [x] **Step 2: Run the focused test and capture its pre-implementation failure**

Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/motion-experience.spec.ts --grep "Factory and login"`

Expected: FAIL on the new Motion-enhanced entry behavior before the provider and wrappers are implemented.

- [x] **Step 3: Verify the official Motion.dev React install/API documentation for React 18 and Next.js 14, then install `motion`**
  - Import `LazyMotion`, `MotionConfig`, and `domAnimation` from `motion/react`; import `m` elements from `motion/react-m`.
  - Load only `domAnimation` asynchronously; keep the home route a Server Component and isolate animation in client children.
  - Implement the provider with `MotionConfig reducedMotion="user"` and make reduced-motion opacity effects visible immediately.
- [x] **Step 4: Run the focused test**

Expected: PASS; content remains available, the password field keeps focus, and reduced motion avoids unnecessary movement.

- [x] **Step 5: Record verified Task 1 progress in `Rule/10_live_progress_upgrade.md`**

### Task 2: Add Batch Workflow Feedback

**Files:**
- Modify: `src/app/batch/page.tsx`
- Test: `tests/motion-experience.spec.ts`
- Update: `Rule/10_live_progress_upgrade.md`

**Interfaces:**
- Consumes: `MotionPreferenceProvider` from Task 1 and the existing Batch upload/progress/retry/result states.
- Produces: restrained transitions for existing Batch state changes without changing job behavior or status semantics.

- [x] **Step 1: Add `Batch status changes remain readable and actionable`**
  - Exercise an existing progress/result or retry flow and assert the current status and its available action remain accessible.
  - Under reduced motion, assert the status is visible without waiting for an animation.
- [x] **Step 2: Run the focused test and capture its pre-implementation failure**

Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/motion-experience.spec.ts --grep "Batch status"`

Expected: FAIL on the new Batch motion contract.

- [x] **Step 3: Add Motion only around existing Batch status/result transitions**
  - Keep upload controls, text entry, validation errors, and data-processing logic unchanged.
  - Use stable item keys so interrupted/retried states do not display stale content.
- [x] **Step 4: Run the focused test**

Expected: PASS with no stale status or lost action.

- [x] **Step 5: Record verified Task 2 progress in `Rule/10_live_progress_upgrade.md`**

### Task 3: Add Studio Dialog and Selection Feedback

**Files:**
- Modify: `src/app/studio/page.tsx`
- Modify only as needed: `src/components/studio/DraftLibraryDialog.tsx`, `src/components/studio/DocxImportWizard.tsx`, `src/components/studio/PortfolioArchiveImporter.tsx`
- Test: `tests/motion-experience.spec.ts`
- Update: `Rule/10_live_progress_upgrade.md`

**Interfaces:**
- Consumes: `MotionPreferenceProvider` and the existing Studio state, dialog triggers, focus behavior, and dnd-kit sorting.
- Produces: animated presence for existing Studio dialogs and small selection feedback without changing focus, editing, or drag contracts.

- [x] **Step 1: Add `Studio dialogs preserve keyboard focus through open and close`**
  - Open and close an existing dialog with the keyboard.
  - Assert the dialog is exposed while open and focus returns to its trigger after closing.
- [x] **Step 2: Run the focused test and capture its pre-implementation failure**

Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/motion-experience.spec.ts --grep "Studio dialogs"`

Expected: FAIL on the new motion/presence behavior.

- [x] **Step 3: Add Motion to the existing dialog presence boundary**
  - Do not animate the dnd-kit transform, editable text, or validation/error state.
- [x] **Step 4: Run the focused test and the existing Studio editability regression**

Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/motion-experience.spec.ts tests/v1-template-design.spec.ts`

Expected: both suites pass; keyboard focus and existing editing behavior are preserved.

- [x] **Step 5: Record verified Task 3 progress in `Rule/10_live_progress_upgrade.md`**

### Task 4: Add React Portfolio Interaction Motion and Preserve ZIP Parity

**Files:**
- Modify: `src/engine/PortfolioRenderer.tsx`
- Modify only as needed: `src/templates/archetypes/TemplateShell.tsx`, `src/templates/blocks/AssignmentDetailModal.tsx`, and existing dedicated project-detail components
- Test: `tests/motion-experience.spec.ts`, `tests/template-catalog.spec.ts`
- Update: `Rule/10_live_progress_upgrade.md`

**Interfaces:**
- Consumes: the existing React renderer, CSS/IntersectionObserver reveals, project-detail actions, and the static ZIP renderer.
- Produces: Motion feedback for React preview/public interactions while the exported HTML remains self-contained and continues using its CSS/vanilla behavior.

- [x] **Step 1: Add `Portfolio interaction motion respects reduced motion and keeps ZIP output independent`**
  - Assert a React project-detail dialog opens/closes accessibly.
  - Assert reduced motion does not hide portfolio content.
  - Retain the existing ZIP export exclusion/parity regression.
- [x] **Step 2: Run the focused test and capture its pre-implementation failure**

Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/motion-experience.spec.ts --grep "Portfolio interaction"`

Expected: FAIL on the new React interaction-motion behavior.

- [x] **Step 3: Add Motion to the shared React interaction boundary**
  - Avoid duplicating an existing CSS reveal on the same element.
  - Do not import Motion into or require it from the static ZIP runtime.
- [x] **Step 4: Run focused portfolio and export regressions**

Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/motion-experience.spec.ts tests/template-catalog.spec.ts`

Expected: PASS; all relevant templates remain visible and ZIP output does not depend on Motion.

- [x] **Step 5: Record verified Task 4 progress in `Rule/10_live_progress_upgrade.md`**

### Task 5: Final Verification and Handover

**Files:**
- Modify only if required: files from Tasks 1–4
- Test: `tests/motion-experience.spec.ts`, `tests/template-catalog.spec.ts`, `tests/v1-template-design.spec.ts`
- Update: `Rule/10_live_progress_upgrade.md`

**Interfaces:**
- Consumes: all completed motion slices and their incremental handover entries.
- Produces: a verified, concise handover with the actual implementation, test evidence, measured bundle effect, caveats, and the next step for another agent.

- [x] **Step 1: Run the focused motion, template, and Studio suites**

Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/motion-experience.spec.ts tests/template-catalog.spec.ts tests/v1-template-design.spec.ts`

Expected: all selected tests pass.

- [x] **Step 2: Run `npm.cmd run typecheck`**

Expected: exit code 0.

- [x] **Step 3: Run `git diff --check`**

Expected: no new whitespace errors; distinguish existing line-ending warnings.

- [x] **Step 4: Inspect the affected routes at 375/768/1024/1440px and with reduced motion**
  - Record only observed results; do not claim a production build, lint, or deployment unless run.

- [x] **Step 5: Finish `Rule/10_live_progress_upgrade.md` with verified results and explicit remaining caveats**
