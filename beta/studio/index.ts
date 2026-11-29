export { BetaNavHeader, type BetaNavHeaderProps, type BetaRouteKey } from './shared/BetaNavHeader';
export { BetaTemplateGallery } from './gallery/BetaTemplateGallery';
export { BetaPreviewShell } from './preview/BetaPreviewShell';
export { BetaCreateWizard } from './create/BetaCreateWizard';
export { BetaStudioWorkspace } from './editor/BetaStudioWorkspace';
export {
  useBetaStudioHydration,
  hydrateBetaStudioFromStorage,
  applyTemplateFromGallery,
  syncBetaTemplateKeyFromStore,
  undoBetaWithSync,
  redoBetaWithSync,
  saveBetaDraftWithSync,
  loadBetaDraftWithSync,
} from './hooks/useBetaStudioHydration';
