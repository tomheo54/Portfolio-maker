# Motion UX Upgrade

## Intent

Improve the perceived quality and feedback of the existing portfolio-making
experience by adding purposeful motion across the Factory, Batch, Studio,
portfolio preview/public pages, and project detail views. The user chose a
hybrid integration: use Motion selectively in React UI while preserving
lightweight CSS behavior where required, especially in exported ZIP sites.

## Current state

- The project already uses React 18, Next.js 14 App Router, and Tailwind CSS 3.
- Motion is not a dependency yet.
- Template reveals and ambient effects currently use CSS and
  `IntersectionObserver`; some UI interactions already use Tailwind transitions.
- Factory/public pages include server-rendered content, while Studio and Batch
  are client components.
- ZIP exports render offline and cannot rely on the application's React runtime.

## Goals

- Use the Motion.dev React package `motion`, importing the official APIs from
  their documented React entry points. The project uses React 18.3.1, above
  Motion's documented React 18.2 minimum.
- Add consistent, restrained feedback for useful UI state changes: entrance
  sequencing, modal/menu presence, action feedback, and Batch progress/results.
- Apply motion to all requested user-facing areas without converting the whole
  application to client rendering.
- Respect `prefers-reduced-motion`, keep all content available without animation,
  preserve focus and keyboard/touch behavior, and avoid layout shifts.
- Keep public React rendering and Studio preview consistent; keep ZIP output
  self-contained and functional offline.
- Record each verified implementation slice, its tests, caveats, and next step
  in `Rule/10_live_progress_upgrade.md` so another agent can continue safely.

## Non-goals

- Rebuild the product's visual identity or rewrite all layouts as part of the
  animation integration.
- Add GSAP, a second animation package, or heavyweight 3D effects.
- Animate every element, animate typing/content itself, or use motion that
  impedes reading, editing, drag-and-drop, or data entry.
- Replace static export animation behavior with a dependency on client-side
  React or Motion.
- Change portfolio schema, storage, AI/DOCX processing, or export data rules.

## Approaches

1. **Hybrid, selective Motion integration — selected by the user.** Add Motion
   only to client-side UI boundaries where stateful animation improves feedback.
   Keep server-rendered routes and content server-rendered, and retain CSS/vanilla
   behavior for the offline ZIP renderer. This limits hydration and preserves
   export compatibility while giving the app a coherent motion language.
2. **Full React animation migration — not selected.** Replace existing CSS and
   observer-based motion throughout React templates and Studio. This yields one
   animation API but increases client-side work and creates more parity risk for
   exports.
3. **Install the package without changing user flows — rejected.** It would add
   bundle/dependency cost without improving the experience.

## Design and implementation constraints

- Confirm the current official Motion.dev React API and support for React 18 /
  Next.js 14 before adding the dependency.
- Prefer `LazyMotion` with the `m` components and `domAnimation` features, loaded
  asynchronously at the selected client boundaries. Avoid importing the full
  `motion` component or the larger drag/layout feature bundle.
- The first release covers all existing user-facing routes: Factory, Batch,
  Studio, portfolio preview/public pages, project details, and login. This
  scope follows the user's explicit choice to upgrade the whole application.
- Apply feedback to existing actions, not new functionality: primary navigation
  and CTAs; Studio template/section selection and dialogs; draft save/export/
  publish status; Batch upload/progress/retry/results; and project detail
  open/close. Keep validation/error feedback immediate and do not animate text
  entry or dnd-kit drag transforms.
- Keep animation imports inside the smallest practical client components.
  Do not add a blanket client boundary to the root layout.
- Avoid running CSS reveal and Motion entrance effects on the same element.
  Existing static-export CSS remains the fallback for ZIP output.
- Keep initial content visible in server output; animations must not be needed
  to reveal information or controls.
- `MotionConfig reducedMotion="user"` disables transform/layout animation but
  leaves opacity/color animation enabled. Use `useReducedMotion` where needed
  to make reduced-motion content visible immediately and suppress opacity
  entrance/exit effects too; the hook responds to preference changes.
- Prefer short opacity/transform transitions and modest stagger. Do not animate
  dimensions in ways that move neighboring content or interfere with editor
  selection, text input, dnd-kit sorting, or focus rings.
- Reuse existing Tailwind styling and project conventions; motion is feedback,
  not a substitute for hierarchy, contrast, responsive layout, or accessibility.
- Respect current user-authored portfolio data, the existing theme choices,
  section IDs, URL sanitization, and public/ZIP exclusion rules.
- Keep any bundle increase localized to routes that use Motion and report the
  measured effect against the current build; no arbitrary numeric budget was
  supplied. If a global import measurably expands unrelated routes, narrow the
  client boundary before shipping.
- Verify interaction and responsive behavior at 375, 768, 1024, and 1440 CSS
  pixels, including keyboard use and `prefers-reduced-motion`.

## Verification

- Add focused Playwright tests for the new behaviors and reduced-motion mode.
- Verify keyboard/focus behavior and mobile/touch interactions where motion is
  added to controls or dialogs.
- Run the smallest relevant E2E selectors after each slice; run the focused
  application suites, typecheck, and whitespace check at final integration.
- Check bundle impact and inspect the affected browser surfaces; do not claim a
  production build, lint, or external deployment unless actually verified.
- Update `Rule/10_live_progress_upgrade.md` after each verified slice, not only
  at final completion. Mark unstarted/in-progress/verified work and record
  unverified checks and the exact next action for handover.

## Official sources checked

- Motion installation and Next.js App Router guidance:
  <https://motion.dev/docs/react-installation>
- Reduced-motion configuration behavior:
  <https://motion.dev/docs/react-motion-config>
- Live reduced-motion preference handling:
  <https://motion.dev/docs/react-use-reduced-motion>
- Lazy feature loading and supported `domAnimation` features:
  <https://motion.dev/docs/react-lazy-motion>
- Bundle-size guidance:
  <https://motion.dev/docs/react-reduce-bundle-size>
