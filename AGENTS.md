# Portfolio Factory — Agent Rules

## 0. Required startup rule
- At the start of every new prompt/task in this project, read `AGENTS.md` first, then `Rule/07_master_task_checklist.md` and `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md` to establish current state. Read `Rule/10_live_progress_upgrade.md` only when the task touches template redesign. Apply this startup rule before inspecting or editing other project files; a new user prompt during an active task also requires pausing and reading these rules before acting on that prompt.
- Work only on the exact files and scope requested. If the requested scope is unclear, ask before exploring or changing files.
- Ask before installing npm packages or checking the environment. Do not run `npm run lint`, Prettier, or Playwright tests unless explicitly requested. Run `npm run typecheck` only when explicitly requested.
- Preserve existing user changes; never reset, clean, revert, commit, push, merge, or deploy unless explicitly requested.
- Do not stop or restart ports `3000`, `3220`, or `3222`, and do not run a build that writes into the active `.next` directory.
- Keep `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md` under 40 lines as a concise status table; overwrite obsolete logs instead of appending.

## 1. Next.js, TypeScript & Styling
- Framework: Next.js 14 App Router, React 18, Tailwind CSS 3.4, `motion/react` (`motion ^15.0.1`), Zustand, and Zod.
- Server Components by default; add `use client` only at interactive leaves and template components using hooks or `motion/react`.
- Import animation primitives strictly from `motion/react`, never `framer-motion`, and connect them to `MotionPreferenceProvider`.
- Load Google Fonts in `src/app/layout.tsx` with subsets `latin` and `vietnamese`, except script-specific glyphs such as Kanji.
- Strict TypeScript: use `import type`, guard potentially undefined indexed access, ban `any`, non-null assertions (`!`), and `console.log`; prefer `const` and template literals.
- New or modified TS, TSX, JS, CSS, and JSON files must contain no code comments (`//`, `/* */`, JSX comments, or TODO markers).

## 2. Architecture & Template Boundaries
- Layers: `src/schema/` -> `src/services/` -> `src/engine/PortfolioRenderer.tsx` -> `src/templates/{archetypes,blocks}/` -> `src/app/`.
- Use `src/templates/archetypes/FolioFlowTemplate.tsx` as the integration reference for props, schemas, and primitives instead of re-reading core engine/schema files, unless the requested task requires otherwise.
- Templates must preserve integration with portfolio/theme schemas, visual primitives (`AvatarFrame`, `MediaFrame`, `BackgroundIllustrationLayer`, `DecorationLayer`, `VisualEffectsLayer`), `AssignmentDetailModal`, and `beta/templates/TempArchetypeBridge.tsx`.
- Reference-led templates (`FolioFlowTemplate`, `StudioAtelierTemplate`, `ContourTelemetryTemplate`, `CyberLanyardTemplate`, `KineticGalleryTemplate`) follow `refs/ref-XX/spec.md` for palette, typography, layout, and motion; do not copy external designs verbatim. Bypass legacy `TemplateShell` navigation/progress where it conflicts with the spec.
- Keep distinct structural geometry for each template in `src/templates/archetypes/`; reuse shared motion primitives from `src/components/motion/`.
- Scope edits to the exact paths requested. For Giai đoạn 14 template redesign, product-code boundary is `src/engine/**/*`, `src/templates/**/*`, `src/components/visual-primitives/**/*`, and coordinated tests under `tests/**/*`.

## 3. Domain & Data Rules
- Target domain is Student Assignment Portfolios; default UI copy is Vietnamese. Remove commercial reference sections such as Brand Kit/Design System showcases, Book a Call, Wireframe sliders, “Open for freelance,” and “Under NDA”.
- Validate and test rendering against `src/data/portfolio-mau-hoan-chinh.json`; mobile at 390x844 must have no horizontal overflow.
- Never use fake random generators (`Math.random()`) in render paths or hardcoded commercial placeholder copy. Hide optional `education`, `experience`, and `skills` sections when their arrays are empty.
- Never modify or delete files inside `data/portfolios/` or `data/docx-files/`.
- Read environment variables through server configs; never expose server secrets to client components or commit `.env*`.
- Preserve `#hero`, `#about`, `#projects`, `#contact`, existing `data-testid` selectors, reduced-motion behavior, and public/ZIP exclusions for AI-tool inventory and intro video.

