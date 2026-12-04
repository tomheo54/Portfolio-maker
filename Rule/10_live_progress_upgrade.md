# Live Progress — AI Portfolio Factory & Portfolio v2 (`portfolio-v2` / `beta/`)

**Cập nhật:** 03/12/2026 (Asia/Bangkok)  
**Mục tiêu:** checkpoint đầy đủ để agent tiếp theo tiếp tục nếu phiên bị gián đoạn. Đọc file này trước, sau đó đối chiếu [checklist](07_master_task_checklist.md), [handover](08_b_n_giao_c_ng_vi_c_cho_ai_handover.md) và `beta/ARCHITECTURE_AND_TOPFOLIO.md`.

## Trạng thái hiện tại

- **Bản chính (`main`, Giai đoạn 8–11 — ĐÃ ĐÓNG BĂNG THEO R3):** Toàn bộ tính năng mở rộng Studio, dàn trang full-width không có ảnh, hoán đổi ảnh/chữ About, chỉnh width/height Skills, bảo toàn bố cục khi nhập DOCX, sửa lỗi TOC cuộn quá trớn và typecheck 100% đã hoàn tất và giữ nguyên trạng.
- **Portfolio v2 (`portfolio-v2` / `beta/`, Giai đoạn 12 — ĐANG TRIỂN KHAI):** Đã hoàn tất **M1** (`portfolio-v2` + `beta/core/` + `src/app/beta/*`), **M2** (`beta/effects/`), **M3** (`beta/templates/` 25 mẫu = `19 temp + 6` TopFolio), **M4** (`beta/studio/`, `beta/routes/`, `beta/ARCHITECTURE_AND_TOPFOLIO.md`, tăng cường bảo mật XSS `beta/core/export-v2.ts`); đang hoàn tất **M5** (đồng bộ `Rule/`) và **E2E** (`beta/tests/`, 66 test cases (8 smoke + 58 Tiers 1–4)), chuẩn bị **Final Gate**.

## Đã tích hợp

- **Local/public:** local `/` là AI Portfolio Factory; public build trên Netlify `/` render portfolio ngay tại URL gốc, slug cũ vẫn hoạt động. Public mode ẩn/chặn Studio, Batch và các API tạo/chỉnh sửa riêng; giữ `/api/export` cho tải ZIP.
- **DOCX/Batch:** một DOCX có thể có nhiều bài và người dùng chọn từng bài; nhiều DOCX được xử lý thành portfolio tách theo file, mỗi file cũng hỗ trợ nhiều bài. Có đếm bài/ảnh nhận diện, lọc/chọn, folder/CSV, trạng thái/retry theo tác vụ và resume sau refresh.
- **Tách nhánh nhập DOCX (Giai đoạn 10):** Batch và Studio đều có hai luồng tách biệt: nhiều DOCX, mỗi file chọn đúng một bài (thêm/xóa file để đổi số bài); hoặc một DOCX, quét rồi chọn nhiều bài từ cùng tài liệu. CSV Batch mặc định dùng cột không dấu `tenfile,hoten,chucdanh,email`; các cột tiếng Anh cũ vẫn được chấp nhận.
- **Studio:** lưu nhiều draft/history/undo-redo trong IndexedDB, tự khôi phục sau refresh, có backup/restore và importer ZIP. Lỗi quota lưu nháp hiện trạng thái lỗi thực, không báo thành công nhầm.
- **Ảnh:** thư viện chung hỗ trợ file/folder/clipboard; ảnh ở bài này hiện trong thư viện của bài khác và chỉ được gắn khi người dùng chọn. Các vị trí ảnh vẫn là dữ liệu media riêng theo project.
- **ZIP:** manifest có version giữ dữ liệu nguồn và asset. Studio import ZIP mới thành draft; E2E đã import, sửa nội dung/ảnh, export lại rồi giả lập mở offline để xác minh CSS, ảnh, trang chi tiết và DOCX links. ZIP cũ thiếu manifest được báo rõ.
- **Điều phối & Git:** Rule Master, Agent 1–5, checklist, handover và prompt agent được đồng bộ. *(Lưu ý lịch sử: mốc 13/11 Giai đoạn 8 từng tạm ngắt remote, nhưng từ 15/11 Giai đoạn 11 `origin` đã được nối lại tới `https://github.com/tomheo54/Portfolio-maker`.)* Khi phát triển **Portfolio v2** trên nhánh `portfolio-v2`, **KHÔNG push hoặc sửa `main`**, **KHÔNG chạy `day-len-vercel.bat`**. File `das` được giữ nguyên.

## Xác minh lượt này

