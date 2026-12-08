# Live Progress — AI Portfolio Factory Upgrade

**Cập nhật:** 15/11/2026 (Asia/Bangkok)  
**Mục tiêu:** checkpoint đầy đủ để agent tiếp theo tiếp tục nếu phiên bị gián đoạn. Đọc file này trước, sau đó đối chiếu [checklist](07_master_task_checklist.md) và [handover](08_b_n_giao_c_ng_vi_c_cho_ai_handover.md).

## Trạng thái hiện tại

Giai đoạn 8–11 đã tích hợp và kiểm tra cục bộ & triển khai GitHub/Vercel thành công. Toàn bộ tính năng mở rộng Studio, dàn trang full-width không có ảnh, hoán đổi ảnh/chữ About, chỉnh width/height Skills, bảo toàn bố cục khi nhập DOCX, sửa lỗi TOC cuộn quá trớn, và kiểm soát type-checking 100% đều đã hoàn tất và vận hành ổn định.

## Đã tích hợp

- **Local/public:** local `/` là AI Portfolio Factory; public build trên Netlify `/` render portfolio ngay tại URL gốc, slug cũ vẫn hoạt động. Public mode ẩn/chặn Studio, Batch và các API tạo/chỉnh sửa riêng; giữ `/api/export` cho tải ZIP.
- **DOCX/Batch:** một DOCX có thể có nhiều bài và người dùng chọn từng bài; nhiều DOCX được xử lý thành portfolio tách theo file, mỗi file cũng hỗ trợ nhiều bài. Có đếm bài/ảnh nhận diện, lọc/chọn, folder/CSV, trạng thái/retry theo tác vụ và resume sau refresh.
- **Tách nhánh nhập DOCX (Giai đoạn 10):** Batch và Studio đều có hai luồng tách biệt: nhiều DOCX, mỗi file chọn đúng một bài (thêm/xóa file để đổi số bài); hoặc một DOCX, quét rồi chọn nhiều bài từ cùng tài liệu. CSV Batch mặc định dùng cột không dấu `tenfile,hoten,chucdanh,email`; các cột tiếng Anh cũ vẫn được chấp nhận.
- **Studio:** lưu nhiều draft/history/undo-redo trong IndexedDB, tự khôi phục sau refresh, có backup/restore và importer ZIP. Lỗi quota lưu nháp hiện trạng thái lỗi thực, không báo thành công nhầm.
- **Ảnh:** thư viện chung hỗ trợ file/folder/clipboard; ảnh ở bài này hiện trong thư viện của bài khác và chỉ được gắn khi người dùng chọn. Các vị trí ảnh vẫn là dữ liệu media riêng theo project.
- **ZIP:** manifest có version giữ dữ liệu nguồn và asset. Studio import ZIP mới thành draft; E2E đã import, sửa nội dung/ảnh, export lại rồi giả lập mở offline để xác minh CSS, ảnh, trang chi tiết và DOCX links. ZIP cũ thiếu manifest được báo rõ.
- **Điều phối:** Rule Master, Agent 1–5, checklist, handover và prompt agent được đồng bộ. `origin` đã gỡ theo yêu cầu; `.git`/lịch sử được giữ. Không push, không gắn remote mới. File `das` được giữ nguyên.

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
- Agent 5 build hai bản sao nguồn mới nhất: `NETLIFY=true` pass; `PORTFOLIO_PUBLIC_ONLY=false` pass. Local server kiểm tra cuối `/`, `/studio`, `/batch`, `/nguyenngocdiepportfolio` đều HTTP 200. Không dùng Netlify credentials hoặc deploy site.

## Kiểm tra ngoài repo còn lại

1. Khi người dùng deploy branch hiện tại lên Netlify, mở deployment preview:
   - `/` phải mở portfolio tại URL gốc;
   - `/nguyenngocdiepportfolio` vẫn mở portfolio;
   - `/studio`, `/batch` và API riêng trả 404;
   - tải ZIP công khai vẫn hoạt động qua `/api/export`.
2. Nếu cần sửa Netlify deploy, dùng repo mới do người dùng cung cấp sau này; workspace hiện không còn remote `origin`.

## Quy tắc khi tiếp tục

