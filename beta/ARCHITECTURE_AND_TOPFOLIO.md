a# Kiến trúc Portfolio v2 (`beta/`) & Bảng Đối chiếu TopFolio (`https://topfolio.net/#mau`)

> Tài liệu này ghi nhận Quyết định Kiến trúc (ADR) của phiên bản **Portfolio v2** trên nhánh git `portfolio-v2` trong thư mục `beta/`, đồng thời đối chiếu toàn bộ các mẫu, hiệu ứng, chuyển cảnh và luồng UX đã quan sát từ `https://topfolio.net/#mau` để chuyển hóa chuyên biệt cho nhu cầu **hồ sơ bài tập cá nhân** (`assignment portfolio`).

---

## 1. Architecture Decision Record (ADR): Modular Hybrid v2 Core trong `beta/`

### 1.1 Bối cảnh & Các phương án đã cân nhắc
Dự án gốc trên nhánh `main` (`e:\Vibe code\Porfollio`) đã vận hành ổn định với:
- Hệ thống 19 mẫu nền `temp` (`TemplateIdSchema`: `canva-editorial`, `medical-ruby`, `pedagogical-mauve`, `bento-grid`, v.v.).
- Luồng chuyển đổi `.docx` sang Portfolio (`src/services/docx/`, `src/services/ai/`) và các cải tiến R1 đang chạy tốt (`medical-ruby`, tách biệt `docxUrl`/`videoUrl`, `bulletShape`/textarea ở Conclusion, đồng bộ chọn card Canvas–Inspector, lịch sử bản nháp IndexedDB 5 bước).
- **86** hồ sơ đã lưu trong `data/portfolios/` và **1.526** tệp media trong `public/uploads/` (**1.645** tệp baseline cần bảo toàn tuyệt đối theo R3).
- Tuy nhiên, một số tệp ở `src/` mang tính nguyên khối lớn (`SectionInspector.tsx` ~4.235 dòng, `zip-exporter.ts` ~4.980 dòng), việc sửa trực tiếp vào `src/` tiềm ẩn rủi ro hồi quy cho bản chính và các bài đã xuất.

Ba phương án kiến trúc đã được đặt lên bàn cân:

| Phương án | Mô tả | Ưu điểm | Nhược điểm / Rủi ro | Kết luận |
|---|---|---|---|---|
| **1. Sửa trực tiếp trong `src/`** | Thêm giao diện TopFolio và hiệu ứng mới thẳng vào `src/components/`, `src/templates/`, `src/engine/` | Tái sử dụng trực tiếp toàn bộ route cũ | Rủi ro cao phá vỡ bản chính, khó tách biệt lưu trữ/kiểm thử R3, tiếp tục phình to monolith | **Loại** |
| **2. Viết lại hoàn toàn từ đầu (Full Rewrite)** | Tách hẳn khỏi schema, DOCX parser và 19 mẫu `temp` cũ | Tự do hoàn toàn về cấu trúc | Mất nền mẫu `temp` đã ổn định, lặp lại logic Zod/DOCX/AI, khó đảm bảo tương thích ngược R1 | **Loại** |
| **3. Modular Hybrid v2 Core trong `beta/`** | Xây dựng nhân v2 mô-đun hóa hoàn toàn trong `beta/` trên nhánh `portfolio-v2`, chỉ tái sử dụng **read-only** `src/schema/`, `src/services/docx/`, `src/services/ai/`, `src/templates/` và gắn route mỏng ở `src/app/beta/**` | Bảo toàn 100% bản chính & dữ liệu cũ (R3); giữ trọn R1 & 19 `temp`; kiến trúc sạch theo từng trách nhiệm đơn; cô lập lưu trữ `portfolio_v2_beta_*` | Cần cầu nối `TempArchetypeBridge` và adapter DOCX không phá hủy | **ĐƯỢC CHỌN** |

### 1.2 Cấu trúc mô-đun của Portfolio v2 (`beta/`)

