# Reference-Driven V1 Template Redesign

## Intent

Redesign the 11 V1 portfolio templates so their compositions and interactions
are visibly stronger than the current result. The five reference-linked
templates should follow the recognizable layout and motion principles in their
references; the six older academic templates should receive their own
research-informed art direction.

The redesign must remain editable in Studio: owners can change portfolio text,
portrait/project images, and supported layout variants without losing their
content or breaking public rendering and export.

## Approaches

1. **Template-by-template original redesign — proposed.** Rebuild the five
   reference-linked templates around each reference's high-level composition
   and interaction language, then research and art-direct the six academic
   templates independently. Reuse the main branch's data and Studio contracts.
   This gives the strongest visual result while keeping templates distinct and
   editable.
2. **Apply one shared visual skin to all 11.** Faster and consistent, but likely
   repeats the generic sameness the user rejected.
3. **Copy reference sites exactly.** Not allowed: the implementation must not
   reproduce another site's complete distinctive design, assets, or motion
   sequence one-for-one. The work will instead use original code and assets
   while drawing on general layout and interaction ideas.

## Goals

- Make each of the five reference-linked templates recognizable by its own
  macro-layout, typography, image treatment, navigation, and motion.
- Give each of the six academic templates a distinct composition; color,
  border, or shadow changes alone do not count.
- Add purposeful motion beyond the current generic reveal/hover layer, while
  preserving reading order, performance, keyboard access, and reduced-motion
  behavior.
- Keep Studio editing functional for text, portrait/project images, and layout
  choices; keep public and ZIP output consistent with the preview.
- Work at 375, 768, 1024, and 1440 CSS pixels without clipped headings/media or
  horizontal overflow.

## Non-goals

- Do not alter unrelated legacy templates, Beta, portfolio content, or export
  behavior.
- Do not copy reference-site source, images, text, or complete page designs.
- Do not add GSAP or another animation dependency. UI/UX Pro Max search results
  for Next.js specifically target 16.2, while this project uses Next.js 14.2,
  React 18, and Tailwind 3; those stack-specific recommendations will not be
  applied.
- Do not make information inaccessible when motion is disabled or require
  mouse-only controls.

## Studio and data compatibility

- Keep `PortfolioDocument` and `ArchetypeTemplateProps` as the rendering
  contract, including edit mode, active-section selection, image callbacks,
  section IDs, and URL sanitization.
- Reuse existing section text, avatar/project media, `variant`,
  `mediaPosition`, and `showAvatar` data and their current Inspector controls.
- Prefer existing `theme.effects` switches and reduced-motion support. Add a
  persisted field or Inspector control only if a required layout/effect cannot
  be expressed by the current contract; preserve old documents with defaults.
- Preserve the existing exclusion of AI-tool inventories and intro videos from
  public and ZIP output.

## Visual and motion direction

- Reference-linked templates: use their documented visual cues as a guide for
  original compositions, not as pixel-perfect copies. Keep each template's own
  identity instead of forcing a single palette or card system.
- Aim for visual quality comparable to or stronger than the supplied references:
  make hierarchy, composition, typography, media treatment, and motion feel
  deliberate rather than relying on color changes or generic cards. Review
  actual browser screenshots and refine weak results before handoff.
- Keep each template's layout choices editable directly in Studio through the
  existing controls, and verify those edits in the preview without losing text,
  images, or section selection.
- Academic templates: research each role separately (dossier, scrapbook,
  Swiss case study, academic bento, editorial magazine, print CV), then build
  layouts with the main branch's editable blocks and fields. Beta code may be
  consulted as prior art but its runtime/types must not be imported.
- Motion: use a short hero entrance, section reveals/staggers, restrained
  image/decorative depth, and interaction-specific feedback where it supports
  the design. Keep parallax on decorative layers, not text or controls; simplify
  on touch; reveal content immediately under `prefers-reduced-motion`.
- UI/UX Pro Max's editorial-grid and motion-driven guidance is relevant at a
  high level. Its generated Brutalism system conflicted with the desired
  references, so it is not selected. Its GSAP examples are inspiration only;
  implementation stays with the existing CSS and IntersectionObserver setup.

## Verification

- Add focused Playwright assertions for visual identity, Studio text/image/layout
  edits, keyboard interactions, reduced motion, public rendering, and export.
- Review browser output at 375/768/1024/1440 CSS pixels, with long text and
  missing-media cases.
- Run the focused template E2E suite, typecheck, production build, and
  `git diff --check`.
- Update `Rule/10_live_progress_upgrade.md` only after results are verified.