- Giữ server người dùng trên cổng 3000; không stop/kill process đó.
- Không chạy production build vào `.next` workspace. Dùng bản sao tạm/output riêng cho build public/local.
- Không sửa/xóa `das`, `.git`, lịch sử hoặc file test artifacts chưa rõ nguồn gốc. Không push hoặc thêm remote mới nếu chưa có repo đích.
- Các test dùng file DOCX có thể tạo portfolio JSON và media trong `data/portfolios` hoặc `public/uploads/docx-media`; rà trạng thái Git trước khi dọn.
- File portfolio/media do bộ kiểm thử sinh ở lượt này vẫn được giữ dưới dạng untracked để tránh xóa nhầm; rà các fixture `sampleassignments`, `studentone`, `studenttwo`, `lesson-*` trước khi đưa lên repo/deploy.
- Nếu thêm API, cập nhật `src/services/deployment/private-api-guard.ts` và `tests/public-mode-routing.spec.ts`.

## Agent ownership

| Agent | Ranh giới sở hữu | Tài liệu |
| --- | --- | --- |
| 1 | Schema, versioned source manifest, contract dữ liệu | `Rule/01_agent_1_template_extractor_schema_architect.md` |
| 2 | Template engine, block, layout renderer | `Rule/02_agent_2_modular_template_engine_visual_block_library.md` |
| 3 | Studio, local drafts/history, customization, image library | `Rule/03_agent_3_visual_studio_builder_theme_customizer_ui.md` |
| 4 | DOCX parsing/assignment selection, AI, Batch job matching/retry | `Rule/04_agent_4_ai_content_generator_vision_cloner_mass_production_engine.md` |
| 5 | Deployment routing, ZIP export/import, production QA | `Rule/05_agent_5_publisher_static_exporter_automated_qa.md` |

---

## Giai đoạn 9 — Conclusion, style, Batch → Studio và effects (đã tích hợp)

Đọc shared chat: `https://chatgpt.com/s/cx_6af6b48bdbb08191b13da73b60bc558d`. Yêu cầu mới nhất yêu cầu:

- Conclusion có thể chỉnh mọi văn bản, chọn khoảng 6 bố cục, kéo-thả/sắp xếp và đổi kích thước các ô.
- Màu/font/nền có thể tùy biến rộng; các màu/font ở cấp section phải thực sự áp dụng trên từng block, không chỉ đổi giá trị trong Inspector.
- Từ Batch có thể đưa portfolio đã tạo vào Studio chỉnh tiếp; thay đổi phải lưu draft và phục hồi sau refresh.
- Kiểm tra hiệu ứng và ảnh nền để khớp mục đích, preview, public rendering và ZIP.
- Thẻ “Thông tin liên hệ” About đã có quản lý các mục hiện có (ẩn/hiện, thêm mục icon, sửa, xóa) theo thay đổi từ cùng chat.

### Trạng thái hiện tại của Giai đoạn 9

- [x] Đọc shared chat và checkpoint live này; đọc checklist/handover.
- [x] Xác nhận Giai đoạn 8 đã có Batch job persistence/Studio draft library/ZIP importer; cần kiểm tra riêng luồng đưa **kết quả mới từ Batch** vào Studio, không xây lại hệ thống nháp.
- [x] Conclusion: sáu layout, sửa văn bản/thẻ/link/ghi chú công cụ, kéo sắp xếp, chỉnh kích thước, màu/font/nền và giữ fallback portfolio cũ.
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

- [x] **Git Automation (.bat):** Cung cấp script tự động hóa đẩy git `push_to_git.bat` hỗ trợ commit & push nhanh, hiển thị thông báo tiếng Việt không dấu chuẩn xác trên console Windows.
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

## Giai đoạn 12 — Nâng cấp 11 template v1 trên nhánh main