| Thư mục / Tệp | Trách nhiệm cốt lõi | Tương tác với bản chính (`src/`) |
|---|---|---|
| `beta/core/types.ts` | Định nghĩa `BetaArchetypeId` (19 `temp` + 6 archetype bài tập mới), `BetaMotionConfig`, `BetaPortfolioDocument`, `BetaTemplateMeta` | Nhập type & Zod schema **read-only** từ `@/schema/portfolio.schema` |
| `beta/core/catalog.ts` | Danh mục 25 mẫu (`BETA_TEMPLATE_CATALOG`), bộ lọc lĩnh vực/bố cục/tìm kiếm, dữ liệu mẫu bài tập INF2501 (`BETA_SAMPLE_ASSIGNMENT_PORTFOLIO`) | Tái sử dụng palette/variant từ `@/templates/archetypes/archetypeStyles` |
| `beta/core/storage.ts` | Lưu trữ IndexedDB & `localStorage` cô lập hoàn toàn (`portfolio_v2_beta_drafts_db`, `portfolio_v2_beta_active_draft`, `portfolio_v2_beta_selected_template`), giới hạn 5 snapshot Undo/Redo, xử lý `QuotaExceededError` | **Không chạm** các key `portfolio-studio-*` của bản chính |
| `beta/core/store.ts` | Zustand store cho v2: Undo/Redo 5 bước, `switchTemplatePreserveContent`, cập nhật R1 & Motion ngay lập tức | Độc lập hoàn toàn với `src/store/` |
| `beta/core/docx-adapter.ts` | Nạp 1 hoặc nhiều `.docx` (`/api/docx-ingest`, `/api/ai/summarize`), `applyDocxSummaryToBetaDoc` bảo toàn archetype/theme/R1 fields, chuyển đổi 2 chiều `fromLegacyPortfolioDocument` / `toLegacyPortfolioDocument` | Gọi API đọc/tóm tắt sẵn có, không ghi `data/portfolios/` |
| `beta/core/export-v2.ts` | Xuất HTML độc lập & ZIP offline (`index.html`, `assets/styles.css`, `assets/images/*`, `projects/project-*.html`, `portfolio-source.json`), tích hợp `buildBetaStandaloneMotionAssets` & kiểm tra an toàn `safeImgSrc`/`safeHref`/`safeDocxHref`/`safeVideoUrl` | Đọc schema manifest `@/schema/portfolio-archive.schema`, không đụng `zip-exporter.ts` |
| `beta/effects/` | Động cơ hiệu ứng & chuyển cảnh: `BetaMotionProvider`, `BlurFadeReveal`, `StaggerGroup`, `PageTransitionShell`, `HorizontalScrollStrip` (`.hsw`), `motion-assets.ts` (đồng bộ 100% giữa Web & ZIP offline) | Không phụ thuộc CSS/JS bản chính |
| `beta/templates/` | `BetaTemplateRenderer`, `TempArchetypeBridge` (bọc an toàn 19 mẫu `temp`), 6 archetype bài tập mới, `BetaTemplateMiniature` (khung trình duyệt 16:10 `scale(0.4)`), `sanitize.ts`, `beta-templates.css` | Bọc read-only `@/engine/PortfolioRenderer` & `@/templates/` |
| `beta/studio/` | Giao diện chia lớp đơn trách nhiệm: `BetaNavHeader`, `useBetaStudioHydration`, `BetaTemplateGallery`, `BetaPreviewShell`, `BetaCreateWizard`, `BetaStudioWorkspace` + các panel Inspector R1 & Motion | Độc lập hoàn toàn với `SectionInspector.tsx` |
| `beta/routes/` | Route Studio/gallery (`/beta`, `/beta/create`, `/beta/preview`, `/beta/studio`) được gắn qua wrapper Beta-only | Không gọi API lưu Portfolio v1 |
| `beta/tests/` | Bộ kiểm thử hộp đen Playwright (`smoke`, `tier1`–`tier5`) chạy cô lập bằng `beta/playwright.config.ts` | Không sửa `tests/` của bản chính |

---

## 2. Phân tích TopFolio (`https://topfolio.net/#mau`) & Ma trận Chuyển hóa cho Bài tập Cá nhân