- `npm.cmd run typecheck`: pass sau khi sửa type trong E2E kiểm tra ảnh offline.
- Studio draft/Undo sau refresh và IndexedDB `QuotaExceededError`: **2/2 pass**.
- Thư viện ảnh được dùng chéo giữa hai bài, không tự gắn: **1/1 pass**.
- ZIP archive/import/edit/re-export/offline: **2/2 pass**.
- Batch/DOCX selection, nhiều file và recovery nằm trong bộ chạy cuối; Batch agent xác nhận thêm test per-file settings pass.
- Public routing policy: **2/2 pass** theo routing agent.
- `git diff --check`: không phát hiện whitespace error; Git có cảnh báo line-ending LF/CRLF trên các file được sửa.
- Port 3000 được giữ hoạt động, không build vào `.next` đang dùng. Test agent để lại các file portfolio/media do test sinh ra; không xóa vì chúng cần được chủ repo rà soát. Không sửa `das`.
- Bộ Playwright tập trung cuối lượt chạy liên tục: **11/11 pass**.
- Giai đoạn 9: **10/10** focused E2E pass (theme/ZIP parity, Conclusion/legacy fallback, Batch → Studio, effects/backgrounds, section colors).
- Giai đoạn 10: **4/4** focused E2E pass cho hai nhánh Batch/Studio (thêm/bớt file hoặc bài và quy tắc một bài/file); Batch → Studio được chạy lại **2/2 pass**.
- `npm.cmd run typecheck`: pass sau thay đổi Giai đoạn 10; production build cô lập `.next-validation-g9`: pass và thư mục build tạm đã được dọn. `.next` của server không bị ghi đè.
- Test ZIP round-trip đã được củng cố: fixture có hai ảnh để thực sự test đổi ảnh chính; bộ mô phỏng offline trả MIME `image/svg+xml` cho SVG. Test import/export ZIP pass.
- Agent 5 build hai bản sao nguồn mới nhất: `NETLIFY=true` pass; `PORTFOLIO_PUBLIC_ONLY=false` pass. Local server kiểm tra cuối `/`, `/studio`, `/batch` và slug mẫu lịch sử (nay sử dụng mẫu chuẩn `/portfolio-mau-hoan-chinh`) đều HTTP 200. Không dùng Netlify credentials hoặc deploy site.

## Kiểm tra ngoài repo còn lại

1. Khi người dùng deploy nhánh `main` lên Netlify, mở deployment preview:
   - `/` phải mở portfolio tại URL gốc;
   - `/portfolio-mau-hoan-chinh` (và các slug đã xuất) vẫn mở portfolio;
   - `/studio`, `/batch` và API riêng trả 404;
   - tải ZIP công khai vẫn hoạt động qua `/api/export`.
2. Remote `origin` hiện đã trỏ tới `https://github.com/tomheo54/Portfolio-maker` (nối lại từ Giai đoạn 11). Tuyệt đối không push nhánh `portfolio-v2` đè lên `main` hoặc chạy `day-len-vercel.bat` trong lúc phát triển `beta/`.

## Quy tắc khi tiếp tục

- **R3 — Bảo toàn tuyệt đối bản chính & bài đã xuất:** Khi làm việc trên `portfolio-v2` / `beta/`, **KHÔNG** chỉnh sửa nhánh `main`, `src/` (ngoài 4 wrapper 1-dòng `src/app/beta/**`), `data/portfolios/` (86 tệp), `public/uploads/` (1.526 tệp), `public/presets/`, `references/`, `tests/`. Lưu trữ trình duyệt v2 chỉ dùng `portfolio_v2_beta_*`.
- Giữ server người dùng trên cổng 3000; không stop/kill process đó, dùng `reuseExistingServer: true` trong Playwright (`beta/playwright.config.ts`).
- Không xóa `.next` hay chạy production build vào `.next` workspace khi server đang chạy. Dùng bản sao tạm/output riêng cho build public/local.
- Không sửa/xóa `das`, `.git`, lịch sử hoặc file test artifacts chưa rõ nguồn gốc. Không chạy `day-len-vercel.bat` hay push đè `main` từ nhánh `portfolio-v2`.
- Các test dùng file DOCX v1 có thể tạo portfolio JSON và media trong `data/portfolios` hoặc `public/uploads/docx-media`; bộ test v2 `beta/tests/` không được phép ghi vào `data/portfolios/` hay `public/uploads/`.
- File portfolio/media do bộ kiểm thử v1 sinh ở các lượt trước vẫn được giữ dưới dạng đã lưu/untracked để tránh xóa nhầm; rà các fixture `sampleassignments`, `studentone`, `studenttwo`, `lesson-*` trước khi đưa lên repo/deploy.
- Nếu thêm API, cập nhật `src/services/deployment/private-api-guard.ts` và `tests/public-mode-routing.spec.ts`.