- [x] Thêm sáu template học thuật (`assignment-dossier`, `study-scrapbook`, `swiss-casestudy`, `academic-bento`, `editorial-magazine`, `academic-print-cv`) và năm template tham khảo (`folio-flow`, `studio-atelier`, `contour-telemetry`, `cyber-lanyard`, `kinetic-gallery`) vào schema, theme presets, Studio selector và renderer.
- [x] Dùng `TemplateShell` hiện có cho sáu template học thuật; tích hợp năm renderer riêng cho các template tham khảo, đồng thời giữ sanitization URL.
- [x] Ẩn bảng kê khai công cụ AI và video giới thiệu bản thân khỏi portfolio công khai và HTML/ZIP export. Giữ các trường dữ liệu cũ để tương thích, không xóa dữ liệu nguồn; giữ project links và closing note.
- [x] E2E xác minh chuyển đổi đủ 11 template trên desktop/mobile, không tràn ngang mobile; xác minh export của cả 11 template không xuất nội dung AI/video và vẫn giữ closing note.
- [x] Tạo khác biệt thị giác thực sự cho sáu template học thuật: dossier có nhấn viền hồ sơ, scrapbook có khung ảnh giấy, Swiss dùng typography in hoa, Bento bo góc card, Editorial tăng cỡ tiêu đề, Print CV có kiểu in sạch; motion hover tôn trọng `prefers-reduced-motion`.
- [x] Đặt Contour Telemetry ở trạng thái aura tắt mặc định để nút bắt đầu là **SHOW AURA**; giữ background theo `getBackdropStyle` thay vì để CSS ghi đè texture inline.
- [x] Xác minh: focused Playwright **4/4 pass** (chuyển đủ 11 template desktop/mobile, kiểm tra style học thuật, aura và export), `npm.cmd run typecheck` và `git diff --check` pass. Screenshot Studio xác nhận Dossier hiển thị đúng. Build cô lập đã pass ở lượt trước; chưa commit hoặc deploy.
- [x] Hoàn thiện responsive/motion QA và review: 20 screenshot ở 375/768/1024/1440px đã được kiểm tra trực quan; catalog E2E cuối **9/9 pass**, gồm keyboard controls/menu, reduced-motion và export; `npm.cmd run typecheck` pass; `git diff --check` pass (chỉ cảnh báo line ending LF/CRLF trên `data/portfolios/portfolio-mau-hoan-chinh.json`). Review toàn bộ diff Task 1–4 **APPROVED**, không có lỗi Critical/Important mới. Ghi chú nhỏ có sẵn từ trước: heading Contour Telemetry rộng hơn box 18px theo `scrollWidth` ở 1440px; ảnh kiểm tra không thấy bị cắt hoặc chạm media, nhưng nội dung dài/font/zoom khác có thể làm lộ lỗi. Chưa chạy lint hoặc production build ở lượt xác minh cuối; chưa commit, push hay deploy.

## Giai đoạn 13 — Motion UX cho Factory, Batch, Studio và Portfolio (đã triển khai; preview đã khôi phục)