### 2.1 Những gì đã quan sát từ TopFolio
Qua khảo sát trực tiếp `https://topfolio.net/#mau`, `/xem-mau/*`, `/dang-ky`, `/ux.js` và stylesheets (`2s_67y08w180h.css`, `3z5du8yzlj0hx.css`), các điểm mạnh đáng học hỏi của TopFolio gồm:
1. **Thư viện mẫu trực quan (`#mau`)**: Thanh lọc 2 tầng kết hợp dải cuộn ngang `.hsw` có nút mũi tên & fade mask; thẻ mẫu dạng khung trình duyệt macOS `aspect-ratio: 16/10` với bản xem trước thu nhỏ tỉ lệ `scale(0.4)` (`width: 250%; height: 250%`), pill nổi `"Xem demo ↗"` khi rê chuột, thẻ phong cách và nút chọn mẫu.
2. **Trình xem thử tương tác (`/xem-mau/<slug>`)**: Thanh công cụ chuyển thiết bị (`Máy tính` / `Tablet` / `Điện thoại`), 3 mức độ phân giải desktop (`1440×900`, `1920×1080`, `1280×800`), nút **`Chạy lại`** khởi động lại hiệu ứng xuất hiện, chế độ toàn màn hình, thanh **Section Jump Chips** nhảy tới từng phần và nút chuyển mẫu `Trước / Sau`.
3. **Thẩm mỹ 6 nhóm archetype giàu tính xúc giác & biên tập**: *The Creative Files* (bìa hồ sơ có tab), *Scrapbook* (giấy ô ly, thẻ dán băng keo), *Swiss* (lưới 12 cột Đề bài → Vai trò → Kết quả), *Bento* (lưới khối thông tin gọn gàng), *Editorial* (tiêu đề serif tạp chí + danh sách đánh số), *Basic Online CV* (CV 2 cột sẵn sàng in A4).
4. **Hiệu ứng & Micro-UX (`/ux.js`)**: Hiệu ứng hiện dần `blur + translateY`, tôn trọng `prefers-reduced-motion: reduce`, thanh `.hsw` tự hiện mũi tên điều hướng trên desktop có hover và ẩn trên màn hình cảm ứng.
5. **Quy trình khởi tạo 3 bước (`#cach-lam`)**: Trình tự 3 bước rõ ràng giúp người mới đi từ chọn mẫu đến hoàn thiện trang cá nhân nhanh chóng.

### 2.2 Những yếu tố thương mại/chung chung của TopFolio đã loại bỏ
Để tránh làm Portfolio v2 bị chung chung như một trang SaaS bán template, toàn bộ các thành phần thương mại sau của TopFolio **bị loại bỏ hoàn toàn**:
- Bảng giá (`Miễn phí / Chuyên nghiệp / Cao cấp`), nút chuyển gói 6 tháng / 1 năm, banner `"Thiết kế theo yêu cầu"`.
- Thanh giả lập tên miền thương mại (`ten-ban.topfolio.net`), bước đăng ký tài khoản/OAuth/thanh toán trước khi chỉnh sửa.
- Các phần dành cho agency/kinh doanh: marquee logo khách hàng, testimonial carousel, báo giá dịch vụ m²/booking, hiệu ứng WebGL/3D nặng (máy gắp thú, đường hầm 3D) gây vỡ hoặc chậm khi xuất ZIP tĩnh.
- Hack `zoom: 0.86` toàn trang (`PIKFIT` trong `ux.js`) làm sai lệch kích thước thực và bounding box trên laptop.

### 2.3 Ma trận Chuyển hóa TopFolio → Bài tập Cá nhân (A1–A6)

