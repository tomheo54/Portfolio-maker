# MASTER PLAN: HỆ THỐNG TẠO PORTFOLIO TỪ FILE DOCX BÀI TẬP & SẢN XUẤT HÀNG LOẠT (AI PORTFOLIO FACTORY)

## 1. Mục tiêu dự án (Product Vision)
Xây dựng nền tảng **DOCX Assignment-to-Portfolio & Mass-Production Builder** cho phép biến các **file `.docx` bài tập / đồ án / báo cáo thực hành** thành một trang Website Portfolio cá nhân hoàn chỉnh, giàu tính thẩm mỹ đồ họa như mẫu Canva `https://tntlab.my.canva.site/tuthivananhportfolio/` (và các mẫu Bento, Framer, Behance).

Trên nhánh **`portfolio-v2`** (thư mục **`beta/`**), phiên bản **Portfolio v2** kế thừa trọn vẹn ý tưởng cốt lõi và 19 nền mẫu `temp` của bản chính (`main`), đồng thời chắt lọc giao diện, hiệu ứng, chuyển cảnh và luồng tạo mẫu từ **`https://topfolio.net/#mau`** để tối ưu chuyên biệt cho **hồ sơ bài tập cá nhân** (`assignment portfolio` — xem `beta/ARCHITECTURE_AND_TOPFOLIO.md`).

Hệ thống giải quyết trọn vẹn bài toán thực tế của học viên và tổ chức đào tạo (như mô hình TNT Lab):
1. **Nạp file `.docx` bài tập (Single hoặc Multi-DOCX)**:
   - Người dùng kéo thả 1 hoặc nhiều file `.docx` chứa các bài tập đã làm vào phần mềm.
   - Hệ thống tự động đọc cấu trúc bài tập, **tóm tắt thành các Case Study / Dự án trưng bày (Featured Projects)** gồm: Tên dự án hấp dẫn, Mục tiêu/Đề bài, Giải pháp cốt lõi, Kết quả/Điểm nhấn, và tự động tổng hợp ra danh sách **Kỹ năng (Skills)** + **Giới thiệu bản thân (About Me)**.
2. **Cơ chế Hình ảnh Kép thông minh (Dual Image Pipeline: DOCX Media + AI Image Gen)**:
   - **Trích xuất ảnh gốc từ `.docx` (`word/media/*`)**: Tự động giải nén cấu trúc ZIP của file `.docx`, bóc toàn bộ ảnh chụp màn hình, biểu đồ, thiết kế có sẵn trong bài tập và gắn đúng vào dự án tương ứng trên Portfolio.
   - **Tạo ảnh minh họa bằng AI theo chủ đề (`AI Topic Image Generator`)**: Nếu file `.docx` chỉ có chữ (không có ảnh) HOẶC người dùng bật tuỳ chọn *"Tạo ảnh AI theo chủ đề"*, AI sẽ đọc nội dung tóm tắt của bài tập đó để tự sinh câu lệnh (Prompt) và tạo ra hình ảnh minh họa đồng bộ với tông màu (Theme) của trang Portfolio.
3. **Sản xuất hàng loạt (Batch Factory Mode — Bản chính `main`) & Trải nghiệm Bài tập Cá nhân v2 (`/beta*`)**:
   - Bản chính (`src/app/batch`, `src/app/studio`): Nạp cả một thư mục chứa các file `.docx` bài tập của nhiều học viên (hoặc kết hợp CSV danh sách học viên + file `.docx`) -> Hệ thống tự động tóm tắt, xử lý ảnh và xuất bản hàng loạt trang Portfolio (ví dụ: `domain.com/portfolio-mau-hoan-chinh`, `domain.com/hocvien2portfolio`...).
   - Phiên bản v2 (`portfolio-v2` / `beta/`): Cung cấp Visual Template Gallery (`/beta`), Interactive Preview Shell (`/beta/preview`), Trình hướng dẫn 3 bước (`/beta/create`) và Split-Screen Studio (`/beta/studio`) với 25 mẫu (`19 temp + 6` archetype bài tập TopFolio) và xuất HTML/ZIP offline độc lập.

---

