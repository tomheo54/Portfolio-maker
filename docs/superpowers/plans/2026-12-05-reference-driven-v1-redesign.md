# Reference-Driven V1 Template Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the generic appearance of the 11 V1 templates with distinctive, motion-rich, responsive compositions that remain editable in Studio.

**Architecture:** Keep `PortfolioDocument` and `ArchetypeTemplateProps` as the rendering boundary. Rework the five reference-linked renderers individually and route the six academic IDs to distinct main-branch renderers built on existing section blocks. Reuse Studio’s current image and layout fields; keep public/ZIP output consistent.

**Tech Stack:** Next.js 14.2, React 18, Tailwind CSS 3, existing CSS/IntersectionObserver, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-reference-driven-v1-redesign-design.md`

## Global Constraints

- Work only in the isolated `main-templates` worktree; preserve the dirty `portfolio-v2` checkout and its port 3000 server.
- Do not reproduce reference sites pixel-for-pixel or reuse their assets, code, or text.
- Target visual quality comparable to or better than the references: inspect real screenshots and refine any template that still reads as generic; keep its layout directly editable in Studio.
- Preserve `PortfolioDocument`, `ArchetypeTemplateProps`, section IDs, edit callbacks, URL sanitization, and existing portfolio data.
- Reuse existing Studio controls for `variant`, `mediaPosition`, avatar visibility, and image replacement; extend schema only if the current contract cannot represent a required layout.
- Do not add GSAP or another animation dependency; stack-specific UI/UX Pro Max recommendations target Next.js 16.2, not this Next.js 14.2 project.
- Keep keyboard/touch controls operable and honor `prefers-reduced-motion`.
- At 375, 768, 1024, and 1440 CSS pixels, prevent horizontal overflow and clipped headings/media.
- Preserve public and ZIP exclusion of AI-tool inventories and intro videos.
- Do not commit, push, merge, or deploy.

## File Map

- `tests/v1-template-design.spec.ts` — new focused Studio, interaction, and signature-layout regression tests.
- `src/templates/archetypes/{FolioFlowTemplate,StudioAtelierTemplate,ContourTelemetryTemplate,CyberLanyardTemplate,KineticGalleryTemplate}.tsx` — five reference-linked compositions and their interactions.
- `src/templates/archetypes/{AssignmentDossierTemplate,StudyScrapbookTemplate,SwissCaseStudyTemplate,AcademicBentoTemplate,EditorialMagazineTemplate,AcademicPrintCvTemplate}.tsx` — six distinct academic compositions using main-branch schema and blocks.
- `src/templates/archetypes/index.ts`, `src/engine/PortfolioRenderer.tsx` — academic renderer exports and routing.
- `src/templates/archetypes/TemplateShell.tsx`, `src/app/globals.css` — shared motion behavior only where a common fix is justified.
- `src/components/studio/SectionInspector.tsx` — touch only if a required existing image/layout control is not available for a redesigned template.
- `Rule/10_live_progress_upgrade.md` — update after all verification succeeds.

## Review Focus

- Long Vietnamese names/headlines: keep text readable and uncut at 375px; test a long-copy fixture in the task owning each hero.
- Missing/replaced avatar or project media: collapse media space correctly and render user-selected images; test image and no-image paths in the Studio compatibility task.
- User-selected layout variants and media positions: update the preview without losing text or selection; test through the existing Inspector controls.
- Reduced motion and touch/keyboard input: expose final content immediately and keep controls operable; test in shared motion and per-template interaction tasks.
- Public/ZIP output: preserve edited content and keep AI inventory/intro-video exclusions; rerun the existing export regression in final integration.

---

### Task 1: Lock Studio Editing Compatibility

**Files:**
- Create: `tests/v1-template-design.spec.ts`
- Modify: `src/components/studio/SectionInspector.tsx` only for missing accessible names on existing hero text controls

**Interfaces:**
- Consumes: Studio template combobox, image upload controls, existing section `variant` and `mediaPosition` controls.
- Produces: E2E coverage proving all 11 templates retain editable hero text, image replacement, and layout selection; renderer-specific tasks prove selected layouts change the rendered composition.

- [ ] **Step 1: Write `V1 templates retain Studio image and layout editing`**
  - Open `/studio?new=1`; select each of the 11 template IDs.
  - Edit the hero role text through its labeled Inspector control; replace the hero image with an inline SVG Playwright file buffer; verify the preview updates.
  - Select both split-layout options and verify the Inspector exposes the selected value accessibly.
  - In one shared-block academic template, hide the avatar and verify the uploaded image/frame is removed.
- [ ] **Step 2: Run the test and record baseline failures**

Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/v1-template-design.spec.ts --grep "Studio image and layout"`