| Mã | Mẫu TopFolio tham chiếu | Phần thương mại đã lược bỏ | Chuyển hóa chuyên biệt cho Bài tập Cá nhân trong `beta/` |
|---|---|---|---|
| **A1** | **Thư viện mẫu `#mau`** (lọc 2 tầng, khung trình duyệt `scale(0.4)`, thẻ tag) | Bỏ gói giá *Miễn phí / Chuyên nghiệp / Cao cấp* & bộ lọc *Agency / Cửa hàng* | **Visual Template Gallery (`/beta`)**: Lọc theo **Lĩnh vực bài tập** (*Tất cả*, *Học thuật*, *Y Dược*, *Sư phạm*, *Sáng tạo*, *Công nghệ*) × **Bố cục trình bày** (*Editorial*, *Bento*, *Dossier*, *Swiss*, *CV*) + ô tìm kiếm tiếng Việt/Anh, trạng thái rỗng có nút `"Xem tất cả mẫu"`, 25 thẻ xem trước trực tiếp (`6` mẫu bài tập mới + `19` nền `temp` gốc), nút `"Dùng mẫu này"` **không làm mất nội dung** đang soạn. |
| **A2** | **Interactive Preview `/xem-mau/*`** | Bỏ thanh subdomain `.topfolio.net` & cổng đăng ký | **Preview Shell (`/beta/preview`)**: Chuyển *Máy tính / Tablet / Điện thoại*, 3 độ phân giải (`1440×900`, `1920×1080`, `1280×800`), **`Chạy lại hiệu ứng`**, **Toàn màn hình** (`Esc` thoát sạch), **Section Jump Chips** trong `.hsw` (`Mở đầu`, `Giới thiệu`, `Kỹ năng`, `Bài tập`, `Lời kết`, `Liên hệ`), chuyển vòng tròn 25 mẫu (`Mẫu trước` / `Mẫu sau`) và nút `"Dùng mẫu này"` vào Studio. |
| **A3** | **6 Archetype tiêu biểu** (`Creative Files`, `Scrapbook`, `Swiss`, `Bento`, `Editorial`, `Basic Online CV`) | Bỏ tab dịch vụ agency, booking, flash sheet | **6 Archetype Bài tập Mới trên nền `temp`**:<br>1. `assignment-dossier` (*Assignment Dossier*): bìa hồ sơ học phần, nhãn DOCX/chương/bài tập.<br>2. `study-scrapbook` (*Study Scrapbook*): nền giấy ô ly, thẻ bài tập dán góc, khối phản tư.<br>3. `swiss-casestudy` (*Swiss Case Study*): lưới cấu trúc rõ ràng **Mục tiêu → Quy trình & Kết quả → Prompt AI**.<br>4. `academic-bento` (*Academic Bento*): lưới bento cho hồ sơ sinh viên, mục tiêu học tập & thống kê học phần.<br>5. `editorial-magazine` (*Editorial Magazine*): tiêu đề serif học thuật, mục lục bài luận đánh số.<br>6. `academic-print-cv` (*Academic Print CV*): hồ sơ 2 cột tối ưu in A4/PDF (`@media print` khử màu nền & tắt transition). |
| **A4** | **Motion & Scroll Reveal** (`[data-reveal]`, shimmer, reduced motion) | Bỏ WebGL/3D nặng không chạy offline | **Zero-Dependency Motion Engine (`beta/effects/`)**: `blur-fade`, `slide-up`, `none`; `staggerMs` (`0–300ms`); 3 preset chuyển cảnh (`smooth-scroll`, `fade-morph`, `slide-deck`); `cardElevation`; tôn trọng `@media (prefers-reduced-motion: reduce)` và đóng gói CSS/JS đồng nhất vào file HTML/ZIP xuất ra. |
| **A5** | **`.hsw` Horizontal Scroll Strip (`/ux.js`)** | Bỏ `PIKFIT` zoom toàn trang | **`<HorizontalScrollStrip>`**: Dùng cho dải bộ lọc lĩnh vực/bố cục ở `/beta` và thanh Section Jump Chips ở `/beta/preview`; có mũi tên trái/phải + gradient mask trên desktop hover và tự ẩn mũi tên trên thiết bị cảm ứng (`@media (hover: none)`). |
| **A6** | **Onboarding 3 bước `#cach-lam` + `/dang-ky`** | Bỏ đăng nhập, mật khẩu, thanh toán | **Trình hướng dẫn 3 bước `/beta/create`**:<br>• *Bước 1*: Chọn mẫu từ danh mục 25 mẫu.<br>• *Bước 2*: Nạp **1 file nhiều bài** (`bai-headings`) hoặc **Nhiều file `.docx`** (`whole-file`) hoặc DOCX mẫu, tick chọn từng bài muốn đưa vào, giữ nguyên mẫu/bảng màu (`preserve-theme` bật mặc định), điền hồ sơ học phần (`Họ tên`, `MSSV`, `Lớp`, `Mã HP`, `Tên HP`, `Giảng viên`, `Trường`).<br>• *Bước 3*: Xem tóm tắt kết quả và mở ngay trong **Split-Screen Studio (`/beta/studio`)**. |

---

## 3. Cam kết Bảo toàn R1 & R3