## 2. Phân tích nguồn tham khảo & Luồng chuyển đổi `.docx` -> giao diện Canva
### 2.1. Tham chiếu mẫu `https://tntlab.my.canva.site/tuthivananhportfolio/`
Trên trang mẫu của TNT Lab, phần quan trọng nhất của Portfolio học viên chính là **trưng bày kết quả các bài tập thực hành / dự án trong khóa học** dưới dạng các slide trực quan:
- Thay vì hiển thị văn bản bài tập dài dòng như trong Word, mỗi bài tập cần được AI cô đọng thành:
  - **Tiêu đề dự án ngắn gọn, chuyên nghiệp** (Headline)
  - **Nhãn phân loại bài tập** (VD: *Bài tập Content Marketing*, *Bài tập Prompt AI*, *Thiết kế truyền thông*, *Phân tích dữ liệu*)
  - **Tóm tắt 3 phần (Đề bài - Cách làm - Kết quả)** dạng thẻ dễ đọc lướt (Scannable Cards/Bullets)
  - **Khung trưng bày hình ảnh (Mockup/Gallery)**: Hiển thị ảnh lấy từ file `.docx` hoặc ảnh do AI tạo ra, đặt trong khung bo góc, khung vòm (`arch-window`) hoặc khung Polaroid kiểu Canva.

### 2.2. 3 Chế độ Xử lý Ảnh cho Bài tập (`ImageMode`)
Khi người dùng tải file `.docx` lên, hệ thống cho phép chọn 1 trong 3 chế độ ở cấp độ toàn trang hoặc từng bài tập:
1. **`docx-extract` (Dùng ảnh trong file Word)**: Giữ nguyên 100% ảnh nhúng trong file `.docx`.
2. **`hybrid-auto` (Mặc định - Thông minh)**: Bài tập nào trong `.docx` có ảnh thì lấy ảnh đó; bài tập nào chỉ có chữ (hoặc ít hơn số lượng ảnh tối thiểu của khung hình) thì AI tự động vẽ thêm ảnh minh họa theo đúng chủ đề bài tập.
3. **`ai-generate-all` (Tạo mới bằng AI)**: Dùng AI sinh toàn bộ bộ ảnh minh họa theo phong cách thống nhất (VD: *3D Isometric*, *Editorial Flat Illustration*, *Minimalist Photography*, *Pastel Aesthetic* hợp với màu Canva).

### 2.3. Tham chiếu TopFolio (`https://topfolio.net/#mau`) cho Portfolio v2 (`beta/`)
Chi tiết kiến trúc và bảng đối chiếu nằm tại `beta/ARCHITECTURE_AND_TOPFOLIO.md`:
- **Chuyển hóa chuyên biệt cho bài tập cá nhân**:
  1. **Visual Gallery (`/beta`)**: Lọc 2 tầng theo Lĩnh vực (*Học thuật*, *Y Dược*, *Sư phạm*, *Sáng tạo*, *Công nghệ*) × Bố cục (*Editorial*, *Bento*, *Dossier*, *Swiss*, *CV*), khung xem trước trình duyệt 16:10 `scale(0.4)`, tìm kiếm & nút `"Dùng mẫu này"` không làm mất nội dung.
  2. **Preview Shell (`/beta/preview`)**: Đổi thiết bị (Desktop/Tablet/Mobile), 3 độ phân giải (`1440×900`, `1920×1080`, `1280×800`), nút **`Chạy lại hiệu ứng`**, Toàn màn hình, Section Jump Chips (`.hsw`) và chuyển mẫu Trước/Sau.
  3. **25 mẫu (`19 temp + 6` Archetype bài tập mới)**: Bảo toàn đủ 19 mẫu `temp` qua `TempArchetypeBridge` và bổ sung 6 mẫu bài tập cá nhân (`assignment-dossier`, `study-scrapbook`, `swiss-casestudy`, `academic-bento`, `editorial-magazine`, `academic-print-cv`).
  4. **Zero-Dependency Motion Engine (`beta/effects/`)**: `BlurFadeReveal`, `StaggerGroup`, `PageTransitionShell` (`smooth-scroll`/`fade-morph`/`slide-deck`), `HorizontalScrollStrip` (`.hsw`), `@media (prefers-reduced-motion: reduce)` và đồng bộ CSS/JS vào gói ZIP offline (`beta/core/export-v2.ts`).
  5. **Loại bỏ yếu tố thương mại SaaS/Agency**: Bỏ bảng giá, đăng ký/OAuth, subdomain `.topfolio.net`, WebGL nặng và hack `zoom: 0.86`.

