/**
 * `@beta/effects` — Motion & Transition Engine barrel export.
 *
 * Note: Client components re-exported here import `./beta-effects.css` so Next.js
 * App Router and Vite/Webpack bundlers include the stylesheet automatically.
 * Node/`tsx`/Playwright scripts running without a CSS loader MUST import
 * `buildBetaStandaloneMotionAssets` from `'@beta/effects/motion-assets'` instead.
 */

export {
  BetaMotionProvider,
  useBetaMotion,
  type BetaMotionProviderProps,
  type BetaMotionContextValue,
} from './BetaMotionProvider';

export {
  BlurFadeReveal,
  type BlurFadeRevealProps,
} from './BlurFadeReveal';

export {
  StaggerGroup,
  BetaStaggerSlotContext,
  type StaggerGroupProps,
} from './StaggerGroup';

export {
  PageTransitionShell,
  type PageTransitionShellProps,
} from './PageTransitionShell';

export {
  HorizontalScrollStrip,
  type HorizontalScrollStripProps,
} from './HorizontalScrollStrip';

export { buildBetaStandaloneMotionAssets } from './motion-assets';
