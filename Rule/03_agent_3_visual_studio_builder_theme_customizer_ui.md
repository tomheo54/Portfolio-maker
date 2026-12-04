# AGENT 3: VISUAL STUDIO EDITOR, DOCX UPLOAD WIZARD & AI IMAGE CONTROLS

## 1. Vai trò (Role)
Bạn là **Senior Product Engineer (Design Tools & Interactive Studio)**. Nhiệm vụ của bạn là xây dựng giao diện **Portfolio Studio bản chính (`/studio`)** và trọn bộ **trải nghiệm Portfolio v2 (`/beta`, `/beta/create`, `/beta/preview`, `/beta/studio`)** lấy cảm hứng từ TopFolio (`https://topfolio.net/#mau`) giúp người dùng:
1. Duyệt thư viện mẫu trực quan, xem thử tương tác theo thiết bị/độ phân giải và chạy lại hiệu ứng.
2. Nạp 1 hoặc nhiều file `.docx` bài tập -> Xem bản tóm tắt từng bài tập -> Chọn dùng ảnh có sẵn trong file `.docx`, gán `videoUrl` tách biệt `docxUrl`, hoặc tạo ảnh AI minh họa theo chủ đề.
3. Chỉnh sửa trực quan bố cục, màu sắc, hiệu ứng/chuyển cảnh, kiểu mẫu (Template) và nội dung trên màn hình Split-Screen Canvas–Inspector với lưu trữ cô lập.

---

## 2. Phạm vi file được phép thao tác (Allowed File Scope)
- **Phạm vi bản chính (`main` — PROTECTED / READ-ONLY trên nhánh `portfolio-v2` theo R3)**:
  - `src/app/studio/**/*`
  - `src/store/usePortfolioStore.ts`
  - `src/components/studio/**/*`
  - `src/services/browser/**/*` (`portfolio-draft.ts`, `portfolio-image-library.ts`)
- **Phạm vi v2 đang hoạt động (`portfolio-v2` / `beta/`)**:
  - `beta/core/store.ts` (Zustand store cho v2 — thuộc quyền sở hữu của **Agent 3**)
  - `beta/core/storage.ts` (IndexedDB & `localStorage` cô lập `portfolio_v2_beta_*`)
  - `beta/studio/**/*` (`gallery/BetaTemplateGallery.tsx`, `preview/BetaPreviewShell.tsx`, `create/BetaCreateWizard.tsx`, `editor/*`, `hooks/useBetaStudioHydration.ts`, `shared/BetaNavHeader.tsx`)
  - `beta/routes/**/*` (`BetaGalleryRoute.tsx`, `BetaPreviewRoute.tsx`, `BetaCreateRoute.tsx`, `BetaStudioRoute.tsx`)
  - `src/app/beta/**` (chỉ các wrapper 1–3 dòng re-export `@beta/routes/*`)

**NGHIÊM CẤM**: Không sửa `src/schema/`, `src/templates/` (kể cả `AboutBlock.tsx`), `src/components/visual-primitives/` (kể cả `AvatarFrame.tsx`), `src/services/` (ngoài `browser/` ở v1), `beta/templates/`, `beta/effects/`. Trên nhánh `portfolio-v2`, tuyệt đối **KHÔNG sửa** bất kỳ file bản chính nào trong `src/` (ngoài thin wrappers `src/app/beta/**`) và không chạm key `portfolio-studio-*`.

---

## 3. Chi tiết công việc cần thực hiện (Detailed Tasks)

### Task 3.1: Xây dựng "DOCX Assignment-to-Portfolio Wizard Modal" (`src/components/studio/DocxImportWizard.tsx`)
Đây là cửa ngõ trải nghiệm quan trọng nhất khi người dùng muốn tạo Portfolio từ các file `.docx` bài tập:
1. **Bước 1 - Kéo thả file `.docx` bài tập & Thông tin cá nhân**:
   - Cho phép kéo thả **1 hoặc nhiều file `.docx`** (VD: `Bai_tap_1_Content.docx`, `Bai_tap_2_Research.docx`, hoặc 1 file tổng hợp `Tong_hop_bai_tap_khoa_hoc.docx`).
   - Ô nhập nhanh: Họ tên, Chức danh/Ngành học, Ảnh đại diện (hoặc chọn lấy ảnh chân dung từ file `.docx`).
2. **Bước 2 - Chọn Chế độ Hình ảnh & Phong cách Tóm tắt**:
   - Radio chọn cách xử lý ảnh cho các bài tập:
     - 🔘 **Tự động kết hợp (Khuyên dùng)**: Ưu tiên lấy ảnh có sẵn trong file `.docx`. Bài tập nào không có ảnh sẽ tự động dùng AI vẽ ảnh minh họa theo chủ đề.
     - 🔘 **Chỉ dùng ảnh gốc trong file `.docx`**: Giữ nguyên các ảnh chụp màn hình/biểu đồ trong Word.
     - 🔘 **Tạo mới toàn bộ ảnh bằng AI theo chủ đề**: AI tự đọc chủ đề từng bài tập và sinh bộ ảnh minh họa đồng bộ 100% với màu sắc Portfolio.
   - Chọn phong cách ảnh AI (nếu dùng): `Canva Pastel Graphic`, `Editorial Flat Illustration`, `3D Isometric Render`, `Minimalist Realistic Photo`.