---

## 3. Kiến trúc thư mục chuẩn (Next.js App Router + `beta/` v2)
Tất cả 5 AI Agents phải tuân thủ nghiêm ngặt cấu trúc thư mục sau để ghép nối code trơn tru và bảo toàn R3:

~~~text
e:\Vibe code\Porfollio\
├── data/
│   └── portfolios/                   # [R3 BẢO TOÀN] 86 hồ sơ đã xuất (vd: portfolio-mau-hoan-chinh.json)
├── references/                       # [R3 BẢO TOÀN] Ảnh UI mẫu & sample-assignments.docx
├── public/
│   ├── presets/                      # [R3 BẢO TOÀN] Kho ảnh nền/preset tĩnh
│   └── uploads/                      # [R3 BẢO TOÀN] 1.526 tệp media (docx-media/, ai-generated/)
├── src/                              # [R3 READ-ONLY trên portfolio-v2, trừ thin wrappers src/app/beta/]
│   ├── schema/                       # [AGENT 1] portfolio.schema.ts (19 temp), docx-ingestion, portfolio-archive, theme
│   ├── scripts/                      # [AGENT 1] Script Playwright & tạo DOCX mẫu
│   ├── data/presets/                 # [AGENT 1] portfolio-mau-hoan-chinh.json, canva-creative-presets.ts
│   ├── engine/                       # [AGENT 2] PortfolioRenderer & bộ máy render JSON -> React
│   ├── templates/                    # [AGENT 2] 19 bộ Template (temp) + Section Blocks hiển thị bài tập
│   ├── components/
│   │   ├── visual-primitives/        # [AGENT 2] AvatarFrame, MediaFrame, ImageSourceBadge
│   │   └── studio/                   # [AGENT 3] SectionInspector, ThemeCustomizer, DraggableUnitList...
│   ├── app/
│   │   ├── beta/                     # [AGENT 3 - v2] 4 thin wrappers 1-dòng re-export @beta/routes/*
│   │   ├── studio/                   # [AGENT 3 - v1] Giao diện Studio bản chính
│   │   ├── batch/                    # [AGENT 4 - v1] Sản xuất hàng loạt từ nhiều file DOCX/CSV
│   │   ├── login/                    # [AGENT 5 - v1] Trang đăng nhập public/admin guard
│   │   ├── api/                      # [AGENT 4 & 5] docx-ingest, ai/summarize, ai/generate-image, export, portfolios
│   │   └── [portfolioSlug]/          # [AGENT 5 - v1] Trang Public Portfolio (vd: /portfolio-mau-hoan-chinh)
│   ├── services/
│   │   ├── docx/                     # [AGENT 4] Giải nén .docx (mammoth + jszip) lấy text & media
│   │   ├── ai/                       # [AGENT 4] summarize-assignments.ts & image-generator.ts
│   │   ├── browser/                  # [AGENT 3] portfolio-draft.ts & portfolio-image-library.ts (IndexedDB v1)
│   │   ├── deployment/               # [AGENT 5] public-mode.ts & private-api-guard.ts
│   │   └── export/                   # [AGENT 5] zip-exporter.ts (v1)
│   └── store/                        # [AGENT 3 - v1] usePortfolioStore.ts
├── beta/                             # [CHỈ TRÊN NHÁNH portfolio-v2] Toàn bộ mã nguồn & test Portfolio v2
│   ├── ARCHITECTURE_AND_TOPFOLIO.md  # [AGENT 1] ADR kiến trúc Hybrid v2 & bảng đối chiếu TopFolio A1–A6
│   ├── playwright.config.ts          # [AGENT 5] Cấu hình Playwright v2 (reuseExistingServer: true, 127.0.0.1:3000)
│   ├── core/
│   │   ├── types.ts, catalog.ts      # [AGENT 1] Hợp đồng BetaPortfolioDocument (25 mẫu), BetaMotionConfig, catalog
│   │   ├── store.ts, storage.ts      # [AGENT 3] Zustand v2 + IndexedDB/localStorage cô lập (portfolio_v2_beta_*)
│   │   ├── docx-adapter.ts           # [AGENT 4] Adapter nạp 1/nhiều DOCX non-destructive qua API read-only
│   │   └── export-v2.ts              # [AGENT 5] Xuất HTML/ZIP v2 offline + motion parity + XSS URL sanitization
│   ├── effects/                      # [AGENT 2] BlurFadeReveal, StaggerGroup, PageTransitionShell, .hsw, motion-assets
│   ├── templates/                    # [AGENT 2] TempArchetypeBridge (19 temp) + 6 TopFolio archetypes + Miniature
│   ├── studio/                       # [AGENT 3] Gallery (/beta), Preview (/beta/preview), Create (/beta/create), Studio (/beta/studio)
│   ├── routes/                       # [AGENT 3] BetaGalleryRoute, BetaPreviewRoute, BetaCreateRoute, BetaStudioRoute
│   └── tests/                        # [AGENT 5] Bộ E2E hộp đen v2 (smoke, tier1–tier4) -> npm.cmd run test:e2e:beta
├── tests/                            # [AGENT 5 - R3 READ-ONLY] Bộ Playwright E2E bản chính -> npm.cmd run test:e2e
├── tsconfig.json                     # Path alias "@beta/*": ["./beta/*"]
├── tailwind.config.ts                # Content glob './beta/**/*.{js,ts,jsx,tsx,mdx}'
├── package.json                      # Scripts: typecheck, test:e2e, test:e2e:beta
├── day-len-vercel.bat                # Script đẩy GitHub/Vercel lên origin main (KHÔNG chạy trên portfolio-v2)
└── Rule/                             # Tài liệu điều phối: 00–05, 07–10, cong_viec.md (archive)
~~~