- [x] Xác nhận phạm vi với người dùng: toàn bộ UX/UI hiện có — Factory, Batch, Studio, preview/trang công khai, trang chi tiết dự án và đăng nhập.
- [x] Chọn hướng tích hợp hybrid: Motion.dev cho các trạng thái tương tác cần thiết; giữ Server Components, giới hạn client boundary và giữ CSS/vanilla behavior cho ZIP offline.
- [x] Thiết kế và implementation plan được người dùng duyệt; chọn thực hiện tự động theo từng lát.
- [x] Xác minh tài liệu Motion.dev chính thức: React tối thiểu 18.2; hỗ trợ App Router; dùng `motion` và `motion/react`; `LazyMotion` + `m` + `domAnimation` để giới hạn tải. `MotionConfig reducedMotion="user"` vẫn để opacity/color chạy, nên cần `useReducedMotion` cho các hiệu ứng đó.
- [x] Cài `motion` (`^15.0.1`) vào dependencies; giữ React 18.3.1, Next.js 14.2.35 và Tailwind CSS 3 hiện có.
- [x] Thêm `MotionPreferenceProvider` dùng `LazyMotion` + `domAnimation` tải bất đồng bộ, `MotionConfig reducedMotion="user"` và `m` components.
- [x] Thêm entrance motion mức nhẹ cho nội dung Factory và card đăng nhập; giữ `StudioLoginForm` không đổi để không ảnh hưởng autofocus/mật khẩu.
- [x] Test `motion-experience.spec.ts` cho Factory/login: **1/1 pass** trên server test cô lập `127.0.0.1:3221`; heading/link hiển thị dưới reduced motion và trường password vẫn autofocus.
- [x] `npm.cmd run typecheck`: pass sau lát nền tảng và Factory/login.
- [x] Kế hoạch: `docs/superpowers/plans/2026-12-06-motion-ux-upgrade.md`.
- [x] Tài liệu thiết kế: `docs/superpowers/specs/2026-12-06-motion-ux-upgrade-design.md`.
- [x] Cập nhật handover sau từng lát đã kiểm chứng, ghi test thật, caveat và bước tiếp theo để agent khác tiếp tục.
- [x] Task 1 hoàn tất: provider + async feature loading, Factory/login entry motion, test tập trung và typecheck đều pass.
- [x] Batch: thêm motion giới hạn cho badge trạng thái theo key ổn định của file; rút thời lượng về 0 và bỏ trạng thái ban đầu ẩn khi reduced motion bật. Không sửa upload, parsing, retry logic hay nội dung xuất.
- [x] Batch status test: mock lỗi tạo portfolio, xác nhận `pending → processing → failed`, nút “Chạy lại” còn dùng được và reduced motion giữ badge hiển thị; focused test **1/1 pass**.
- [x] `npm.cmd run typecheck`: pass sau lát Batch.
- [x] Studio: thêm entrance Motion cho dialog Bản nháp; dùng reduced-motion để mở ngay không chạy opacity/translate.
- [x] Studio keyboard test: dialog đưa focus vào nút đóng, đóng bằng Enter trả focus về nút gọi; under reduced motion panel có opacity 1/transform none. Test trước implementation phát hiện focus ban đầu không được đưa vào modal; sau sửa **1/1 pass**.
- [x] Batch → Studio editing regression: **2/2 pass**; xác nhận draft, template, mở Studio và chỉnh sửa sau refresh vẫn hoạt động. `npm.cmd run typecheck`: pass.
- [x] Portfolio React: thêm entrance Motion cho modal chi tiết dự án dùng chung; giữ `presentation="page"` nguyên trạng, không sửa CSS reveal/IntersectionObserver của template và không đưa Motion vào runtime ZIP.
- [x] Project-detail regression: mở dialog bằng bàn phím, nội dung hiện đủ và reduced motion trả panel về opacity 1/transform none; pre-implementation test fail ở marker còn thiếu, sau đổi **1/1 pass**. `npm.cmd run typecheck`: pass.
- [x] Final Playwright Motion/template/Studio suites: **16/16 pass**, gồm touch/tablet preview, reduced-motion, thao tác bằng keyboard và kiểm tra export không lộ AI/video.
- [x] `npm.cmd run typecheck`: pass. `git diff --check`: pass; chỉ còn cảnh báo line ending LF/CRLF có sẵn ở `data/portfolios/portfolio-mau-hoan-chinh.json`.
- [x] Responsive smoke check ở 375/768/1024/1440px cho `/`, `/batch`, `/studio?new=1`, `/login`: `scrollWidth` bằng `clientWidth` tại từng viewport. Login password vẫn autofocus. Không thấy console error trên Factory/login/Batch.
- [x] Lint đã được thử nhưng không chạy non-interactive: `npm.cmd run lint` mở trình cấu hình ESLint lần đầu; không tạo config ngoài phạm vi.
- [x] Điều tra preview: PID 27216 thuộc cây `next dev --port 3220`, không phải `next start`; vì vậy thiếu `.next/BUILD_ID` là bình thường trong dev. Route portfolio mẫu từng trả 404 sau khi nhiều Next server cùng dùng `.next`; đây là nguyên nhân khả dĩ, chưa xác định chính xác tiến trình nào ghi đè manifest.
- [x] Build production cô lập từ source hiện tại pass và dynamic portfolio route trả đúng nội dung. Không dùng production output làm preview local vì production auth guard chuyển Factory/Studio/Batch sang trang đăng nhập; giữ nguyên hành vi local bằng cách khôi phục chế độ dev.
- [x] Khôi phục preview sau khi người dùng đồng ý: dừng đúng tiến trình preview cũ, giữ output trước đó làm bản dự phòng trong lúc xác minh, khởi động lại `next dev` trên cổng 3220. PID hiện tại: **16468**.
- [x] Smoke test HTTP và trình duyệt: `/`, `/studio?new=1`, `/batch`, `/login`, `/portfolio-mau-hoan-chinh` đều trả **200** với nội dung route mong đợi; ảnh chụp Factory và Studio xác nhận trang render thực tế. Không dừng hoặc thay đổi server cổng 3000.
- [x] Dọn bản sao build và các thư mục output dự phòng sau khi xác minh; cổng 3221/3222 được giải phóng.
- [x] Chưa commit, push hoặc deploy.

## Phản hồi về hiệu ứng UX/UI template

