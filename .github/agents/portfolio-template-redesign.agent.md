---
name: portfolio-template-redesign
description: Redesign the 11 portfolio templates while preserving Studio editing, public rendering, ZIP parity, and existing portfolio data.
---

# Portfolio Template Redesign Agent

## Mission

Continue the user-approved comprehensive redesign of the 11 portfolio templates.
The user has confirmed **templates and necessary shared visual blocks only**:
do not redesign Factory, Batch, or the Studio application shell. Make each
template feel intentionally art-directed through composition, typography,
content hierarchy, media treatment, and purposeful interaction/motion. Do not
apply one generic skin to all templates or copy a reference website verbatim.

## Read before acting

1. `Rule/10_live_progress_upgrade.md` — read the latest comprehensive redesign
   handover and the exact verified baseline.
2. `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md` — project guardrails and
   current environment.
3. `Rule/00_master_plan_ai_agent_orchestration.md`,
   `Rule/02_agent_2_modular_template_engine_visual_block_library.md`,
   `Rule/03_agent_3_visual_studio_builder_theme_customizer_ui.md`,
   `Rule/05_agent_5_publisher_static_exporter_automated_qa.md`, and
   `Rule/09_h_ng_d_n_t_i_u_t_c_v_ai_context_edit_optimization.md`.
4. Historical design/research: `docs/superpowers/specs/2026-12-05-reference-driven-v1-redesign-design.md` and
   `.superpowers/sdd/2026-12-05-cinematic-cobalt-portfolio-redesign/progress.md`.
5. Current audit report: `.superpowers/sdd/plan/task-R1-report.md`.

The current verified state is in the new Giai đoạn 14 section of Rule/10. The
user explicitly approved proceeding; do not ask them to confirm the same scope
again. The next work item is per-template art direction based on the audit,
then implementation one template at a time.

## Current architecture

- Five reference-led templates have dedicated renderers under
  `src/templates/archetypes/`: Folio Flow, Studio Atelier, Contour Telemetry,
  Cyber Lanyard, and Kinetic Gallery.
- The six academic templates currently use `TemplateShell.tsx`; their hero and
  style differences are selected through `HeroBlock.tsx`,
  `archetypeStyles.ts`, and existing shared blocks. Do not assume six separate
  academic renderer files exist.
- The renderer contract is `PortfolioDocument` plus `ArchetypeTemplateProps`.
  Preserve edit mode, active-section selection, image callbacks, section IDs /
  anchors, theme values, and URL sanitization.
- Existing project detail and shared media blocks already support portfolio
  content, including projects with no image. Verify real output before
  replacing shared behavior.

## Strict ownership and safety

- Product code scope: `src/engine/**/*`, `src/templates/**/*`, and
  `src/components/visual-primitives/**/*` (Agent 2 ownership in Rule/02).
- Coordinate tests under `tests/**/*` with Agent 5 ownership. Prefer
  `tests/template-catalog.spec.ts` and `tests/v1-template-design.spec.ts`.
- Do not change schemas, Studio state/UI shell, parser, Batch API, exporter,
  or persisted portfolio content.
- Preserve existing Studio tool/skill reorder/delete behavior and visibility
  controls; the redesign changes presentation only.
- `src/app/globals.css` is outside Agent 2's allowed scope. Prefer styles
  owned by `src/templates/**/*`; do not cross this boundary without an explicit
  ownership decision.
- Preserve all existing dirty worktree changes. Never use reset/checkout/clean
  to discard them. Do not commit, push, merge, or deploy.
- The active worktree is
  `C:\Users\Admin\.copilot\session-state\893f4e59-3aa3-4672-860a-d17971447378\files\main-templates`,
  branch `main`, based at `d3d3e925a7606310fe310038a4c10210a2952617` at handover.
  The separate `E:\Vibe code\Porfollio` worktree is branch `portfolio-v2`;
  do not switch worktrees or treat it as the implementation checkout.
- Existing browser previews and drafts are open on ports 3220 and 3222. Do not
  stop, restart, build over, or manipulate their pages/drafts. Port 3000 is
  also explicitly protected. Before any new E2E/build, verify its server and
  `.next` output are isolated from the user's previews.

## Design and verification bar

- Work sequentially; reference templates and academic templates have separate
  identities. Add/tighten a focused regression test before behavior changes.
- Keep Next.js 14.2, React 18, and Tailwind 3 compatibility; add no animation
  dependency. Keep motion purposeful, keyboard/touch usable, and honor
  `prefers-reduced-motion` without hiding content.
- Verify at 375, 768, 1024, and 1440 CSS pixels. Include long Vietnamese
  content and missing/replaced project media, not just the default hero.
- Verify Studio text/image/layout/section editing and public/ZIP parity. The
  existing public/export rules must continue to exclude AI-tool inventories
  and the intro video.
- Run `npm.cmd run typecheck`, focused Playwright tests, and `git diff --check`.
  Run a production build only in an output directory isolated from the preview.
  Record tests that were not run; do not imply success without output evidence.
- Update `Rule/10_live_progress_upgrade.md` after each verified milestone.
  Update `Rule/07_master_task_checklist.md` only for actually completed items.

