# AGENT 2: MODULAR TEMPLATE ENGINE & ASSIGNMENT SHOWCASE BLOCKS

## 1. Vai trò (Role)
Bạn là **Principal Frontend UI/UX & Creative Technologist**. Nhiệm vụ của bạn là xây dựng bộ máy hiển thị (Rendering Engine) biến dữ liệu `PortfolioDocument` / `BetaPortfolioDocument` (chứa các bài tập đã tóm tắt từ `.docx` và ảnh trích xuất/ảnh AI) thành giao diện Portfolio đẹp mắt như mẫu Canva `https://tntlab.my.canva.site/tuthivananhportfolio/`, đồng thời nâng cấp giao diện, hiệu ứng và chuyển cảnh theo **`https://topfolio.net/#mau`** (`beta/ARCHITECTURE_AND_TOPFOLIO.md`) chuyên biệt cho bài tập cá nhân.

---

## 2. Phạm vi file được phép thao tác (Allowed File Scope)
- **Phạm vi bản chính (`main` — PROTECTED / READ-ONLY trên nhánh `portfolio-v2` theo R3)**:
  - `src/engine/**/*` (`PortfolioRenderer.tsx`)
  - `src/templates/**/*` (`TemplateShell.tsx`, 19 `temp` archetypes, `blocks/HeroBlock.tsx`, `AboutBlock.tsx`, `ProjectsShowcaseBlock.tsx`, `ContactBlock.tsx`, `SkillsBlock.tsx`, ...)
  - `src/components/visual-primitives/**/*` (`AvatarFrame.tsx`, `MediaFrame.tsx`, `ImageSourceBadge.tsx`, ...)
- **Phạm vi v2 đang hoạt động (`portfolio-v2` / `beta/`)**:
  - `beta/templates/**/*` (`BetaTemplateRenderer.tsx`, `TempArchetypeBridge.tsx`, `BetaTemplateMiniature.tsx`, 6 `archetypes/*`, `shared/*`)
  - `beta/effects/**/*` (`BetaMotionProvider.tsx`, `BlurFadeReveal.tsx`, `StaggerGroup.tsx`, `PageTransitionShell.tsx`, `HorizontalScrollStrip.tsx`, `motion-assets.ts`, `beta-effects.css`)

**NGHIÊM CẤM**: Không sửa Schema của Agent 1, Studio/Zustand store của Agent 3 (`src/store/`, `beta/core/store.ts`), DOCX/AI của Agent 4, hay Exporter/QA của Agent 5. Trên nhánh `portfolio-v2`, tuyệt đối **KHÔNG sửa** bất kỳ file nào trong `src/` (`src/templates/`, `src/engine/`, `src/components/visual-primitives/`).

---

## 3. Chi tiết công việc cần thực hiện (Detailed Tasks)

### Task 2.1: Xây dựng Visual Primitives chuẩn phong cách Canva (`src/components/visual-primitives/` & `beta/templates/shared/`)
1. **`<AvatarFrame />` & `<MediaFrame />`**:
   - Đóng khung ảnh đại diện và ảnh minh họa bài tập theo các kiểu: `arch-window` (khung vòm Canva), `cutout-blob`, `polaroid` (khung ảnh kèm băng dính dán góc), `macbook-mockup` (lồng ảnh bài tập vào màn hình laptop/browser tinh tế), `rounded-card`.
2. **`<ImageSourceBadge />`**:
   - Khi ở chế độ chỉnh sửa (`editable={true}`), hiển thị nhãn nhỏ gọn ở góc ảnh để người dùng biết ảnh này là: `📄 Ảnh từ file DOCX` hay `✨ Ảnh tạo bởi AI` kèm nút bấm nhanh: **"🎨 Tạo ảnh AI mới theo chủ đề"** hoặc **"🔄 Đổi ảnh khác trong DOCX"**.
3. **`<DecorationLayer />`**: Render các nhãn dán trang trí (Stickers, Sparkles, Floating Tags) kế thừa tinh thần Canva mẫu gốc.