- Người dùng xem preview live và phản hồi rằng template vẫn chưa có cải thiện thị giác đáng kể. Nhận xét này chính xác: thay đổi checkbox nhóm AI là chức năng, còn phạm vi Motion đã duyệt trước đó chủ ý không redesign bố cục/nhận diện template.
- Trên portfolio `portfolio-mau-hoan-chinh`, nút `SHOW AURA` cho thấy hiệu ứng chính của Contour Telemetry đang tắt mặc định. Đã bật aura mặc định, thêm nhịp thở chậm và orbit nét đứt quanh ảnh; giữ nút tắt và tắt animation theo `prefers-reduced-motion`. Thay đổi này thay thế quyết định cũ “aura off mặc định” ở Giai đoạn 12.
- Sửa các điểm phụ thuộc Skills visibility: bộ đếm trong Contour Telemetry và danh sách TOP SKILLS ở mặt sau thẻ Cyber Lanyard chỉ dùng nhóm đang hiển thị. ZIP vẫn loại nhóm ẩn khỏi HTML render.
- Xác minh sau lát này: focused Playwright **4/4 pass** (toggle Studio, Cyber hero, aura/reduced-motion, ZIP); `npm.cmd run typecheck` pass; `git diff --check` không có lỗi whitespace mới (chỉ cảnh báo line ending LF/CRLF có sẵn ở portfolio mẫu). Preview công khai local hiển thị `HIDE AURA` cùng orbit quanh ảnh.
- **Chưa hoàn tất redesign template tổng thể.** Bước tiếp theo là nâng cấp rõ rệt layout, hierarchy, motion và responsive của các template theo từng lát; rà desktop/tablet/mobile, giữ Studio editing/public/ZIP parity, và lấy website tham khảo làm nguồn cảm hứng chứ không sao chép nguyên xi thương hiệu hay thiết kế có bản quyền.

---

## Giai đoạn 14 — Redesign toàn diện 11 portfolio templates (handover 06/12/2026)

### Lượt hoàn tất: FolioFlow reference-led redesign (06/12/2026)

- Đã tái cấu trúc `src/templates/archetypes/FolioFlowTemplate.tsx` theo art direction của `refs/ref-01/`: stage hero cobalt, typography serif lớn, lưới 12.5vw, surface cream xen kẽ, chapter counter, TOC, ticker, project spread và closing CTA.
- Giữ toàn bộ hợp đồng hiện có: `PortfolioDocument`, `ArchetypeTemplateProps`, callbacks hình ảnh/Studio, section IDs, URL sanitization, modal `AssignmentDetailModal`, `BackgroundIllustrationLayer`, `DecorationLayer`, `VisualEffectsLayer`, `AvatarFrame` và `MediaFrame`.
- Thêm primitive motion dùng Motion provider hiện có tại `src/components/motion/PortfolioMotionPrimitives.tsx`: reveal/stagger/stagger-item, easing `[0.22,1,0.36,1]`, `whileInView` once/amount 0.2 và reduced-motion immediate.
- Hero desktop đặt stage tối thiểu 1172px và h1 216px. `FolioFlowScrollStage.tsx` hoàn thiện sân khấu ghim `#tun`: sáu thẻ 3D 704×350px chỉ còn nội dung chữ, không thumbnail/CTA/modal; counter tới `06 / 06`, pha process chuyển sang cream/cobalt; mobile dùng bố cục tĩnh không sticky.
- Các spread `#project-01`…`#project-06` giữ ảnh 4:3 ở 660×495px desktop, `MediaFrame` và nút mở modal chi tiết; `#contact` hoàn tất phần reflection, CTA và footer. Header giữ nav FolioFlow với nhãn gọn, bố cục trái/tên — giữa/link — phải/điều khiển; ẩn TOC nổi chung để tránh nav trùng ở Studio preview/public page, drawer mục lục vẫn hoạt động.
- Sửa hydration mismatch do CSS nằm trong text child của `<style>` bằng `style jsx global`; thêm hồi quy đảm bảo public FolioFlow hydrate không có text mismatch.
- Tài liệu kế hoạch: `docs/superpowers/plans/2026-12-06-folioflow-ref-01-redesign.md`.
- Kết quả kiểm chứng cuối: `npx.cmd playwright test tests/v1-template-design.spec.ts tests/motion-experience.spec.ts tests/public-portfolio-mobile-overflow.spec.ts` **15/15 pass**; `npx.cmd tsc --noEmit` exit 0; `git diff --check` exit 0 (chỉ cảnh báo line ending LF/CRLF có sẵn).
- Runtime preview: desktop 1440×900 xác nhận stage sticky ở `top: 0`, counter `06 / 06`, process palette cream/cobalt, media spread 660×495px, header nav còn hiện và được tách khỏi brand/control, TOC chung bị ẩn; archive không có ảnh/nút chi tiết, action vẫn có ở spread. Mobile 390×844 dùng fallback tĩnh, không có tràn ngang. Font Cormorant Garamond và Plus Jakarta Sans đã được xác nhận trong `src/app/layout.tsx`.
- Chưa chạy production build theo ranh giới không ghi `.next` đang dùng; chưa commit/push/merge/deploy.
- Bước tiếp theo: nâng Contour Telemetry, ưu tiên sửa potential 18px heading/media overlap đã ghi trong baseline trước khi tiếp tục hai template reference còn lại.