Expected: current generic/dedicated routes reveal any template that ignores an existing edit field.

- [ ] **Step 3: Keep the regression test scoped to public Studio behavior**
  - Use accessible names and observable preview content; do not assert private component implementation details.
- [ ] **Step 4: Re-run the focused test**

Expected: all 11 templates retain Studio text/image/layout-selection behavior; Tasks 3–7 additionally assert that each dedicated renderer applies the selected composition.

### Task 2: Add a Distinct, Accessible Motion Foundation

**Files:**
- Modify: `src/templates/archetypes/TemplateShell.tsx`
- Modify: `src/app/globals.css`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: current `theme.effects`, reveal classes, `IntersectionObserver`, and `prefers-reduced-motion`.
- Produces: finite hero entrance and section/card choreography that dedicated renderers can use without new dependencies.

- [x] **Step 1: Add `V1 motion reveals content and honors reduced motion without moving focus`**
  - Assert a visible normal-motion entrance/reveal state.
  - Emulate reduced motion; assert all content is immediately visible, decorative loops/parallax stop, and keyboard focus is not moved.
- [x] **Step 2: Run the focused motion test and capture the current behavior**
- [x] **Step 3: Reuse the existing shared motion foundation**
  - Existing reveal variants, reduced-motion CSS, and parallax preference handling already satisfy the shared contract; no duplicate animation code was added.