---

## 4. Quy trình phối hợp 5 AI Agents (Orchestration Workflow)
Khi điều phối qua **Antigravity** hoặc **CLI Code Agent**, đọc trước `Rule/07_master_task_checklist.md`, `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md`, `Rule/09_h_ng_d_n_t_i_u_t_c_v_ai_context_edit_optimization.md`, `Rule/10_live_progress_upgrade.md` và thực thi theo thứ tự hợp đồng:

1. **`Rule/01_agent_1_template_extractor_schema_architect.md` (Chạy đầu tiên)**:
   - Quản trị hợp đồng dữ liệu: `src/schema/*.ts` (v1, gồm **19** `TemplateIdSchema` — read-only trên `portfolio-v2`), mở rộng v2 tại `beta/core/types.ts` (**25** `BetaArchetypeId` = `19 temp + 6` TopFolio assignment archetypes) & `beta/core/catalog.ts`, tài liệu `beta/ARCHITECTURE_AND_TOPFOLIO.md`.
2. **`Rule/02_agent_2_modular_template_engine_visual_block_library.md`**:
   - Bản chính: 19 `temp` archetypes & blocks (`src/templates/`, `src/engine/`, `src/components/visual-primitives/` — read-only trên `portfolio-v2`).
   - Bản v2 (`beta/`): `TempArchetypeBridge`, 6 TopFolio assignment archetypes (`beta/templates/archetypes/*`), `BetaTemplateMiniature`, `BetaTemplateRenderer` và `beta/effects/` (`BlurFadeReveal`, `StaggerGroup`, `PageTransitionShell`, `.hsw`, `motion-assets.ts`).
3. **`Rule/03_agent_3_visual_studio_builder_theme_customizer_ui.md`**:
   - Bản chính: `/studio`, `src/store/usePortfolioStore.ts`, `src/services/browser/` (read-only trên `portfolio-v2`).
   - Bản v2 (`beta/`): `beta/core/store.ts`, `beta/core/storage.ts` (`portfolio_v2_beta_*`), `/beta` (Gallery), `/beta/preview` (Preview Shell), `/beta/create` (3-Step Wizard), `/beta/studio` (Modular Split-Screen Studio) và 4 thin wrappers `src/app/beta/**`.