### FolioFlow — Lượt 1/2 Hero, About & Skills (08/12/2026)

- Đọc `AGENTS.md`, checklist/handover, `refs/ref-01/spec.md`, `refs/ref-01/interaction-data.json` và chỉ ba ảnh được chỉ định. Interaction crawler ghi 240 probe, 0 thành công do `ReferenceError: __name is not defined`; không suy luận hành vi tương tác từ artifact này.
- Đã thay phần Hero bằng headline Cormorant display, eyebrow, portrait và orbit field bố trí theo flow; không đặt chữ/ảnh tuyệt đối đè nội dung. About dùng `AvatarFrame`, biography, mục tiêu học tập/portfolio và metadata theo hàng hairline. Skills dùng danh sách category/skill phân cột, không dùng card trắng/xám bo góc đại trà.
- Giữ custom chrome hiện có, màu #0042AF/#FEF1D0, grid/grain, marquee, ticker, góc chữ thập, rhythm control, drawer mục lục, CTA cấu hình được và anchor scroll helper dò scroll container. Giữ schema props, anchors, Studio selection/callbacks, visuals, modal và phần Projects/Education/Contact hiện tại.
- `src/app/layout.tsx` đã nạp Cormorant Garamond (400–700, normal/italic) và Plus Jakarta Sans (400–700) với subsets `latin` + `vietnamese`; không cần chỉnh font config.
- Xác minh: `npm.cmd run typecheck` pass (exit 0). Không chạy Playwright/build theo yêu cầu; chưa có kiểm tra runtime trực quan. Không sửa `data/portfolios/`.
- File product sửa: `src/templates/archetypes/FolioFlowTemplate.tsx`. Handover: `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md`.
- Bước tiếp theo của template: Lượt 2/2 — hoàn thiện Projects, Education, Contact theo reference; giữ nguyên anchors và hành vi chi tiết dự án.

### FolioFlow — Lượt 2/2 hoàn tất (08/12/2026)

- Đã xem toàn bộ ảnh `refs/ref-01/`: `view_00`–`view_23`, `mobile_01`–`mobile_02` và ba interaction baseline. Không đọc thêm ảnh khác.
- Giữ sticky scroll archive/process stage, project spreads xen kẽ `MediaFrame`, mở `AssignmentDetailModal`; archive giữ nội dung text-only, không thêm filter không thấy trong reference.
- Education/Experience dùng hàng timeline, tự ẩn section và TOC khi `items` rỗng.
- Contact theo trang kết: headline lớn, CTA email/social, footer ba cột và thông tin học phần; không có CTA đặt lịch.
- Scroll dùng nearest `overflow-y: auto/scroll`, fallback window; MotionPreferenceProvider và reduced-motion giữ nguyên, mobile 390px dùng stage tĩnh. Chưa nghiệm thu bằng runtime/browser.
- `npm.cmd run typecheck` pass (exit 0). Không chạy Playwright/chụp ảnh hoặc build; không sửa `data/portfolios/`.
- File product sửa: `src/templates/archetypes/FolioFlowTemplate.tsx`; checkpoint tóm tắt: `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md`.

### FolioFlow — Reference parity & click-to-edit follow-up (08/12/2026)

- Trực tiếp tải HTML trang reference bằng URL người dùng; WebFetch trả 403. Xác nhận keyframes hero/font/colors từ CSS và đối chiếu ảnh extractor.
- Sửa hero stage 130vh, fit headline theo chiều dài, đọc layout inversion từ Inspector variant, grid/noise layer z-order, project headline hierarchy và Contact cream close.
- Sửa section navigation: anchor DOM quyết định section được chọn, xử lý project sub-anchors, drawer selection dùng `data-ff-section-idx`; thêm `data-section-index` cho iframe click-to-select.
- Thêm inline click-to-edit cho heading/summary chính, thông tin hero/About/Skills/projects/education/experience/contact; update dùng store hiện có, undo/autosave giữ nguyên. Inline headline vẫn có semantic heading role.
- Kiểm tra: `npm.cmd run typecheck` pass; focused Playwright FolioFlow **5/5 pass**: layout swap + modal, click edit/Undo + TOC/contact, sample composition, mobile 390, archive sticky public preview. Server port 3000 dùng lại; không build/restart.
- Files sửa: `src/templates/archetypes/FolioFlowTemplate.tsx`, `tests/v1-template-design.spec.ts`, handover. Không sửa `data/portfolios/`.
- Caveat: chưa browser-test từng trường contenteditable và mọi long-content state; không dùng ảnh full-page.

