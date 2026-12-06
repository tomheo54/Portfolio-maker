# Project Agent Rules (Single Source of Truth)

## 1. Project Context & Architecture
- Stack: Next.js, React, Tailwind CSS, motion/react, lucide-react.
- Always read Rule/07_master_task_checklist.md and Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md first to check current progress.
- Reuse shared motion primitives in src/components/motion/ and keep distinct structural geometry for each template in src/templates/archetypes/.

## 2. UI/UX & Surface Craft
- No Generic AI Look: Never generate flat solid boxes (bg-zinc-900 border-zinc-800), cliche purple-blue gradients, or raw emojis as UI icons.
- Layered Depth: Use bg-neutral-950 base, translucent glass cards (bg-white/[0.03] backdrop-blur-md), hairline borders (border border-white/[0.08]), and top inner light edges (shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]). Add subtle ambient radial glows (blur-[120px] opacity-20) behind hero sections.
- Typography: Enforce tracking-tighter leading-[1.05] on large headings (h1, h2) with subtle vertical text gradients, paired with font-mono text-xs uppercase tracking-widest for tags, indexes, and metadata.
- Icons: Exclusively use lucide-react with strokeWidth={1.5}.

## 3. Motion & Micro-interactions (motion/react)
- Easing & Physics: Never use linear transitions. Use smooth deceleration ease: [0.22, 1, 0.36, 1] or spring { type: 'spring', stiffness: 260, damping: 24 }.
- Reveal & Stagger: Use whileInView with viewport={{ once: true, amount: 0.2 }}. Wrap grids/lists in a parent container with staggerChildren: 0.08 and use masked line reveals (overflow-hidden + y: 32 to 0) for hero text.
- Interactive Polish: Use layoutId shared-element pills for active tabs/nav items, subtle hover lifts (whileHover={{ y: -4 }}), and GPU-only properties (transform, opacity, clip-path, filter).

## 4. Playwright Reference Extraction Protocol
- NEVER dump raw HTML/DOM or take fullPage: true screenshots.
- Set viewport to 1440x900, scroll in 800px increments with 600ms pauses to trigger animations, and capture individual viewport screenshots.
- Run getComputedStyle via browser_evaluate on headings, cards, and buttons to extract exact colors, fonts, sizes, letter-spacing, padding, border-radius, and shadows before writing JSX/CSS.

## 5. Execution Discipline
- Execute tools directly without verbose meta-commentary about waiting states or tool interfaces.
- Always output complete, production-ready component code. Never truncate with // ... existing code.

---

## 6. Repository Map & Folder Guide (Scanned 2026-12-06)
- **Git Branch**: `main` (HEAD `6952128` + uncommitted local fixes in `tsconfig.json` and `src/components/studio/RecentPortfolioDrafts.tsx`).
- **Core Stack**: Next.js `14.2.35`, React `^18.3.1`, Tailwind CSS, `motion` (`^15.0.1`), `lucide-react`, Playwright.