4. **`Rule/04_agent_4_ai_content_generator_vision_cloner_mass_production_engine.md`**:
   - Bản chính: `src/services/docx/`, `src/services/ai/` (`summarize-assignments.ts`, `image-generator.ts`), `/batch`, `/api/docx-ingest`, `/api/ai/*` (read-only trên `portfolio-v2`).
   - Bản v2 (`beta/`): `beta/core/docx-adapter.ts` gọi API đọc/tóm tắt sẵn có theo chế độ bảo toàn bố cục (`applyDocxSummaryToBetaDoc`) và không ghi đè dữ liệu baseline.
5. **`Rule/05_agent_5_publisher_static_exporter_automated_qa.md`**:
   - Bản chính: `/[portfolioSlug]`, `src/services/export/zip-exporter.ts`, `tests/` (`npm.cmd run test:e2e`) (read-only trên `portfolio-v2`).
   - Bản v2 (`beta/`): `beta/core/export-v2.ts` (HTML/ZIP + motion parity + XSS URL sanitization), `beta/playwright.config.ts` và `beta/tests/` (`npm.cmd run test:e2e:beta`).

---

## 5. Luật Bất Khả Xâm Phạm cho mọi AI Agent (Global Guardrails)
1. **Single Source of Truth**: Mọi Agent bản chính import types từ `src/schema/portfolio.schema.ts`; ở phiên bản v2 (`beta/`), mọi module import từ `beta/core/types.ts` (vốn mở rộng read-only từ `src/schema/portfolio.schema.ts`).
2. **Bảo toàn ảnh từ `.docx` và tính sẵn sàng của AI Image**:
   - Khi bóc ảnh từ `.docx` ở luồng v1, chuyển thành file lưu trong `public/uploads/docx-media/` (hoặc Data URL chuẩn) để hiển thị ngay và xuất `.zip` không lỗi ảnh chết.
   - Tính năng **Gen ảnh bằng AI** hỗ trợ cả API có key (Gemini Imagen / OpenAI DALL-E) **VÀ luồng miễn phí không cần API Key** (Pollinations.ai Flux/Turbo) trong `src/services/ai/image-generator.ts`.
3. **Không làm mất ngữ cảnh bài tập**: Một file `.docx` có thể chứa **1 bài tập lớn** hoặc **nhiều bài tập nhỏ (Bài 1, Bài 2, Bài 3...)**; parser & `beta/core/docx-adapter.ts` tách độc lập từng bài tập.
4. **Bảo toàn tuyệt đối bản chính & bài đã xuất (R3 Guardrails trên `portfolio-v2`)**:
   - Chỉ làm việc trên nhánh git **`portfolio-v2`** trong phạm vi **`beta/`** (cộng thin wrappers `src/app/beta/**` và tài liệu `Rule/`).
   - **TUYỆT ĐỐI KHÔNG** chỉnh sửa, ghi đè hoặc làm hỏng nhánh `main`, mã nguồn `src/` ngoài `src/app/beta/`, `data/portfolios/` (86 tệp), `public/uploads/` (1.526 tệp), `public/presets/`, `references/`, `tests/`, tệp `das`, hay các bài đã xuất trước đó.
   - **TUYỆT ĐỐI KHÔNG** chạy `day-len-vercel.bat` khi đang ở nhánh `portfolio-v2` (script này thực thi `git push origin main`).
5. **Cô lập lưu trữ trình duyệt v2**: Toàn bộ draft/history/template selection của `/beta*` dùng riêng IndexedDB `portfolio_v2_beta_drafts_db` và `localStorage` tiền tố `portfolio_v2_beta_*`; cấm đụng key `portfolio-studio-*` của bản chính.
6. **An toàn cổng 3000, `.next` & lệnh Windows**: Luôn dùng `npm.cmd`, `npx.cmd`, `node` (`node.exe`); Playwright dùng `reuseExistingServer: true`; **KHÔNG** kill tiến trình cổng 3000, **KHÔNG** xóa hoặc ghi đè `.next` khi server đang chạy (nếu cần kiểm tra `next build`, phải dùng thư mục output cô lập).

## 6. Đợt nâng cấp 8 — Định tuyến public, lưu bền, Batch và Studio