## Agent ownership (Bản chính Read-Only trên `portfolio-v2` & Bản v2 `beta/`)

| Agent | Ranh giới sở hữu bản chính (`src/` — R3 Read-Only trên `portfolio-v2`) | Ranh giới sở hữu v2 (`beta/` trên `portfolio-v2`) | Tài liệu |
| --- | --- | --- | --- |
| 1 | `src/schema/*.ts`, versioned source manifest, contract dữ liệu | `beta/core/types.ts`, `beta/core/catalog.ts`, `beta/ARCHITECTURE_AND_TOPFOLIO.md` | `Rule/01_agent_1_template_extractor_schema_architect.md` |
| 2 | `src/engine/`, `src/templates/`, `src/components/visual-primitives/` (`AboutBlock`, `AvatarFrame`, `ProjectsShowcaseBlock`, `ContactBlock`) | `beta/templates/**/*`, `beta/effects/**/*` | `Rule/02_agent_2_modular_template_engine_visual_block_library.md` |
| 3 | `src/app/studio/`, `src/components/studio/`, `src/store/usePortfolioStore.ts`, `src/services/browser/` | `beta/core/store.ts`, `beta/core/storage.ts`, `beta/studio/**/*`, `beta/routes/**/*`, `src/app/beta/**` | `Rule/03_agent_3_visual_studio_builder_theme_customizer_ui.md` |
| 4 | `src/services/docx/`, `src/services/ai/` (`summarize-assignments.ts`, `image-generator.ts`), `src/app/api/`, `src/app/batch/` | `beta/core/docx-adapter.ts` (tiêu thụ API read-only) | `Rule/04_agent_4_ai_content_generator_vision_cloner_mass_production_engine.md` |
| 5 | `src/services/export/`, `src/services/deployment/`, `src/app/[portfolioSlug]/`, `tests/` | `beta/core/export-v2.ts`, `beta/tests/**/*`, `beta/playwright.config.ts` | `Rule/05_agent_5_publisher_static_exporter_automated_qa.md` |

---

## Giai đoạn 9 — Conclusion, style, Batch → Studio và effects (đã tích hợp)

Đọc shared chat: `https://chatgpt.com/s/cx_6af6b48bdbb08191b13da73b60bc558d`. Yêu cầu mới nhất yêu cầu:

- Conclusion có thể chỉnh mọi văn bản, chọn bố cục (mốc lịch sử Giai đoạn 9 là khoảng 6 bố cục, hiện tại `ConclusionSchema.layout` hỗ trợ 8 bố cục), kéo-thả/sắp xếp và đổi kích thước các ô.
- Màu/font/nền có thể tùy biến rộng; các màu/font ở cấp section phải thực sự áp dụng trên từng block, không chỉ đổi giá trị trong Inspector.
- Từ Batch có thể đưa portfolio đã tạo vào Studio chỉnh tiếp; thay đổi phải lưu draft và phục hồi sau refresh.
- Kiểm tra hiệu ứng và ảnh nền để khớp mục đích, preview, public rendering và ZIP.
- Thẻ “Thông tin liên hệ” About đã có quản lý các mục hiện có (ẩn/hiện, thêm mục icon, sửa, xóa) theo thay đổi từ cùng chat.

### Trạng thái hiện tại của Giai đoạn 9

- [x] Đọc shared chat và checkpoint live này; đọc checklist/handover.
- [x] Xác nhận Giai đoạn 8 đã có Batch job persistence/Studio draft library/ZIP importer; cần kiểm tra riêng luồng đưa **kết quả mới từ Batch** vào Studio, không xây lại hệ thống nháp.
- [x] Conclusion: các layout (mốc Giai đoạn 9 là 6 layout, hiện mở rộng thành 8 layout trong `ConclusionSchema.layout`), sửa văn bản/thẻ/link/ghi chú công cụ, kéo sắp xếp, chỉnh kích thước, màu/font/nền và giữ fallback portfolio cũ.
- [x] Tùy biến section: màu nền/thẻ/tiêu đề/nội dung và font tiêu đề/nội dung được áp dụng trong preview; Conclusion có màu theo vùng/thẻ và About hỗ trợ font cho tiêu đề/nội dung thẻ.
- [x] Batch → Studio: kết quả hợp lệ được lưu vào draft store hiện có trước khi mở Studio; test sửa sau refresh và báo lỗi dữ liệu/storage pass.
- [x] Effects/backgrounds: preset SVG theo cover/position; ZIP render preset và upload background cùng position/opacity/blur; hiệu ứng motion/tilt/parallax tôn trọng reduced-motion.
- [x] Xác minh: 10 focused E2E pass, typecheck và production build cô lập pass. Test parity so sánh màu theme/thank-you text với portfolio hiện tại để hỗ trợ tùy chỉnh.
- [ ] Ghi chú coverage: E2E section-style hiện chưa có fixture Experience; agent cũng ghi nhận Canva-cover Hero không có card surface để assert.
- [ ] Xác minh URL Netlify sau deployment preview.