---

### Phạm vi và phê duyệt

- Người dùng yêu cầu làm lại toàn diện template vì kết quả trước vẫn trông generic và chưa đủ hiệu ứng/bố cục.
- Người dùng đã xác nhận và duyệt phạm vi: **cả 11 portfolio templates và shared visual blocks cần thiết**; giữ nguyên Factory, Batch và Studio application shell. Studio editing vẫn phải hoạt động.
- Chọn hướng thiết kế riêng từng template, không dùng một skin chung và không sao chép nguyên xi thương hiệu, ảnh, nội dung hay bố cục đặc trưng của reference.
- Giữ nguyên schema/data contract, dữ liệu portfolio, section IDs/anchors, text/image callbacks, URL sanitization, public/ZIP parity, và việc ẩn bảng kê khai AI/video intro.
- Bảo toàn yêu cầu từ các lượt trước: tools/skills vẫn reorder/delete được trong Studio, visibility controls vẫn hoạt động, public/ZIP không lộ AI-tool inventory hay intro video; không thêm lại thư viện animation.
- Giữ Next.js 14.2, React 18, Tailwind CSS 3; không thêm dependency animation; tôn trọng keyboard/touch và `prefers-reduced-motion`.

### Tiến độ chính xác

- [x] Baseline audit đủ 11 template và trang public sample; report:
  [task-R1-report.md](../.superpowers/sdd/plan/task-R1-report.md).
- [x] Focused baseline Playwright:
  `npm.cmd run test:e2e -- tests/template-catalog.spec.ts tests/v1-template-design.spec.ts`
  — **12 passed**, exit code 0.
- [x] `npm.cmd run typecheck` — `tsc --noEmit`, exit code 0.
- [x] Tạo custom agent dùng lại:
  `.github/agents/portfolio-template-redesign.agent.md`.
- [ ] Art direction per-template.
- [ ] Implementation/review 5 reference-led và 6 academic templates.
- [ ] Re-test Studio, public, ZIP, responsive, missing media và long Vietnamese content.
- **Quan trọng:** redesign mới chưa có thay đổi product code. Worktree chứa thay đổi từ các giai đoạn trước; không gán nhầm chúng là thay đổi của lượt này.

### Kết quả audit trực quan

| Template | Đặc trưng đang có | Hướng cần xem lại |
|---|---|---|
| Assignment Dossier | Grid giấy, hero bất đối xứng, badge hồ sơ, viền trái card dự án | Chuyển cue dossier trang trí thành cấu trúc hồ sơ/case-file rõ ràng hơn |
| Study Scrapbook | Nền chấm, hero căn giữa, portrait lệch, viền ảnh trắng | Giữ tính scrapbook; kiểm tra sâu section dự án và fallback media |
| Swiss Case Study | Bố cục có rule, tiêu đề lớn uppercase, portrait panel, project cards vuông | Giữ grid Swiss; một số link nav nằm trong dải scroll ngang |
| Academic Bento | Hero chia module và bề mặt card bo góc | Tăng khác biệt ở các section sau Hero, không chỉ ở card treatment |
| Editorial Magazine | Hero editorial lệch trục, serif lớn, portrait và rule | Phát triển hierarchy dạng editorial xuyên suốt trang |
| Academic Print CV | Metadata học thuật, section có rule, panel nghiên cứu, print CSS | Giữ tính CV/print; kiểm tra output theo trang dài và thiếu media |
| FolioFlow | Narrative theo chapter, progress `01/06`, toggle rhythm, TOC và case-study dialog | Đã có nhận diện/motion riêng; tinh chỉnh theo audit thay vì viết lại máy móc |
| Studio Atelier | Atelier/archive nền tối, rule vàng, oval portrait, category filter, project dialog | Giữ tính gallery/editorial, không biến thành shared card grid |
| Contour Telemetry | Topographic map, HUD/stat cards, portrait trung tâm, aura/orbit | **Lỗi nhìn thấy rõ ở 1440:** portrait/card đè lên headline, làm chữ bị che/cụt; sửa đây là ưu tiên |
| Cyber Lanyard | Pass/lanyard hero, data labels, dock nav, pass flip, capability tabs/filter | Giữ tương tác pass/cyber, nhưng tránh chỉ dựa vào glow/tilt |
| Kinetic Gallery | Exhibition index, số thứ tự, exhibit plate, archive labels, gallery | Giữ curatorial narrative và gallery framing |