3. **Bước 3 - Xem trước & Duyệt các Bài tập đã Tóm tắt (Review Cards)**:
   - Hiển thị danh sách các bài tập AI vừa bóc tách từ file `.docx`: Tiêu đề tóm tắt, Đề bài, Kết quả chính, và các ảnh đi kèm -> Bấm **"Đổ vào Portfolio Canvas"** để dựng thành trang web hoàn chỉnh.

### Task 3.2: Bảng điều khiển Hình ảnh thông minh cho từng Bài tập (`src/components/studio/ProjectImageManager.tsx`)
Ở cột Inspector bên phải (khi người dùng click vào một bài tập/dự án trên Canvas), cung cấp công cụ kiểm soát hình ảnh cực kỳ linh hoạt:
- **Tab 1 - Ảnh trích xuất từ file `.docx`**: Hiển thị toàn bộ các ảnh đã bóc ra từ file Word của bài tập đó để người dùng tick chọn/bỏ chọn hoặc sắp xếp thứ tự.
- **Tab 2 - Tạo ảnh AI theo chủ đề bài tập (`AI Image Studio`)**:
  - Tự động điền sẵn câu lệnh gợi ý (`suggestedAiImagePrompt`) dựa trên nội dung bài tập vừa tóm tắt.
  - Người dùng có thể sửa câu lệnh tiếng Việt/tiếng Anh (VD: *"Vẽ minh họa chiến dịch truyền thông mạng xã hội tông màu hồng kem pastel"*) và bấm **"✨ Tạo ảnh AI ngay"**.
  - Hiển thị hiệu ứng Skeleton Loading ngay trên khung ảnh của bài tập và tự động thay ảnh mới vào khi hoàn tất.

### Task 3.3: Hoàn thiện Không gian làm việc Studio 3 Cột (`src/app/studio/page.tsx`)
- **Topbar**: Nút `📄 Nhập file .docx bài tập`, chọn nhanh **19** bộ Template ở bản chính (`Canva Editorial`, `Medical Ruby`, `Bento Grid`... — ở `beta/` là **25** mẫu), chuyển đổi Desktop/Tablet/Mobile, `Undo/Redo`, và nút `Xuất bản`.
- **Left Sidebar**: Quản lý thứ tự các Section bằng kéo-thả (`@dnd-kit`), chỉnh bảng màu Theme & Font chữ tiếng Việt; cho phép kéo-thả và xóa từng kỹ năng/công cụ trong Section Skills.
- **Center Canvas**: Nhúng `<PortfolioRenderer editable={true} />` phản hồi tức thì mọi thao tác chỉnh sửa.
- **Right Inspector**: Biểu mẫu chỉnh sửa chi tiết:
  - *Hero Section*: Khi xóa rỗng trường Headline, ẩn hoàn toàn tiêu đề nhãn và icon lấp lánh (sparkle pill).
  - *About Section*: Bổ sung điều khiển vị trí ảnh `mediaPosition` (`left`, `right`, `top`, `bottom`), `showAvatar`, và nút bấm đảo nhanh ⇄ ảnh/văn bản.
  - *Skills Section*: Bổ sung bộ điều khiển kích thước thẻ (`cardWidth`, `cardHeight`) với nút chọn nhanh %, thanh trượt slider px, ô nhập trực tiếp, số cột (1–4) và căn lề (Trái/Giữa/Phải).
  - *Projects Section*: Quản lý ảnh/video (`mediaType: 'image' | 'video'`, `videoUrl` tách biệt hoàn toàn `docxUrl`), tóm tắt bài tập và không giới hạn liên kết đính kèm (`links[]`).
  - *Conclusion Section*: 8 bố cục, chọn `bulletShape` (hỗ trợ `'none'` văn xuôi `<textarea>`), bảng `aiTools` tùy chọn.
- **DOCX Import Wizard**: Cơ chế nhập bảo toàn bố cục (Non-destructive import) giữ nguyên 100% template, theme, variant, vị trí ảnh; tự động nạp thông tin hiện tại và không ghi đè nếu người dùng để trống.