## Giai đoạn 10 — Hai nhánh nhập DOCX (đã tích hợp)

- [x] Batch: nhánh nhiều file, mỗi file phải chọn đúng một bài; thêm file tăng số đầu vào, xóa file giảm số đầu vào.
- [x] Batch: nhánh một file, quét nhiều bài và chọn/bỏ chọn bài trước khi tạo portfolio; từ chối thêm file thứ hai ở nhánh này.
- [x] Studio DOCX wizard: nhiều DOCX chọn đúng một bài/file và có thể thêm/bỏ file; một DOCX quét và chọn nhiều bài.
- [x] Đổi các header CSV hiển thị mặc định sang `tenfile,hoten,chucdanh,email`; vẫn tương thích dữ liệu cũ với `filename,fullName,roleTitle,email`.
- [x] E2E hai nhánh Batch/Studio **4/4 pass**, Batch → Studio **2/2 pass**, typecheck và isolated production build pass.

---

## Giai đoạn 11 — Tinh chỉnh bố cục, Bổ sung tính năng Studio & Độ ổn định Vercel (Cập nhật 15/11/2026)

- [x] **Git Automation (.bat):** Cung cấp script tự động hóa đẩy git `day-len-vercel.bat` hỗ trợ commit & push nhanh lên `origin main` *(LƯU Ý R3: tuyệt đối không dùng cho `portfolio-v2`)*.
- [x] **Sửa độ lệch mục lục cuộn trang (TOC scroll-mt):** Căn chỉnh lại `scroll-mt-24 sm:scroll-mt-28` cho các khối Kỹ năng, Học vấn, Bài tập, giải quyết triệt để lỗi click mục lục bị nhảy/cuộn quá trớn.
- [x] **Tùy biến Thank You & Giảng viên hướng dẫn (Canva Editorial):** Bổ sung trường `instructorName` trong Contact/Profile schema, hiển thị linh hoạt ở footer giữa MSSV và Lớp. Cho phép chỉnh sửa nội dung khối Thank You.
- [x] **Dàn trang 100% full-width khi bài tập không có ảnh:**
  - Loại bỏ hoàn toàn khối đứt nét "Bài tập chưa có ảnh minh họa" trên giao diện bài tập chính (`ProjectsShowcaseBlock`) và file xuất ZIP/HTML.
  - Tự động đẩy phần nội dung chi tiết (Mục tiêu, Giải pháp, Kết quả...) mở rộng tràn trang đạt 100% (`lg:col-span-12 w-full`) trên tất cả các template (Canva, Grid, List, Bento, Case study, v.v.).
- [x] **Hero Headline & Sparkle Icon:** Tự động ẩn hoàn toàn khối eyebrow và icon lấp lánh khi người dùng xóa rỗng trường Headline, không còn hiển thị nhãn rác hay icon trống.
- [x] **Hoán đổi vị trí Ảnh / Chữ phần Giới thiệu (About Section):** Thêm trường `mediaPosition` (`left`, `right`, `top`, `bottom`) và nút bấm đảo nhanh ⇄ trong Studio Inspector tương tự mục Bài tập.
- [x] **DOCX Ingestion không phá vỡ bố cục (Non-destructive import):**
  - Cập nhật hàm `applyDocxSummaryToPortfolio`: giữ nguyên 100% layout hiện tại (templateId, theme palette, section variants, vị trí ảnh, thứ tự card, headline).
  - Tự động nạp thông tin người dùng hiện tại vào form wizard; các trường người dùng để trống sẽ giữ nguyên dữ liệu gốc, không ghi đè.
- [x] **Tùy chỉnh Width & Height thẻ Kỹ năng (Skills):**
  - Bổ sung bộ điều khiển kích thước thẻ trong Section Inspector: chọn nhanh %, kéo thanh slider px, nhập số px/%, chọn số cột (1-4) và căn lề (Trái/Giữa/Phải).
  - Đồng bộ hiển thị trực tiếp trên Studio Canvas, trang công khai và file xuất bản ZIP/HTML.