- [x] **Step 4: Re-run normal and reduced-motion checks**

Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/v1-template-design.spec.ts --grep "motion"`

Expected: pass in normal and reduced-motion modes without changing document reading order.

### Task 3: Redesign Folio Flow

**Files:**
- Modify: `src/templates/archetypes/FolioFlowTemplate.tsx`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: `ArchetypeTemplateProps`, current project data and shared motion foundation.
- Produces: original editorial chapter composition, progress/navigation feedback, and accessible project detail interaction.

- [ ] **Step 1: Add `Folio Flow presents chapters, applies Studio hero layouts, and keeps project details keyboard-operable`**
- [ ] **Step 2: Run the focused test and capture the current failure**
- [ ] **Step 3: Rework hero, chapter navigation, and project presentation to match the reference’s high-level rhythm without copying its exact design**
- [ ] **Step 4: Verify Studio split-left/split-right changes hero media placement; also verify keyboard, touch, long Vietnamese copy, missing/replaced media, 375/768/1024/1440 widths, and reduced motion**

### Task 4: Redesign Studio Atelier

**Files:**
- Modify: `src/templates/archetypes/StudioAtelierTemplate.tsx`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: `ArchetypeTemplateProps`, editable section content, and current media fields.
- Produces: a distinct studio/gallery composition and its documented reference interactions.

- [ ] **Step 1: Add `Studio Atelier keeps its gallery composition editable, layout-responsive, and touch-accessible`**
- [ ] **Step 2: Run the focused test and capture the current failure**
- [ ] **Step 3: Rebuild the composition with original styling and motion; retain project and contact actions**
- [ ] **Step 4: Verify Studio split-left/split-right changes hero media placement; also verify keyboard/touch controls, long Vietnamese copy, missing/replaced media, reduced motion, and the four viewport widths**

### Task 5: Redesign Contour Telemetry

**Files:**
- Modify: `src/templates/archetypes/ContourTelemetryTemplate.tsx`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: existing color/theme values, profile image, project data, and aura control.
- Produces: a more expressive telemetry composition while preserving the explicit SHOW/HIDE AURA interaction.

- [ ] **Step 1: Add `Contour Telemetry applies Studio hero layouts, animates telemetry, and toggles aura accessibly`**
- [ ] **Step 2: Run the focused test and capture the current failure**
- [ ] **Step 3: Redesign the hero and telemetry modules; resolve the known 18px heading overflow**
- [ ] **Step 4: Verify Studio split-left/split-right changes hero media placement; also verify the aura toggle by keyboard and touch, long Vietnamese headings, missing/replaced media, reduced motion, and all four widths**

### Task 6: Redesign Cyber Lanyard

**Files:**
- Modify: `src/templates/archetypes/CyberLanyardTemplate.tsx`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: existing profile/project content and accessible section navigation.
- Produces: a distinctive ID-pass composition with pointer-gated depth and touch-friendly navigation.

- [ ] **Step 1: Add `Cyber Lanyard applies Studio hero layouts and keeps its ID pass and navigation operable`**
- [ ] **Step 2: Run the focused test and capture the current failure**
- [ ] **Step 3: Rebuild the composition and motion without copying source assets or requiring pointer input**
- [ ] **Step 4: Verify Studio split-left/split-right changes hero media placement; also verify touch menu, keyboard navigation, project actions, long Vietnamese copy, missing/replaced media, reduced motion, and all four widths**

### Task 7: Redesign Kinetic Gallery

**Files:**
- Modify: `src/templates/archetypes/KineticGalleryTemplate.tsx`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: existing project media, category labels, and section navigation.
- Produces: an exhibition/catalog composition with clear progress and keyboard/touch-operable project navigation.

- [ ] **Step 1: Add `Kinetic Gallery applies Studio hero layouts and exposes catalog interaction without motion dependence`**
- [ ] **Step 2: Run the focused test and capture the current failure**
- [ ] **Step 3: Redesign the gallery/index and motion as an original interpretation of its reference**
- [ ] **Step 4: Verify Studio split-left/split-right changes hero media placement; also verify project controls, long Vietnamese copy, missing/replaced media, reduced motion, and all four widths**

### Task 8: Create Assignment Dossier

**Files:**
- Create: `src/templates/archetypes/AssignmentDossierTemplate.tsx`
- Modify: `src/templates/archetypes/index.ts`
- Modify: `src/engine/PortfolioRenderer.tsx`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: `ArchetypeTemplateProps` and the existing hero/about/project/education blocks.
- Produces: a distinct document-led dossier composition with existing inline editing and section selection.

- [ ] **Step 1: Add `Assignment Dossier presents an editable document hierarchy`**
- [ ] **Step 2: Verify it fails while the template still resolves to generic `TemplateShell`**
- [ ] **Step 3: Implement and route the dedicated renderer without importing Beta-only code**
- [ ] **Step 4: Verify editing, long Vietnamese copy, missing/replaced media, keyboard selection, reduced motion, and all four widths**

### Task 9: Create Study Scrapbook

**Files:**
- Create: `src/templates/archetypes/StudyScrapbookTemplate.tsx`
- Modify: `src/templates/archetypes/index.ts`
- Modify: `src/engine/PortfolioRenderer.tsx`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: `ArchetypeTemplateProps`, editable sections, and project media.
- Produces: an original scrapbook/archive composition with accessible project browsing.

- [ ] **Step 1: Add `Study Scrapbook presents an editable visual archive`**
- [ ] **Step 2: Verify it fails while routed through `TemplateShell`**
- [ ] **Step 3: Implement and route the dedicated renderer**
- [ ] **Step 4: Verify text/image/layout editing, long Vietnamese copy, missing/replaced media, keyboard/touch navigation, reduced motion, and all four widths**

### Task 10: Create Swiss Case Study

**Files:**
- Create: `src/templates/archetypes/SwissCaseStudyTemplate.tsx`
- Modify: `src/templates/archetypes/index.ts`
- Modify: `src/engine/PortfolioRenderer.tsx`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: `ArchetypeTemplateProps` and existing project/media data.
- Produces: a grid-led, typographic case-study composition with a usable project hierarchy.

- [ ] **Step 1: Add `Swiss Case Study preserves case hierarchy and responsive grid`**
- [ ] **Step 2: Verify it fails while routed through `TemplateShell`**
- [ ] **Step 3: Implement and route the dedicated renderer**
- [ ] **Step 4: Verify editability, long Vietnamese content, missing/replaced media, keyboard navigation, reduced motion, and all four widths**

### Task 11: Create Academic Bento

**Files:**
- Create: `src/templates/archetypes/AcademicBentoTemplate.tsx`
- Modify: `src/templates/archetypes/index.ts`
- Modify: `src/engine/PortfolioRenderer.tsx`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: `ArchetypeTemplateProps`, current section content, and theme tokens.
- Produces: a varied editorial tile composition that remains readable with sparse or long content.

- [ ] **Step 1: Add `Academic Bento keeps varied tiles readable with sparse content`**
- [ ] **Step 2: Verify it fails while routed through `TemplateShell`**
- [ ] **Step 3: Implement and route the dedicated renderer**
- [ ] **Step 4: Verify tile hierarchy, text/image/layout editing, long Vietnamese copy, missing/replaced media, reduced motion, and all four widths**

### Task 12: Create Editorial Magazine

**Files:**
- Create: `src/templates/archetypes/EditorialMagazineTemplate.tsx`
- Modify: `src/templates/archetypes/index.ts`
- Modify: `src/engine/PortfolioRenderer.tsx`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: `ArchetypeTemplateProps`, existing content, and selected fonts/colors.
- Produces: a magazine masthead, editorial hierarchy, and an image-led project presentation.

- [ ] **Step 1: Add `Editorial Magazine preserves its masthead and long-form hierarchy`**
- [ ] **Step 2: Verify it fails while routed through `TemplateShell`**
- [ ] **Step 3: Implement and route the dedicated renderer**
- [ ] **Step 4: Verify heading wrapping, editability, long Vietnamese copy, missing/replaced media, keyboard use, reduced motion, and all four widths**

### Task 13: Create Academic Print CV

**Files:**
- Create: `src/templates/archetypes/AcademicPrintCvTemplate.tsx`
- Modify: `src/templates/archetypes/index.ts`
- Modify: `src/engine/PortfolioRenderer.tsx`
- Test: `tests/v1-template-design.spec.ts`

**Interfaces:**
- Consumes: `ArchetypeTemplateProps`, academic profile and education data, and current theme tokens.
- Produces: a clean academic CV composition with readable print and screen behavior.

- [ ] **Step 1: Add `Academic Print CV keeps screen and print layouts readable`**
- [ ] **Step 2: Verify it fails while routed through `TemplateShell`**
- [ ] **Step 3: Implement and route the dedicated renderer**
- [ ] **Step 4: Verify image/layout editing, long Vietnamese copy, missing/replaced media, print output, keyboard use, reduced motion, and all four widths**

### Task 14: Final Integration and Handover

**Files:**
- Modify only if required: `src/templates/archetypes/TemplateShell.tsx`, `src/app/globals.css`, `src/components/studio/SectionInspector.tsx`
- Test: `tests/template-catalog.spec.ts`, `tests/v1-template-design.spec.ts`
- Modify: `Rule/10_live_progress_upgrade.md`

**Interfaces:**
- Consumes: all 11 completed renderers and Studio compatibility tests.
- Produces: verified Studio/public/ZIP parity and accurate handover notes.

- [ ] **Step 1: Run the focused V1 catalog and design suites**

Run: `$env:PORT='3220'; npm.cmd run test:e2e -- tests/template-catalog.spec.ts tests/v1-template-design.spec.ts`

Expected: both suites pass; all 11 templates fit the four viewport widths and retain existing edit/export behavior.

- [ ] **Step 2: Run `npm.cmd run typecheck`**

Expected: exit code 0.

- [ ] **Step 3: Run `npm.cmd run build` with the 3220 preview server stopped**

Expected: production build exits 0 without touching the separate `portfolio-v2` checkout or its server.

- [ ] **Step 4: Run `git diff --check`**

Expected: no whitespace errors; report any existing line-ending warnings separately.

- [ ] **Step 5: Inspect final Studio and public screenshots at 375/768/1024/1440px**
  - Include long Vietnamese text, changed images, and a missing-media case.
- [ ] **Step 6: Update `Rule/10_live_progress_upgrade.md` with only verified work**
  - Record exact tests, viewport sizes, screenshots, build, and any remaining caveats.
- [ ] **Step 7: Restart the local preview on port 3220 for the user**
  - Do not stop or change the user's port 3000 server.