### 3.1 Bảo toàn toàn bộ tính năng cốt lõi R1 trên nền `temp`
- **Giữ nguyên 19 nền mẫu `temp` gốc**: Toàn bộ 19 `TemplateId` (bao gồm `medical-ruby` với dải ruy-băng chuẩn GMP/GSP, khung vòm ruby và syllabus y dược; `pedagogical-mauve`; `canva-editorial`; v.v.) được giữ nguyên vẹn thông qua `TempArchetypeBridge`.
- **Tách biệt `docxUrl` và `videoUrl`**: Chuyển đổi `mediaType` giữa `'image'` và `'video'` không bao giờ xóa hoặc ghi đè `docxUrl` và ngược lại; ô nhập `videoUrl` luôn sẵn sàng trong Inspector (`T2-BVA-10`). Hỗ trợ thêm không giới hạn liên kết đính kèm (`links[]`).
- **Kết quả/Điểm nhấn & Lời kết (`Conclusion`)**: Hỗ trợ đầy đủ 8 bố cục Conclusion (`three-cards`, `two-cards`, `stacked`, `editorial`, `masonry`, `compact`, `timeline`, `spotlight`), chọn `bulletShape` theo từng thẻ (khi chọn `'none'` hiển thị văn xuôi nhiều đoạn nguyên bản qua `<textarea>`, không tự chèn `- `).
- **Bài tập không có ảnh/video**: Tự động mở rộng văn bản toàn chiều rộng (`100%` / `lg:col-span-12` / `.project-grid.no-media`), không hiển thị khung trống nét đứt `"Chưa có hình ảnh"`.
- **About & Skills R1**: Nút đổi bên ảnh ⇄ (`mediaPosition` + `layoutInverted`), bật/tắt `showAvatar`; tùy chỉnh `cardWidth`, `cardHeight`, `cardColumns` (`1–4`), `cardAlign` (`left`/`center`/`right`) cho Skills và lưu bền vững qua reload.
- **Đồng bộ Canvas–Inspector & Undo/Redo**: Nhấp trực tiếp vào từng mục hoặc từng thẻ bài tập trên Canvas tự động đồng bộ đúng panel ở Inspector; Undo/Redo giới hạn chuẩn `MAX_BETA_HISTORY_SNAPSHOTS = 5` snapshot; xuất HTML/ZIP/In PDF đạt độ tương đồng 100% khi mở offline.

### 3.2 Bảo toàn tuyệt đối bản chính & bài đã xuất (R3)
1. **Cô lập nhánh Git & mã nguồn**: Mã v2 nằm trong `beta/`, với các wrapper route Beta-only tại `src/app/beta/**` và alias `@beta/*`. Không sửa route v1, `data/`, `public/`, `references/` hay `tests/` của bản chính.
2. **Bảo toàn 1.645 tệp baseline**: Không một thao tác nào từ `/beta*` hay bộ test `beta/tests/` ghi vào `data/portfolios/` (86 tệp) hoặc `public/uploads/` (1.526 tệp).
3. **Cô lập lưu trữ trình duyệt**: Mọi bản nháp và lựa chọn mẫu của v2 chỉ dùng IndexedDB `portfolio_v2_beta_drafts_db` và `localStorage` tiền tố `portfolio_v2_beta_*` (`portfolio_v2_beta_active_draft`, `portfolio_v2_beta_selected_template`), tuyệt đối không chạm các key `portfolio-studio-*` của bản chính.
4. **Kiểm soát an toàn xuất bản**: `beta/core/export-v2.ts` kiểm tra chặt `safeImgSrc`, `safeHref`, `safeDocxHref`, `safeVideoUrl` (chặn `javascript:`, `vbscript:`, `file:`, `data:text/html`, `//`, `/\`, ký tự điều khiển và SVG chứa `<script>`/`on*=`) trên cả HTML inline, ZIP `index.html` và trang bài tập con `projects/project-*.html`.
5. **Lưu và Publish website cho GitHub Pages**: `Lưu web vào máy` vẫn tải ZIP. `Publish web` gửi ZIP đến API chỉ bật trong môi trường phát triển cục bộ, giải nén website vào thư mục gốc `/<slug>/` (slug tối đa 80 ký tự), rồi mở preview tại `/beta/p/<slug>`. Thư mục chứa `index.html`, CSS, ảnh, trang bài tập và manifest nguồn để đưa lên GitHub Pages; không tự đẩy lên GitHub. Thư mục đã tồn tại sẽ không bị ghi đè; route `/<slug>` của v1 được giữ nguyên.