- [x] **Chuẩn hóa Typecheck & Deploy Vercel:** Khắc phục lỗi cú pháp JSON và các lỗi TypeScript trên `ProfileOwner` và `mediaPosition`. Kiểm tra `tsc --noEmit` đạt 0 lỗi (pass 100%), deploy thành công trên GitHub & Vercel.
- [x] **Tuân thủ quy tắc làm việc cho khách:** Tuyệt đối không chạy lệnh build đè hay restart dev server khi người dùng đang chạy sản phẩm phục vụ khách hàng.
- [x] **Tùy biến chân trang (Footer 2 dòng góc phải):** Bổ sung ô nhập độc lập cho Mã học phần (`courseCode`), Tên học phần (`courseName`) và Tên cơ sở/Trường (`institution`), loại bỏ lỗi ghi đè dữ liệu, đồng bộ sang web và bản xuất HTML.
- [x] **Bật/tắt ảnh mục About Me & Tự động mở rộng Full-width:** Bổ sung checkbox `Hiển thị ảnh ở phần giới thiệu` trong Studio Inspector; khi tắt hoặc không có ảnh, cột nội dung tiểu sử & thẻ highlights tự động dàn trải 100% chiều rộng không để lại khoảng trống.
- [x] **Thêm nhiều nút mở link / file DOCX cho bài tập:** Cho phép bổ sung không giới hạn các nút đính kèm (URL hoặc tải file DOCX) kèm tùy chỉnh tên nút riêng biệt; hiển thị đồng bộ trên thẻ bài tập, modal xem chi tiết và bản xuất HTML ZIP.
- [x] **Tùy chọn None cho hình dáng đầu dòng Kết quả & Điểm nhấn:** Bổ sung tùy chọn `None (Không có / Văn bản liền)` trong dropdown hình dáng bullet; cho phép nhập văn bản dài/đoạn văn liền mạch mà không bị ép dấu gạch ngang đầu dòng, hiển thị mượt mà trên thẻ bài tập, modal và bản xuất HTML.

---

## Giai đoạn 12 — Portfolio v2 (nhánh `portfolio-v2` & thư mục `beta/`)

- [x] **M1 (`portfolio-v2` & `beta/core/`):** Khởi tạo nhánh `portfolio-v2` từ `main` (`d3d3e92`), thin wrappers `src/app/beta/*`, alias `@beta/*`, Tailwind `./beta/**`, script `test:e2e:beta`, `beta/core/` (`types.ts`, `catalog.ts`, `storage.ts` cô lập `portfolio_v2_beta_*`, `store.ts`, `docx-adapter.ts`, `export-v2.ts`), `beta/playwright.config.ts`.
- [x] **M2 (`beta/effects/`):** Motion engine zero-dependency (`BetaMotionProvider`, `BlurFadeReveal`, `StaggerGroup`, `PageTransitionShell`, `HorizontalScrollStrip` `.hsw`, `motion-assets.ts` đồng bộ Web & ZIP offline, `prefers-reduced-motion`).
- [x] **M3 (`beta/templates/`):** Giữ trọn 19 mẫu `temp` qua `TempArchetypeBridge` + thêm 6 archetype bài tập lấy cảm hứng từ TopFolio (`assignment-dossier`, `study-scrapbook`, `swiss-casestudy`, `academic-bento`, `editorial-magazine`, `academic-print-cv`) = **25 mẫu** + `BetaTemplateMiniature` (`16/10`, `scale(0.4)`).
- [x] **M4 (`beta/studio/`, `beta/routes/`, `beta/ARCHITECTURE_AND_TOPFOLIO.md`):** Hoàn thiện `/beta`, `/beta/preview`, `/beta/create`, `/beta/studio`, đối chiếu TopFolio A1–A6 chuyên biệt cho bài tập cá nhân, bảo toàn 100% R1 + R3 và tăng cường XSS `beta/core/export-v2.ts`.
- [ ] **M5 (`Rule/` System Sync):** Đồng bộ chéo toàn bộ 11 file trong `Rule/` (`00`–`10` + header archive `cong_viec.md`) cho `portfolio-v2`/`beta/` và R3.
- [ ] **E2E & Final Gate:** Hoàn tất 66 test cases (8 smoke + 58 Tiers 1–4) trong `beta/tests/` (`npm.cmd run test:e2e:beta`), Tier 5 adversarial, `npx.cmd tsc --noEmit`, `next build` cô lập, hồi quy `tests/` bản chính và đối chiếu SHA256 1.645 tệp baseline.