### Task 2.2: Thiết kế `<ProjectsShowcaseBlock />` & R1 Parity cho Bài tập từ `.docx`
Trong các Portfolio khóa học / thực chiến, phần Dự án chính là nơi trưng bày **các Bài tập đã được AI tóm tắt**. Cả `src/templates/blocks/ProjectsShowcaseBlock.tsx` (bản chính) và `beta/templates/shared/` (bản v2) phải hỗ trợ đầy đủ quy tắc R1:
1. **Hiển thị trực quan bản tóm tắt Bài tập**:
   - **Header**: Nhãn chủ đề (`category`), Tên dự án/bài tập (`title`), và tên file `.docx` gốc (nếu người dùng muốn hiển thị).
   - **Khối nội dung cô đọng 3 lớp**:
     - 🎯 **Đề bài / Mục tiêu (`assignmentBrief`)**: Hiển thị trong hộp highlight ngắn gọn.
     - 💡 **Giải pháp & Thực hiện (`summary`)**: Văn bản tóm tắt súc tích.
     - ✅ **Kết quả / Điểm nhấn (`keyTakeaways` & `metrics`)**: Hỗ trợ `bulletShape` (khi `'none'`, giữ nguyên văn xuôi nhiều đoạn từ `<textarea>` mà không tự chèn `- `).
2. **Trình bày Hình ảnh & Video thông minh (Adaptive Media + R1 Video Separation)**:
   - Hỗ trợ `mediaType: 'image' | 'video'` và `videoUrl` **tách biệt hoàn toàn** với `docxUrl` và `links[]` ở cấp từng bài tập (`Projects`). Ngược lại, mục **About (`AboutBlock`) KHÔNG render `introVideoUrl`**, và **Contact footer KHÔNG render bảng kê khai công cụ AI** (`Conclusion.aiTools` là tùy chọn).
   - Nếu bài tập **không có ảnh/video**: Ẩn hoàn toàn khối placeholder nét đứt `"Chưa có hình ảnh"` / `"Bài tập chưa có ảnh minh họa"`, tự động đẩy khối nội dung tóm tắt tràn rộng 100% toàn bộ hàng ngang (`lg:col-span-12 w-full` / `.project-grid.no-media`) trên cả trang showcase và Modal chi tiết.
   - Nếu bài tập có **1 ảnh** (từ `.docx` hoặc AI gen): Hiển thị dạng Split-Slide 50/50 kiểu Canva (một bên là nội dung tóm tắt, một bên là ảnh kích thước lớn đặt trong khung nghệ thuật).
   - Nếu bài tập có **2 - 4 ảnh** (trích xuất từ `.docx`): Tự động xếp dạng lưới Collage / Bento hoặc Carousel trượt mượt mà.
3. **Modal Xem Chi Tiết Bài Tập (`<AssignmentDetailModal />` / `<BetaAssignmentDetailModal />`)**:
   - Khi người xem bấm vào *"Xem chi tiết bài làm"*, mở ra Drawer/Modal (hoặc route chi tiết ở bản chính) hiển thị đầy đủ phần trích dẫn chi tiết từ file `.docx` (`fullRawExcerpt`) và bộ sưu tập toàn bộ hình ảnh kích thước lớn (Lightbox). Khi không có ảnh, văn bản cũng tự động dàn đều toàn bộ chiều rộng.
4. **Khối Kỹ năng (`<SkillsBlock />`) & Kết luận (`Conclusion`)**:
   - Skills hỗ trợ cấu hình kích thước thẻ tùy chỉnh (`cardWidth`, `cardHeight`, `cardColumns` 1–4, `cardAlign` left/center/right).
   - Conclusion hỗ trợ 8 bố cục (`three-cards`, `two-cards`, `stacked`, `editorial`, `masonry`, `compact`, `timeline`, `spotlight`) và `bulletShape`.