### Cross-template findings và caveat

- Năm renderer reference đã khác nhau thật về composition và interaction; không nên hiểu audit là yêu cầu viết lại tất cả từ đầu.
- Sáu academic templates cũng có hero khác nhau; phần lặp nằm chủ yếu ở `TemplateShell`, shared section blocks, nav và project behavior. Đây là trọng tâm để nâng cấp trải nghiệm toàn trang.
- `src/templates/archetypes/` có 5 renderer riêng cho reference. Sáu academic template **không có file renderer độc lập**: chúng đi qua `TemplateShell.tsx`, các branch trong `HeroBlock.tsx`, `archetypeStyles.ts` và shared blocks.
- Test hiện có kiểm tra fallback hero image nhưng chưa có fixture missing/replaced project media; bổ sung coverage này khi thiết kế lại khu vực ảnh.
- Audit có screenshot ở 1440 cho public sample và cả 11 lựa chọn Studio. Chưa có full-canvas screenshot 375px vì chế độ đó không có preview iframe để resize; Playwright vẫn kiểm tra responsive ở 375/768/1024/1440.
- Không chạy lint hoặc production build trong baseline. E2E lần đầu chạy sai working directory (`No tests found`); sau khi đổi đúng worktree và chạy trên port hiện có 3220, 12/12 pass.

### Active worktree và an toàn môi trường

- Implementation checkout:
  `C:\Users\Admin\.copilot\session-state\893f4e59-3aa3-4672-860a-d17971447378\files\main-templates`
- Branch `main`; HEAD lúc bàn giao:
  `d3d3e925a7606310fe310038a4c10210a2952617`.
- `E:\Vibe code\Porfollio` là worktree riêng trên branch `portfolio-v2`; không dùng nó cho lượt này.
- `git status --short --branch` trước khi handover cho thấy nhiều file modified/untracked từ các phase trước, gồm `Rule/10_live_progress_upgrade.md`, portfolio JSON, package manifests, Studio, schema/export, template blocks, `docs/`, renderer files và tests. Đây là trạng thái pre-existing, không reset/checkout/clean hoặc xóa file.
- Tại handover, browser có các trang preview/draft mở trên `localhost:3220` và `127.0.0.1:3222`. Không restart, stop, thao tác draft hay build đè output của chúng; không can thiệp server port 3000.
- Không commit, push, merge hoặc deploy. Trước khi chạy test/build mới, xác minh server và `.next` output được cách ly; không giả định đổi port tự nó cô lập build directory.

### Việc tiếp theo cho AI nhận bàn giao

1. Đọc [agent instructions](../.github/agents/portfolio-template-redesign.agent.md), Rule/08, Rule/02, Rule/03, Rule/05, Rule/09 và báo cáo audit ở trên.
2. Kiểm tra `git status --short --branch` trước khi sửa; giữ nguyên mọi thay đổi hiện có.
3. Viết art-direction contract ngắn cho từng template: macro-composition, type hierarchy, vai trò ảnh, interaction, motion/reduced-motion và mobile.
4. Triển khai tuần tự 5 reference template, rồi 6 academic template. Viết/chỉnh test tập trung trước mỗi thay đổi hành vi; review từng lát trước khi chuyển tiếp.
5. Kiểm tra Studio edits, long Vietnamese text, missing/replaced project media, keyboard/touch, reduced motion, public/ZIP parity, và viewport 375/768/1024/1440.
6. Ghi chính xác lệnh/kết quả trong mục Giai đoạn 14 và chỉ đánh dấu checklist hoàn tất sau verification.

### Lệnh baseline đã chạy

```powershell
Set-Location -LiteralPath 'C:\Users\Admin\.copilot\session-state\893f4e59-3aa3-4672-860a-d17971447378\files\main-templates'
$env:PORT='3220'
npm.cmd run test:e2e -- tests/template-catalog.spec.ts tests/v1-template-design.spec.ts
npm.cmd run typecheck
```

Kết quả: Playwright **12 passed (1.5m)**; TypeScript **exit 0**. Baseline này ghi nhận trạng thái trước implementation redesign mới, không phải kết quả cuối.