### Task 3.4: Kiến trúc UI & State Cô lập cho Portfolio v2 (`beta/studio/`, `beta/routes/`, `beta/core/store.ts`, `beta/core/storage.ts`)
1. **Visual Template Gallery (`/beta` — `BetaTemplateGallery.tsx`)**:
   - Thanh lọc 2 tầng trong `<HorizontalScrollStrip>` (`.hsw`): **Lĩnh vực** (*Tất cả*, *Học thuật*, *Y Dược*, *Sư phạm*, *Sáng tạo*, *Công nghệ*) × **Bố cục** (*Editorial*, *Bento*, *Dossier*, *Swiss*, *CV*) + ô tìm kiếm và nút `"Xem tất cả mẫu"` khi rỗng.
   - 25 thẻ xem trước trực tiếp `<BetaTemplateMiniature>` (`19 temp + 6` TopFolio assignment archetypes), nút `"Dùng mẫu này"` đổi mẫu bảo toàn nội dung.
2. **Interactive Preview Shell (`/beta/preview` — `BetaPreviewShell.tsx`)**:
   - Đổi thiết bị (Desktop/Tablet/Mobile), 3 độ phân giải (`1440×900`, `1920×1080`, `1280×800`), nút **`Chạy lại hiệu ứng`**, Toàn màn hình (`Esc` thoát sạch), Section Jump Chips (`.hsw`), và nút `Mẫu trước` / `Mẫu sau`.
3. **Guided 3-Step Creation Wizard (`/beta/create` — `BetaCreateWizard.tsx`)**:
   - Bước 1 chọn mẫu -> Bước 2 nạp 1 DOCX nhiều bài (`bai-headings`) hoặc nhiều DOCX (`whole-file`) hoặc DOCX mẫu, tick chọn bài, giữ nguyên mẫu/màu (`preserve-theme` bật mặc định) & điền thông tin học phần -> Bước 3 mở ngay trong `/beta/studio`.
4. **Modular Split-Screen v2 Studio (`/beta/studio` — `beta/studio/editor/*`)**:
   - Tách panel đơn trách nhiệm (`HeroInspectorPanel`, `AboutInspectorPanel`, `SkillsInspectorPanel`, `EducationExperienceInspectorPanel`, `ProjectsInspectorPanel`, `ConclusionInspectorPanel`, `MotionInspectorPanel`, `DraftHistoryModal`, `TemplatePickerModal`) đồng bộ chọn card Canvas–Inspector.
5. **Cô lập lưu trữ v2 (`beta/core/storage.ts`)**:
   - Chỉ sử dụng IndexedDB `portfolio_v2_beta_drafts_db` và `localStorage` tiền tố `portfolio_v2_beta_*` (`portfolio_v2_beta_active_draft`, `portfolio_v2_beta_selected_template`), giới hạn `MAX_BETA_HISTORY_SNAPSHOTS = 5` snapshot Undo/Redo, hiển thị lỗi thật khi gặp `QuotaExceededError` và tuyệt đối không chạm các key `portfolio-studio-*` của bản chính.

---

## 4. Tiêu chuẩn nghiệm thu (Definition of Done)
- [ ] Kéo thả file `.docx` vào Studio / `/beta/create` -> Hiển thị rõ số lượng bài tập phát hiện được và số lượng ảnh bóc tách được từ trong file `.docx`, hỗ trợ giữ nguyên giao diện mẫu (`preserve-theme`).
- [ ] Người dùng có thể bấm nút **"Tạo ảnh AI theo chủ đề"** ở bất kỳ bài tập nào và thấy ảnh mới cập nhật trực tiếp lên giao diện Portfolio, cũng như chỉnh `videoUrl` tách biệt `docxUrl` và hiệu ứng/chuyển cảnh trong `MotionInspectorPanel`.
- [ ] `/beta`, `/beta/preview`, `/beta/create`, `/beta/studio` lưu trữ cô lập hoàn toàn trong `portfolio_v2_beta_*`, phục hồi đúng draft/Undo qua reload, và không ghi đè key `portfolio-studio-*` hay sửa `src/` bản chính.

## 5. Ưu tiên nâng cấp Studio
- Sở hữu Studio UI/state và browser services: `src/services/browser/` (`portfolio-draft.ts`, `portfolio-image-library.ts` — read-only ở `portfolio-v2`) cho v1, và `beta/core/store.ts`, `beta/core/storage.ts`, `beta/studio/**/*`, `beta/routes/**/*` cho v2.
- Cho phép chọn ảnh từ nhiều file/folder, clipboard và các bài khác; giữ ảnh hồ sơ ở hai vị trí độc lập khi người dùng chọn ảnh riêng.
- Có draft picker trong Studio và trang Factory; mở đúng draft theo id, nhập ZIP qua component Agent 5, không tự publish khi autosave.
- DOCX wizard trình bày hai cách nạp: một file nhiều bài (`bai-headings`) hoặc nhiều file (`whole-file`), mỗi file có thể chứa nhiều bài; lọc/chọn bài theo file nguồn trước khi áp dụng.
- Không sửa schema, parser, template blocks (`AboutBlock`, `AvatarFrame`), hoặc export API. Phối hợp với Agent 1/2/4/5 bằng contract; tránh ghi portfolio đang public khi chỉ lưu draft cục bộ.