### Visual Folder Tree (Dành cho người mới / AI mới vào dự án)
```text
Porfollio/
├── src/                               # Ứng dụng chính (Portfolio v1 + Studio + Batch + Public Routes)
│   ├── app/                           # Next.js App Router (pages + API endpoints)
│   │   ├── page.tsx                   # Trang chủ Factory Home (thư viện dự án, tạo mới, mở studio)
│   │   ├── studio/                    # Trình chỉnh sửa trực quan (/studio, /studio/preview)
│   │   ├── batch/                     # Trang tạo & xử lý hàng loạt từ nhiều file DOCX (/batch)
│   │   ├── login/                     # Trang đăng nhập bảo vệ Studio (/login)
│   │   ├── [portfolioSlug]/           # Trang public của từng portfolio & chi tiết dự án (/projects/[projectSlug])
│   │   ├── beta/                      # Route bridge gắn Portfolio v2 vào App Router (/beta, /beta/studio, /beta/p/[slug])
│   │   └── api/                       # Backend APIs: portfolios, export (ZIP), batch, docx-ingest, docx-files, ai/*, auth
│   ├── engine/                        # PortfolioRenderer.tsx — bộ máy render chính ánh xạ dữ liệu -> template archetype
│   ├── templates/                     # Toàn bộ giao diện portfolio v1
│   │   ├── archetypes/                # 16+ template files + TemplateShell.tsx, ArchetypeDivider.tsx, archetypeStyles.ts
│   │   │                              #   - 5 mẫu reference-led: FolioFlow, StudioAtelier, ContourTelemetry, CyberLanyard, KineticGallery
│   │   │                              #   - Các mẫu còn lại (ClinicalNavy, BentoGrid, CanvaEditorial, TechDeveloper, v.v.)
│   │   └── blocks/                    # Các block section dùng chung (Hero, About, Education, Experience, Skills, ProjectsShowcase, Contact, AssignmentDetailModal)
│   ├── components/
│   │   ├── motion/                    # Shared motion/react primitives (FactoryHomeMotion, LoginMotion, MotionPreferenceProvider)
│   │   ├── studio/                    # UI của Studio (RecentPortfolioDrafts, SectionInspector, ThemeCustomizer, DocxImportWizard, ProjectImageManager, DraftLibraryDialog...)
│   │   └── visual-primitives/         # Khung ảnh & hiệu ứng (AvatarFrame, MediaFrame, BackgroundIllustrationLayer, DecorationLayer, VisualEffectsLayer, colorUtils)
│   ├── schema/                        # Zod schemas chuẩn hóa dữ liệu (portfolio, theme, docx-ingestion, portfolio-archive)
│   ├── services/                      # Nghiệp vụ backend/browser:
│   │   ├── docx/                      # docx-parser.ts — bóc tách nội dung + ảnh từ file .docx
│   │   ├── export/                    # portfolio-repository.ts (đọc/ghi data/portfolios) & zip-exporter.ts (xuất static ZIP)
│   │   ├── ai/                        # summarize-assignments.ts & image-generator.ts
│   │   ├── browser/                   # Quản lý localStorage drafts, batch jobs, image library
│   │   ├── deployment/                # Guard API private, cấu hình auth & public-mode
│   │   └── storage/                   # cloud-storage.ts
│   ├── store/                         # Zustand store (usePortfolioStore.ts) quản lý state trong Studio
│   ├── data/                          # Preset dữ liệu mẫu & background presets (portfolio-mau-hoan-chinh.json, canva-creative-presets.ts)
│   ├── scripts/                       # Script CLI tiện ích (extract-canva-template, generate-sample-docx, verify-m2-visual...)
│   └── utils/                         # Helper nhỏ (slug.ts, video.ts)
│
├── beta/                              # Phân hệ Portfolio v2 độc lập (alias @beta/* trong tsconfig.json)
│   ├── core/                          # Catalog, store, storage, docx-adapter, export-v2, local-publish, types
│   ├── effects/                       # Hệ thống hiệu ứng riêng của v2 (BetaMotionProvider, BlurFadeReveal, HorizontalScrollStrip, StaggerGroup)
│   ├── routes/                        # Route wrappers cho /beta/* (Create, Gallery, Preview, Studio)
│   ├── studio/                        # Workspace Studio riêng của v2 (editor panels, gallery, create wizard, preview)
│   ├── templates/                     # 6 mẫu học thuật v2 (AcademicBento, AcademicPrintCv, AssignmentDossier, EditorialMagazine, StudyScrapbook, SwissCaseStudy) + TempArchetypeBridge.tsx nối sang v1
│   └── tests/                         # Bộ Playwright E2E riêng cho beta/v2 (tier1 -> tier5)
│
├── data/                              # Dữ liệu lưu trữ trên server (KHÔNG xóa/ghi đè bừa bãi)
│   ├── portfolios/                    # 86 file JSON portfolio đã lưu/xuất bản trên server
│   └── docx-files/                    # Kho file .docx đầu vào phục vụ import/batch
│
├── public/                            # Static assets phục vụ trực tiếp qua HTTP
│   ├── *.svg                          # Bộ avatar & project/assignment SVG mặc định
│   ├── presets/                       # Ảnh nền/ảnh mẫu cho presets
│   ├── uploads/                       # Ảnh người dùng upload thủ công
│   ├── ai-generated/                  # Ảnh do AI sinh ra
│   └── docx-media/                    # Ảnh trích xuất tự động từ file .docx
│
├── Rule/                              # Tài liệu điều phối, checklist, handover & audit tiến độ
│   ├── 07_master_task_checklist.md    # Checklist tổng toàn dự án
│   ├── 08_b_n_giao_c_ng_vi_c_cho_ai_handover.md  # File bàn giao giữa các phiên AI (đọc đầu tiên!)
│   ├── 10_live_progress_upgrade.md    # Nhật ký audit & kế hoạch nâng cấp template (Giai đoạn 14)
│   └── 00..05, 09, cong_viec.md       # Spec từng agent & hướng dẫn tối ưu context/tốc độ
│
├── docs/superpowers/                  # Spec & Implementation Plans (2026-12-05, 2026-12-06) cho redesign & motion UX
├── references/                        # Tài liệu/mẫu tham khảo ngoài (canva-tuthivananh, sample-assignments.docx)
├── tests/                             # 19 file Playwright E2E test cho app chính (v1-template-design, motion-experience, public-portfolio-mobile-overflow...)
├── .agent/ & .github/                 # Skills, agent definitions & Copilot instructions dùng cho AI
└── Root files                         # package.json, tsconfig.json, next.config.mjs, tailwind.config.ts, playwright.config.ts, run.bat, day-len-vercel.bat, .cursorrules/.clinerules/.windsurfrules/.roorules
```