### Mục tiêu vận hành
- Local `http://localhost:3000/` luôn mở giao diện AI Portfolio Factory; Netlify mở portfolio tại `/` mà không đổi URL sang slug. `PORTFOLIO_PUBLIC_ONLY` được ưu tiên nếu đặt tường minh; nếu không, `NETLIFY=true` bật public-only. Không dùng `NODE_ENV` để phân biệt máy local với hosting.
- Trên bản public, chặn Studio, Batch và API tạo nội dung; giữ các chức năng portfolio công khai và tải ZIP cần thiết. Bản local giữ đầy đủ công cụ.
- Lưu nháp, lịch sử và thư viện ảnh trong IndexedDB; coi dữ liệu trình duyệt là nguồn làm việc cục bộ và cung cấp gói sao lưu có thể mang sang máy khác.

### Ranh giới trách nhiệm và đầu ra của 5 Agent
1. **Agent 1 — Hợp đồng dữ liệu:** sở hữu Zod schema cho portfolio, DOCX selection, batch job và manifest ZIP có phiên bản; bảo đảm đọc tương thích dữ liệu cũ, ghi rõ migration và kiểm tra dữ liệu ở biên.
2. **Agent 2 — Template/render:** sở hữu template, section blocks, hierarchy/typography, responsive và nội dung dài; không tự tạo schema hoặc thay đổi luồng lưu trữ.
3. **Agent 3 — Studio:** sở hữu Studio UI, template/customization, thư viện ảnh dùng chung, chọn ảnh từ file/folder/clipboard, bản nháp và điều khiển import ZIP; gọi các service theo hợp đồng đã thống nhất.
4. **Agent 4 — DOCX/AI/Batch:** sở hữu parser, nhận diện nhiều bài trong một DOCX, xử lý nhiều DOCX, lọc/chọn bài theo nguồn, batch queue, trạng thái từng học viên, retry và phục hồi tác vụ.
5. **Agent 5 — Hosting/export/QA:** sở hữu chế độ public Netlify, route/API guard, export ZIP/PDF, manifest nguồn và nhập lại ZIP; xác nhận website ZIP chạy độc lập và cập nhật kết quả QA.

### Quy tắc điều phối
- Master đọc task checklist và handover trước khi giao việc; mỗi giao việc phải nêu kết quả mong đợi, file scope, interface, phụ thuộc, tiêu chí nghiệm thu và những file không được sửa.
- Chạy song song chỉ khi file scope không giao nhau. Schema/interface do Agent 1 chốt trước; Agent 2/3/4/5 dùng contract đó, master tích hợp tuần tự tại các điểm giao nhau.
- Không đánh dấu giai đoạn hoàn tất dựa trên việc code đã được viết. Chỉ cập nhật `[x]` sau khi kiểm tra chạy được; ghi rõ lỗi còn lại, test nào chưa chạy và môi trường/port đang được giữ.
- Không dừng server local đang phục vụ người dùng và không giải phóng cổng 3000 khi làm hot reload, typecheck hoặc E2E.

### Backlog hệ thống
- **Batch Factory:** nhập thư mục DOCX và CSV, ghép dữ liệu học viên, nhận diện bài theo từng file, xem/lọc/chọn đầu ra, tiến độ theo tác vụ, retry lỗi riêng, resume sau refresh và gói tải theo từng portfolio.
- **Studio:** trình chọn template và tùy biến trực quan theo section; draft picker trên trang đầu; lịch sử undo/redo bền qua reload; thư viện ảnh chung nhiều bài, nhập folder/clipboard; hai vị trí ảnh hồ sơ có thể chọn độc lập.
- **Storage/recovery:** nhiều draft có tên, autosave có trạng thái, snapshot lịch sử có giới hạn rõ ràng, phục hồi phiên dở khi crash, backup/restore trên máy; hiển thị lỗi quota và tránh âm thầm bỏ mất ảnh.
- **Editable export:** ZIP có manifest/version, document nguồn và media nội bộ; nhập ZIP vào Studio, sửa rồi xuất lại; ZIP cũ không có nguồn phải báo rõ thay vì giả vờ nhập được.

