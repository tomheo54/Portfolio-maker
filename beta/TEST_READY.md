# TEST_READY: Portfolio v2 (`portfolio-v2` / `beta/`)

**Status**: READY FOR AUDIT & FINAL INTEGRATION  
**Timestamp**: 2026-12-04T01:26:00Z  
**Branch**: `portfolio-v2` (isolated in `beta/` + `src/app/beta/` thin wrappers)  
**Verification Wave**: E2E Verification Milestone (M1–M5 + `beta/tests/`)  
**Pass Rate**: 100% (66/66 automated E2E tests passing, 0 TypeScript errors, 1,645/1,645 SHA256 baseline match)

---

## Automated Verification Summary

| Gate / Command | Expected | Actual Result | Status |
|---|---|---|:---:|
| `npm.cmd run typecheck` (`tsc --noEmit`) | Exit code `0`, `0` type errors | Exit code `0`, `0` type errors | **PASS** |
| `npx.cmd playwright test --list --config=beta/playwright.config.ts` | `66` tests in `7` spec files | `Total: 66 tests in 7 files` | **PASS** |
| `npm.cmd run test:e2e:beta` | `66/66 PASS`, `0` failed, `0` skipped, `0` `pageErrors`, `0` unexpected `consoleErrors` | `66 passed (4.2m)`, `0` failed, `0` skipped, `0` `pageErrors`, `0` unexpected `consoleErrors` | **PASS** |
| Baseline SHA256 Integrity (`exports_baseline.json`) | `1,645/1,645` files match (`0` missing/mismatched) | `SHA256_VERIFIED: 1645 TOTAL: 1645 FAIL: 0` | **PASS** |

---

## Test Runner

- **Config**: `beta/playwright.config.ts`
- **Command**: `npm.cmd run test:e2e:beta` (`playwright test --config=beta/playwright.config.ts`)
- **Browser & Execution**: Chromium (`Desktop Chrome`), `workers: 1`, `retries: 0`, `timeout: 60000`, `baseURL: http://127.0.0.1:3000` (`reuseExistingServer: true`)
- **R3 Network & Storage Guards**:
  - `installR3WriteGuard` (`beta/tests/fixtures/r3-isolation.ts`) intercepts all `**/api/portfolios*`, `**/api/batch*`, `**/api/docx-files*`, `**/api/export*`, `**/api/docx-ingest*`, and `**/api/ai/**` routes across all `66/66` tests, and provides fail-closed offline stubs only for known test/embed hosts (`youtube.com`, `www.youtube.com`, `youtu.be`, `vimeo.com`, `player.vimeo.com`, `drive.google.com`, `www.loom.com`, `example.com`).
  - `mountOfflineBetaZip` (`beta/tests/fixtures/zip-inspector.ts`) serves extracted ZIP archives over `https://beta-offline.internal/**`, stubs known offline embed/font URLs, and aborts any unexpected external or local requests (`blockedbyclient`).
  - `attachErrorListeners` captures all `console.error` and uncaught `pageerror` events with zero filtering.

---

## Coverage Summary