### Nguyên tắc tìm file nhanh
- **Sửa giao diện một template cụ thể** → vào `src/templates/archetypes/` (và `src/templates/blocks/` nếu là block dùng chung).
- **Sửa cách render / chọn template** → vào `src/engine/PortfolioRenderer.tsx`.
- **Sửa Studio (thanh bên, thư viện dự án, import DOCX, theme)** → vào `src/components/studio/` và `src/store/usePortfolioStore.ts`.
- **Sửa logic đọc/lưu portfolio trên server hoặc xuất ZIP** → vào `src/services/export/` và `src/app/api/`.
- **Kiểm tra dữ liệu người dùng thực tế** → xem `data/portfolios/` (86 file JSON).
- **Kiểm tra tiến độ & việc cần làm tiếp** → đọc `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md` và `Rule/10_live_progress_upgrade.md`.

---

## 7. Current Chat Context & Handover State
### Completed Recently
1. **Post-Merge Recovery (after Copilot commit `a511d5f`)**:
   - Installed missing `motion` (`^15.0.1`) dependency in `node_modules/`.
   - Restored `"@beta/*": ["./beta/*"]` path alias in `tsconfig.json` (`npx.cmd tsc --noEmit` -> exit 0).
   - Updated `src/components/studio/RecentPortfolioDrafts.tsx` to fetch `/api/portfolios` and display a searchable **"Đã xuất bản trên server (`data/portfolios`)"** section so all 86 server-saved portfolios are visible and accessible on the home page (`/studio?slug=...` and `/<slug>`), rather than only showing `localStorage` drafts.
2. **Handover & Live Audit Review**:
   - Reviewed `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md` and `Rule/10_live_progress_upgrade.md` (Giai đoạn 14 baseline audit: `npx.cmd tsc --noEmit` exit 0, Playwright baseline `12 passed`).
   - All 86 portfolios in `data/portfolios/` are intact.

### Critical Operational Constraints
- **Never stop or restart port `3000`** (or preview ports `3220`/`3222`), and **do not run `npm run build` into `.next`** while the user's dev server is running (use `npx.cmd tsc --noEmit` or isolated output dirs).
- **Windows PowerShell**: Always use `.cmd` shims (`npx.cmd`, `npm.cmd`, `node.cmd`) and `;` instead of `&&`/`||`.
- **Giai đoạn 14 Code Boundary**: Only edit `src/engine/**/*`, `src/templates/**/*`, `src/components/visual-primitives/**/*`, and `tests/**/*`. Do NOT edit schemas, Batch, exporter, `src/app/globals.css`, or `data/`.
- **INF2501 & Playwright Selectors**: Preserve `#hero`, `#about`, `#projects`, `#contact` and existing `data-testid` attributes. Never expose AI-tool inventory or intro video in public pages or ZIP exports. Respect `prefers-reduced-motion`. Never commit/push/merge/deploy unless explicitly asked.

### Next Steps (Giai đoạn 14 — Redesign 11 Portfolio Templates)
1. **Await user go-ahead**, then fix top-priority bug in `src/templates/archetypes/ContourTelemetryTemplate.tsx`: portrait/card overlapping the headline at `1440px`.
2. Sequentially upgrade the **5 reference-led templates** (`FolioFlowTemplate`, `StudioAtelierTemplate`, `ContourTelemetryTemplate`, `CyberLanyardTemplate`, `KineticGalleryTemplate`) and differentiate the **6 academic templates** under `TemplateShell.tsx` to eliminate shared-block repetition (details in `Rule/10_live_progress_upgrade.md`).
3. Verify with `npx.cmd tsc --noEmit` and targeted Playwright tests (`tests/v1-template-design.spec.ts`, `tests/motion-experience.spec.ts`, `tests/public-portfolio-mobile-overflow.spec.ts`).
- Before ending any task or session, update `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md` with completed changes, modified file paths, and the exact next step.
-Override Rule: When implementing a reference-led template from refs/ref-XX/spec.md, strictly follow the colors, typography, layout geometry, and motion behaviors in spec.md instead of the default dark-glass palette.