## 4. UI/UX & Surface Craft
- No generic AI look: avoid flat solid boxes (`bg-zinc-900 border-zinc-800`), cliché purple-blue gradients, and raw emojis as UI icons.
- Layered depth: use `bg-neutral-950` base, translucent glass cards (`bg-white/[0.03] backdrop-blur-md`), hairline borders (`border border-white/[0.08]`), top inner light edges (`shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]`), and subtle ambient radial glows behind hero sections where compatible with the template reference.
- Typography: large headings use `tracking-tighter leading-[1.05]` with subtle vertical text gradients; tags, indexes, and metadata use `font-mono text-xs uppercase tracking-widest`, except where a reference-led spec defines a different design.
- Icons: use lucide-react with `strokeWidth={1.5}`; controls need accessible labels, keyboard support, and touch-usable targets.

## 5. Motion & Micro-interactions
- Never use linear transitions. Use smooth deceleration `[0.22, 1, 0.36, 1]` or spring `{ type: 'spring', stiffness: 260, damping: 24 }` when compatible with the reference.
- Use `whileInView` with `viewport={{ once: true, amount: 0.2 }}`; wrap grids/lists in a parent with `staggerChildren: 0.08`; use masked line reveals for hero text when compatible with the template reference.
- Interactive polish: use `layoutId` shared-element pills for active tabs/nav, subtle hover lifts (`whileHover={{ y: -4 }}`), and GPU-friendly properties (transform, opacity, clip-path, filter).
- Scroll-linked motion (`useScroll`, `IntersectionObserver`, anchor navigation) must detect the nearest scrollable ancestor (`overflow-y-auto` in `/studio/preview`) or use `window` on public routes. Respect reduced motion.

## 6. Reference Extraction & Execution
- Never dump raw HTML/DOM or take `fullPage: true` screenshots.
- For reference extraction, set viewport to 1440x900, scroll in 800px increments with 600ms pauses, capture individual viewport screenshots, and inspect computed styles on headings, cards, and buttons before implementation.
- Do not capture multiple Playwright MCP screenshots into chat context; inspect `refs/ref-XX/spec.md` and at most 4–5 representative images.
- Do not run `npm run lint`, Prettier, or `npx playwright test` unless explicitly asked. Run `npm run typecheck` only when explicitly asked.
- Wrap Windows shell commands cleanly (`cmd /c "<cmd> > cmd-output.txt 2>&1"`) when verbose output is expected, then read `cmd-output.txt`.
- Execute tools directly without verbose meta-commentary. Preserve user work and do not stop/restart ports `3000`, `3220`, or `3222`, or write builds into the active `.next` directory.

## 7. Repository Map
- `src/app/`: Next.js App Router routes and APIs; `src/engine/`: portfolio renderer; `src/templates/archetypes/`: template-specific layouts; `src/templates/blocks/`: shared sections.
- `src/components/motion/`: shared motion primitives; `src/components/visual-primitives/`: avatar/media frames and visual effects; `src/components/studio/`: Studio UI.
- `src/schema/`: Zod schemas; `src/services/`: DOCX, export, AI, browser storage, deployment and cloud storage; `src/store/`: Zustand portfolio store.
- `src/data/`: app presets and fixture data. `data/portfolios/` and `data/docx-files/` contain user data and must not be changed.
- `beta/`: Portfolio v2 core, effects, routes, studio, templates, and tests. `Rule/`: checklists, handover, live progress, agent specifications. `refs/`: reference specs and extracted material. `tests/`: Playwright tests.

## 8. Project Handover
- Read `Rule/07_master_task_checklist.md` and `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md` at task start; read `Rule/10_live_progress_upgrade.md` for template redesign.
- Before finishing a project task, update `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md` to remain under 40 lines and include completed changes, modified paths, verification, and the exact next step.
- Claude Code entry: `CLAUDE.md` defers shared rules to this file. Local skills are under `.claude/skills/`; their authoritative sources remain in `.agent/skills/` and `.github/skills/`. Apply only relevant skills and do not overwrite vendored sources.
- Do not commit, push, merge, or deploy unless explicitly asked.