| Spec File | Tags | Scope / Test IDs | Tests | Status |
|---|---|---|---:|:---:|
| `beta/tests/smoke.spec.ts` | `@smoke` | `/beta`, `/beta/create`, `/beta/preview`, `/beta/studio` at `1280×800` & `390×844` (HTTP 200, landmarks, R3 write guard, 0px overflow) | **8** | **PASS (8/8)** |
| `beta/tests/tier1-gallery-preview.spec.ts` | `@beta-e2e @tier1` | `T1-GAL-01..06` (Gallery 25 templates, filters, search, miniature, CTA) + `T1-PRV-01..06` (Device/resolution presets, replay, fullscreen, jump chips, prev/next) | **12** | **PASS (12/12)** |
| `beta/tests/tier1-create-studio.spec.ts` | `@beta-e2e @tier1` | `T1-CRT-01..05` (3-step wizard, single/multi DOCX, non-destructive theme, IDB save) + `T1-STU-01..07` (Canvas–Inspector, R1 parity, motion, ZIP/HTML/PDF export) | **12** | **PASS (12/12)** |
| `beta/tests/tier1-isolation-r3.spec.ts` | `@beta-e2e @tier1 @m1-ready` | `T1-ISO-01..05` (`portfolio_v2_beta_*` IDB/localStorage isolation, draft reload/delete, main routes intact, client-side ZIP, legacy round-trip) | **5** | **PASS (5/5)** |
| `beta/tests/tier2-boundaries.spec.ts` | `@beta-e2e @tier2` | `T2-BVA-01..13` (Empty filter reset, invalid `?template=`, no-media 100% width, `prefers-reduced-motion`, HTML/image XSS sanitization, `1440×900`/`1280×800`/`390×844` overflow matrix, `staggerMs` 0/300, 5-snapshot undo cap, `QuotaExceededError`, `docxUrl` vs `videoUrl`, `bulletShape="none"`, `.hsw` desktop/touch) | **13** | **PASS (13/13)** |
| `beta/tests/tier3-pairwise.spec.ts` | `@beta-e2e @tier3` | `T3-PW-01..10` (Pairwise matrix across `medical-ruby`, `pedagogical-mauve`, and all 6 TopFolio archetypes + filters + replay + template switching + offline ZIP parity) | **10** | **PASS (10/10)** |
| `beta/tests/tier4-workloads.spec.ts` | `@beta-e2e @tier4` | `T4-E2E-01..06` (Pharmacy `PHARM301`, Pedagogy lesson plan, AI/Software prompt study, INF2501 6-chapter, Media & Literature multimedia essay, Capstone A4 print dossier) | **6** | **PASS (6/6)** |
| **Total** | | **8 `@smoke` + 29 Tier 1 + 13 Tier 2 + 10 Tier 3 + 6 Tier 4** | **66** | **PASS (66/66)** |

**Total Suite Duration**: `4.2m`  
**Failures / Flaky / Skipped**: `0 / 0 / 0`

---

## Feature Checklist

### 1. Architecture, Branch Isolation & R3 Zero-Mutation (`PROJECT.md` #1, #2; `R3-SAFE-01..05`)
- [x] **#1 Git branch `portfolio-v2` & `beta/` isolation**: Branch `portfolio-v2` isolated from `main`; all v2 code/tests reside in `beta/` with thin Next.js App Router wrappers under `src/app/beta/**` and `beta/playwright.config.ts`.
- [x] **#2 Isolated v2 Core, State, DOCX Adapter & ZIP Exporter**: `beta/core/` types, Zustand store, non-destructive DOCX/preset adapter (`fromLegacyPortfolioDocument` / `toLegacyPortfolioDocument` round-trip verified), and standalone offline HTML/ZIP v2 exporter (`exportBetaPortfolioHtml`, `exportBetaPortfolioZip`).
- [x] **R3-SAFE-01 (Zero Disk Writes)**: All `66/66` tests install `installR3WriteGuard` before navigation/submission; zero writes to `data/portfolios/` or `public/uploads/` (`1,645/1,645` SHA256 baseline verified).
- [x] **R3-SAFE-02 (Isolated Browser Storage)**: Persistence strictly scoped to `portfolio_v2_beta_drafts_db` (IndexedDB) and `portfolio_v2_beta_*` (`localStorage`); main-app keys (`portfolio-studio-*`) untouched; 5-snapshot undo cap & `QuotaExceededError` error surfacing verified.
- [x] **R3-SAFE-03 (Port 3000 & `.next` Preservation)**: Runs cleanly via `npm.cmd run test:e2e:beta` (`workers: 1`, `reuseExistingServer: true`).
- [x] **R3-SAFE-04 (Offline Client-Side ZIP Verification)**: Extracted ZIP archives (`index.html`, `assets/styles.css`, `projects/*.html`, `portfolio-source.json`) validated with `JSZip` + `PortfolioSourceManifestSchema` and rendered offline over `https://beta-offline.internal/**`.
- [x] **R3-SAFE-05 (Deterministic Motion Testing)**: `Chạy lại hiệu ứng` replay key polling and `prefers-reduced-motion: reduce` media emulation verified without brittle sleeps.