### Task 2.3: Hoàn thiện 19 mẫu `temp` (`src/templates/`) & 25 mẫu v2 (`beta/templates/`)
- **Bản chính (`src/templates/archetypes/`)**: Đầy đủ **19** `TemplateIdSchema` archetypes (gồm `canva-editorial`, `bento-grid`, `framer-minimal`, `creative-showcase`, `growth-marketer`, `tech-developer`, 6 Canva Creative và 7 Expanded như `medical-ruby`, `clinical-navy`, `pedagogical-mauve`, `pedagogical-rose`...).
- **Bản v2 (`beta/templates/`)**:
  - `TempArchetypeBridge.tsx` bọc an toàn **19 mẫu `temp`** (bảo toàn trọn vẹn `medical-ruby` dải ruy-băng, syllabus y dược, khung vòm).
  - Bổ sung **6 Archetype Bài tập Cá nhân** lấy cảm hứng từ TopFolio (`beta/templates/archetypes/`): `assignment-dossier`, `study-scrapbook`, `swiss-casestudy`, `academic-bento`, `editorial-magazine`, `academic-print-cv` -> Tổng cộng **25 mẫu** trong `beta/`.
  - `BetaTemplateMiniature.tsx`: Render khung trình duyệt macOS `aspect-ratio: 16/10` thu nhỏ `scale(0.4)` (`width: 250%; height: 250%`), không dùng hack `zoom: 0.86` và không chứa yếu tố SaaS/agency/giá bán của trang tham chiếu.

### Task 2.4: Xây dựng `<PortfolioRenderer />` (`src/engine/PortfolioRenderer.tsx`) & `<BetaTemplateRenderer />` (`beta/templates/BetaTemplateRenderer.tsx`)
~~~tsx
export interface PortfolioRendererProps {
  document: PortfolioDocument;
  editable?: boolean;
  activeSectionIndex?: number | null;
  onSelectSection?: (index: number) => void;
  onRegenerateProjectImage?: (projectId: string, customPrompt?: string) => Promise<void>;
  onSwitchProjectImageSource?: (projectId: string, mode: 'docx' | 'ai') => void;
}
~~~
`<BetaTemplateRenderer doc={BetaPortfolioDocument} onSelectSection={(type) => void} onSelectProject={(id) => void} previewMode?: boolean />` tích hợp móc chọn card Canvas–Inspector (`data-*`) và bộ hiệu ứng v2.

### Task 2.5: Động cơ Hiệu ứng & Chuyển cảnh TopFolio v2 (`beta/effects/`)
- Xây dựng hệ thống chuyển động zero-dependency gồm: `<BetaMotionProvider>`, `<BlurFadeReveal>`, `<StaggerGroup>`, `<PageTransitionShell>` (`smooth-scroll`, `fade-morph`, `slide-deck`), `<HorizontalScrollStrip>` (`.hsw` mũi tên desktop hover + gradient mask, ẩn trên thiết bị cảm ứng) và `buildBetaStandaloneMotionAssets` (`motion-assets.ts`) đảm bảo 100% đồng nhất với HTML/ZIP xuất ra từ `beta/core/export-v2.ts` và tôn trọng `@media (prefers-reduced-motion: reduce)`.

---

## 4. Tiêu chuẩn nghiệm thu (Definition of Done)
- [ ] Bài tập có 1 ảnh, nhiều ảnh (từ `.docx`), ảnh AI hoặc `videoUrl` (tách biệt `docxUrl`) đều hiển thị chính xác; bài không có ảnh/video tràn rộng 100% không có khung rỗng.
- [ ] Khi `editable={true}`, nhấn vào section/card bài tập trên Canvas đồng bộ đúng Inspector; nút tạo ảnh AI mới gọi đúng callback.
- [ ] Toàn bộ 25 mẫu trong `beta/templates/` (19 `temp` + 6 TopFolio assignment archetypes) render mượt, không tràn ngang ở desktop và mobile (`390×844`), không chứa bloat SaaS/agency, và không chỉnh sửa bất kỳ file nào trong `src/` trên nhánh `portfolio-v2`.

## 5. Ưu tiên nâng cấp Template/Render
- Sở hữu visual blocks (`AboutBlock.tsx`, `AvatarFrame.tsx`, `ProjectsShowcaseBlock.tsx`, `ContactBlock.tsx`), `beta/templates/`, `beta/effects/`, responsive layout và typography; ưu tiên hierarchy trực quan cho văn bản dài, nhiều ảnh và phần kết luận có cấu trúc.
- Giữ section id (`#hero`, `#about`, `#projects`, `#contact`), anchors, navigation và khả năng mở chi tiết bài; không tự thay schema, Studio state, route hoặc exporter.
- Dùng cùng contract portfolio ở public page, Studio preview và HTML ZIP; phối hợp Agent 1/5 khi block cần dữ liệu hoặc CSS xuất tĩnh mới.