### Definition of Done
- Local/public URL split và bảo vệ API được kiểm tra theo môi trường thực tế; deploy preview/public không lộ giao diện hoặc API tạo portfolio.
- Luồng DOCX đơn/nhiều file, nhiều bài/file, lọc/chọn, batch retry/resume và ghép theo học viên có test tương ứng.
- Refresh/crash khôi phục đúng draft, history, ảnh và batch job; backup/restore không làm hỏng schema.
- ZIP round-trip giữ nội dung, media, đường dẫn tài liệu và khả năng mở website offline; typecheck/build/E2E report khớp với lần chạy thật.

---

## 7. Đợt nâng cấp 12 — Portfolio v2 (`portfolio-v2` / `beta/`)

### Kiến trúc & Định hướng TopFolio cho Bài tập Cá nhân
- **Nhánh & Thư mục cô lập**: Phát triển trên nhánh `portfolio-v2` (tách từ `main` `d3d3e92`), toàn bộ mã nguồn/kiểm thử v2 nằm trong `beta/` và gắn qua 4 thin wrappers `src/app/beta/**` (`@beta/*` trong `tsconfig.json`, `./beta/**/*.{js,ts,jsx,tsx,mdx}` trong `tailwind.config.ts`).
- **Quyết định kiến trúc (Hybrid Modular Core)**: Tái sử dụng **read-only** `src/schema/`, `src/services/docx/`, `src/services/ai/`, `src/templates/` (19 mẫu `temp`), đồng thời tách sạch nhân v2 thành các module đơn trách nhiệm (`beta/core/`, `beta/effects/`, `beta/templates/`, `beta/studio/`, `beta/routes/`, `beta/tests/`) để không đụng các monolith ở `src/`.
- **25 mẫu chuyên biệt cho bài tập**: Giữ trọn 19 mẫu `temp` (gồm `medical-ruby`, `pedagogical-mauve`, `canva-editorial`...) + 6 archetype bài tập mới tham khảo TopFolio (`https://topfolio.net/#mau`): `assignment-dossier`, `study-scrapbook`, `swiss-casestudy`, `academic-bento`, `editorial-magazine`, `academic-print-cv`.
- **Bảo toàn R1 & Quy tắc hiển thị**: Giữ `docxUrl`/`videoUrl` tách biệt trong Projects (About `introVideoUrl` chỉ giữ trong schema, không render; Contact footer không có bảng kê khai AI, `Conclusion.aiTools` tùy chọn), Conclusion 8 bố cục + `bulletShape`, bài tập không ảnh tràn 100%, About `mediaPosition`/`showAvatar`, Skills width/height/columns/align, đồng bộ Canvas–Inspector và lịch sử 5 snapshot IndexedDB cô lập.

### Ranh giới sở hữu v2 (Agents 1–5) & Tiêu chuẩn nghiệm thu
- **Agent 1**: `beta/core/types.ts`, `beta/core/catalog.ts`, `beta/ARCHITECTURE_AND_TOPFOLIO.md` (không sửa Zustand store).
- **Agent 2**: `beta/templates/**/*`, `beta/effects/**/*` (không sửa `src/templates/` hay `src/components/visual-primitives/`).
- **Agent 3**: `beta/core/store.ts`, `beta/core/storage.ts`, `beta/studio/**/*`, `beta/routes/**/*`, `src/app/beta/**`.
- **Agent 4**: `beta/core/docx-adapter.ts` (gọi `/api/docx-ingest` & `/api/ai/summarize` read-only, không ghi `data/portfolios/` hay `public/uploads/`).
- **Agent 5**: `beta/core/export-v2.ts`, `beta/tests/**/*`, `beta/playwright.config.ts` (`npm.cmd run test:e2e:beta`).
- **Definition of Done (Stage 12)**:
  - `npx.cmd tsc --noEmit` (`npm.cmd run typecheck`) pass 0 lỗi; build cô lập pass không ghi đè `.next` đang chạy.
  - `npm.cmd run test:e2e:beta` pass 100% trên desktop & mobile (`390×844`, 0px tràn ngang) và `npm.cmd run test:e2e` pass hồi quy bản chính.
  - Kiểm tra hash/diff 1.645 tệp baseline (`data/`, `public/`, `references/`) và nhánh `main` xác nhận 0 thay đổi ngoài phạm vi R3.
