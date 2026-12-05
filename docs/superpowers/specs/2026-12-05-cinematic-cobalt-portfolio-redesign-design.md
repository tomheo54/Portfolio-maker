# Cinematic Cobalt Portfolio Redesign

## Intent

Redesign the 11 recently added v1 portfolio templates on `main` so they feel
art-directed and polished like contemporary international personal portfolios,
with responsive layouts and purposeful motion. The direction is cinematic
editorial: confident display typography, cobalt/navy depth, warm readable
surfaces, portrait-led composition, and restrained orbital/light details. The
user chose this direction after reviewing the FolioFlow, Phong Ha, and ChienDZ
references.

The previous pass did not meet the visual goal: the six academic templates
still share `TemplateShell` and common section blocks, while most differences
are surface-level CSS. More animation on the same composition would not fix the
weak hierarchy.

## Goals

- Give the six academic templates visibly distinct hero and project
  compositions instead of relying on palette, border, and radius changes.
- Preserve the five dedicated reference renderers while checking their visual
  consistency and responsive behavior.
- Establish a coherent cinematic motion language: staged hero entrance,
  scroll-triggered section reveals/stagger, and subtle depth on suitable
  desktop interactions.
- Make the design intentional at phone, tablet, and desktop widths.
- Keep all portfolio text readable and useful when motion is disabled.

## Non-goals

- Do not redesign the 19 existing legacy templates, change the selected default
  template, or change the beta experience.
- Do not change portfolio schema, Studio state/storage, export behavior, or
  user portfolio data.
- Do not reproduce reference sites pixel-for-pixel or add a new animation
  dependency / heavyweight 3D renderer.
- Do not add persistent motion that cannot be paused or disabled accessibly.

## Approaches

1. **Add more CSS effects to the current layouts.** Lowest effort, but repeats
   the previous mistake: the shared compositions remain generic. Rejected.
2. **Replace all 11 renderers with fully separate implementations.** Offers
   maximum control but duplicates shared block behavior and increases risk to
   editing, accessibility, and export parity. Rejected.
3. **Redesign the six shared academic compositions and strengthen a shared,
   accessible motion system; visually QA the five dedicated renderers.**
   Reuses existing blocks and data contracts while addressing the actual
   layout problem. Chosen.

## Design and interaction

- Use the supplied references for quality cues, not as assets: oversized
  editorial type, a strong portrait focal point, deliberate asymmetry, dark
  cobalt/navy depth, warm text/surface contrast, and a small set of orbital or
  glow details.
- Preserve user-controlled theme colors and existing content. Use theme
  variables for accents and effects rather than forcing a palette over
  customized portfolios.
- Make each academic composition express its own concept through layout,
  spacing, image framing, and project presentation. Do not make every section a
  rounded card.
- Motion should support reading order: hero elements enter in a short sequence,
  sections reveal once as they enter view, and project cards use small
  stagger/hover depth. Avoid scroll-jacking, layout-shifting transforms, and
  mouse-only interactions.
- On touch breakpoints, remove cursor-follow/tilt behavior and simplify ambient
  motion; keep tap targets and the same content hierarchy.
- Respect `prefers-reduced-motion`: show content immediately, disable parallax
  and decorative loops, and keep every control usable without animation.
- Prefer existing CSS, `IntersectionObserver`, and project primitives. Keep the
  implementation compatible with Next.js 14.2, React 18, and Tailwind 3.

## Scope and constraints

- Work only in the isolated `main` worktree. The active checkout is
  `portfolio-v2`, where `src/` is protected by the project R3 rules.
- Primary template scope: `assignment-dossier`, `study-scrapbook`,
  `swiss-casestudy`, `academic-bento`, `editorial-magazine`,
  `academic-print-cv`, `folio-flow`, `studio-atelier`, `contour-telemetry`,
  `cyber-lanyard`, and `kinetic-gallery`.
- Preserve existing section IDs, editability, reduced-motion support, URL
  sanitization, and the behavior that excludes public AI-tool inventories and
  intro videos.

## Acceptance

- The six academic templates have distinct, recognizable first-screen
  compositions; changing only text or colors is not sufficient.
- Review actual browser screenshots at 375, 768, 1024, and 1440 CSS pixels for
  representative and edge-case content; no horizontal overflow or clipped
  headings/media.
- Verify the five dedicated renderers still render and their key effects work
  with touch input; test reduced-motion mode and keyboard access.
- Focused Playwright tests cover template switching, responsive overflow,
  reduced-motion final states, and existing edit/export compatibility.
- Typecheck and `git diff --check` pass. No changes are made to the active
  `portfolio-v2` checkout or its server.