### 2. Motion Engine, Preserved `temp` & TopFolio Assignment Archetypes (`PROJECT.md` #3, #4, #5, #6)
- [x] **#3 Motion, Scroll Reveal, Replay & `.hsw` Transition Engine**: `BlurFadeReveal` (`blur-fade`/`slide-up`/`none`), `StaggerGroup` (`staggerMs` 0..300), `PageTransitionShell` (`smooth-scroll`/`fade-morph`/`slide-deck`), `Chạy lại hiệu ứng` replay controller, `.hsw` horizontal scroll controls, `prefers-reduced-motion`, and standalone ZIP CSS/JS parity.
- [x] **#4 Preservation of 19 `temp` Archetypes in `beta/`**: All 19 original `TemplateIdSchema` archetypes (`medical-ruby`, `pedagogical-mauve`, `canva-editorial`, etc.) selectable, previewable, and exportable with full R1 fidelity (`[data-testid="medical-ruby-ribbon"]`, `docxUrl` vs `videoUrl`, Conclusion `bulletShape`/`textarea`, no-media 100% width).
- [x] **#5 6 TopFolio-Inspired Assignment-Native Archetypes**: `assignment-dossier`, `study-scrapbook`, `swiss-casestudy`, `academic-bento`, `editorial-magazine`, and `academic-print-cv` verified end-to-end across desktop (`1440×900`, `1280×800`) and mobile (`390×844`) with 0px horizontal overflow.
- [x] **#6 Browser-Chrome Miniature Preview Card Renderer**: `16/10` browser-chrome frame with scaled `0.4` live desktop preview, zero inner overflow, and preview deep-link.

### 3. Gallery, Preview, Wizard, Studio, Rule & E2E Suite (`PROJECT.md` #7–#12)
- [x] **#7 TopFolio Visual Template Gallery (`/beta`)**: All 25 catalog cards, category & layout filter `.hsw` strips, search input, empty-filter reset (`"Xem tất cả mẫu"`), and non-destructive `"Dùng mẫu này"` CTA.
- [x] **#8 Interactive Preview Shell (`/beta/preview`)**: Device switcher (`Máy tính` / `Tablet` / `Điện thoại`), resolution presets (`1440×900`, `1920×1080`, `1280×800`), `Chạy lại hiệu ứng`, Fullscreen (`Escape` exit), Section Jump Chips (`.hsw`), circular Prev/Next cycling, and invalid `?template=` fallback.
- [x] **#9 Guided 3-Step Assignment Creation Wizard (`/beta/create`)**: Single-file (`bai-headings`) & multi-file (`whole-file`) DOCX intake, partial assignment selection, course/student metadata, non-destructive theme preservation, and Studio handoff.
- [x] **#10 Modular Split-Screen v2 Studio & Export (`/beta/studio`)**: Canvas–Inspector selection sync, Project/About/Skills/Conclusion R1 controls, Motion & Transition inspector, XSS escaping & image `src` sanitization (`T2-BVA-05`, `T2-BVA-13`), Print PDF, HTML, and offline ZIP export.
- [x] **#11 `Rule/` System Synchronization**: Governance rules synchronized for `portfolio-v2` / `beta/` non-interference (M5).
- [x] **#12 Opaque-Box v2 E2E Test Suite (`beta/tests/`)**: Complete 66-test suite (`@smoke` + Tiers 1–4) passing 100% with 0 `pageErrors` and 0 unexpected `consoleErrors`.

---

## Execution Commands

To verify independently in PowerShell from `e:\Vibe code\Porfollio`:

```powershell
# 1. TypeScript verification
npm.cmd run typecheck

# 2. List all 66 beta E2E tests
npx.cmd playwright test --list --config=beta/playwright.config.ts

# 3. Run full beta E2E suite (66 tests: @smoke + Tiers 1-4)
npm.cmd run test:e2e:beta
```

All commands must exit with code `0`, and `exports_baseline.json` (`1,645` files across `data/`, `public/`, `references/`) must remain `1,645/1,645` SHA256 identical.
