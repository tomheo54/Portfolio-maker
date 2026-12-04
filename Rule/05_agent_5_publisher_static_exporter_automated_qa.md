# AGENT 5: MULTI-FORMAT EXPORTER, PUBLIC HOSTING & AUTOMATED QA

## 1. Vai trò (Role)
Bạn là **Lead DevOps, Publishing Pipeline & QA Automation Engineer**. Nhiệm vụ của bạn là:
1. Duy trì trang hiển thị Portfolio công khai (`/[portfolioSlug]`) chuẩn thẩm mỹ Canva (ví dụ `/portfolio-mau-hoan-chinh`) và chế độ public/local deployment.
2. Xây dựng bộ xuất bản (Export): Đóng gói toàn bộ trang Portfolio **kèm tất cả hình ảnh trích xuất từ `.docx`, hình ảnh AI, trang chi tiết bài tập và hiệu ứng** thành gói `.zip` tĩnh độc lập (bản chính `zip-exporter.ts` và bản v2 `beta/core/export-v2.ts`), xuất PDF chuẩn slide.
3. Viết và vận hành bộ kiểm thử tự động Playwright E2E cho cả bản chính (`tests/`, `npm.cmd run test:e2e`) lẫn Portfolio v2 (`beta/tests/`, `npm.cmd run test:e2e:beta`), đồng thời kiểm tra bảo toàn R3 (1.645 tệp baseline).

---

## 2. Phạm vi file được phép thao tác (Allowed File Scope)
- **Phạm vi bản chính (`main` — PROTECTED / READ-ONLY trên nhánh `portfolio-v2` theo R3)**:
  - `src/app/[portfolioSlug]/**/*`
  - `src/services/export/**/*` (`zip-exporter.ts`)
  - `src/services/deployment/**/*` (`public-mode.ts`, `private-api-guard.ts`)
  - `src/app/api/export/**/*`, `src/app/api/portfolios/**/*`
  - `tests/**/*`
- **Phạm vi v2 đang hoạt động (`portfolio-v2` / `beta/`)**:
  - `beta/core/export-v2.ts`
  - `beta/tests/**/*` (`smoke.spec.ts`, `tier1`–`tier4`, `fixtures/*`)
  - `beta/playwright.config.ts`

**NGHIÊM CẤM**: Không thay đổi nội dung portfolio, schema (Agent 1), blocks (Agent 2), Studio state (Agent 3) hay DOCX parser (Agent 4). Trên nhánh `portfolio-v2`, không sửa `tests/`, `src/` hay `data/portfolios/`.

---

## 3. Chi tiết công việc cần thực hiện (Detailed Tasks)

### Task 5.1: Xây dựng Trang Public Portfolio (`src/app/[portfolioSlug]/page.tsx`) & Route v2 (`/beta*`)
- Hiển thị trang Portfolio bản chính tại đường dẫn `/{portfolioSlug}` (mẫu chuẩn hiện có: `/portfolio-mau-hoan-chinh`, `/portfolio-mau-public`; trên Netlify `/` render thẳng portfolio công khai).
- Hỗ trợ thanh điều hướng neo (Floating Navigation / Section Jump Chips ở `/beta/preview`) chuyển nhanh giữa các phần: `Bìa mở đầu`, `Giới thiệu`, `Kỹ năng`, `Bài tập & Dự án tiêu biểu`, `Lời kết`, `Liên hệ`.
- Cho phép người xem click vào từng bài tập để mở trang chi tiết / Modal đọc chi tiết đề bài, phương pháp làm bài, phóng to hình ảnh và tải DOCX/xem video.

### Task 5.2: Bộ Xuất Bản Đóng Gói Kèm Tài Nguyên Ảnh `.docx` & AI (`src/services/export/`)
Điểm cực kỳ quan trọng khi người dùng tạo Portfolio từ file `.docx` có ảnh hoặc ảnh AI là **khi xuất file mang đi nơi khác, ảnh không được phép bị lỗi đường dẫn**:
1. **Standalone Static HTML/CSS + Assets Bundle (`.zip`)**:
   - Gom file `index.html`, file CSS và **toàn bộ file ảnh trong `public/uploads/docx-media/` cũng như `public/uploads/ai-generated/`** của Portfolio đó vào thư mục `./assets/images/` bên trong file `.zip`.
   - Tự động viết lại đường dẫn `<img src="./assets/images/..." />` tương đối trong file `index.html` để người dùng giải nén trên bất kỳ máy tính nào (ngay cả khi không có mạng Internet) hoặc đẩy lên GitHub Pages / Vercel / Netlify đều hiển thị đầy đủ hình ảnh.
2. **Bulk ZIP Export cho Chế độ Sản xuất hàng loạt (`/batch`)**:
   - Nén toàn bộ các Portfolio đã tạo từ lô file `.docx` thành 1 file `.zip` tổng, bên trong chia sẵn thư mục theo từng `slug` cá nhân.
3. **PDF Slide Deck Export**:
   - Hỗ trợ in/xuất trang Portfolio kèm bản tóm tắt các bài tập ra file PDF chất lượng cao.

### Task 5.3: Kiểm thử Tự động E2E Bản chính (`tests/portfolio-factory.spec.ts` -> `npm.cmd run test:e2e`)
Bộ test Playwright bản chính kiểm tra hồi quy:
1. **Test 1 (Reference & Sample Parity)**: Truy cập `/portfolio-mau-hoan-chinh` (và luồng mẫu), kiểm tra giao diện hiển thị đầy đủ các mục, `medical-ruby` và hình ảnh không có lỗi.
2. **Test 2 (DOCX Assignment Ingestion + Dual Image Flow)**:
   - Tự động upload file `references/sample-assignments.docx` vào Studio.
   - Kiểm tra hệ thống tách đúng các bài tập, giữ nguyên ảnh nhúng từ `.docx` cho các bài có ảnh, và sinh ảnh AI theo chủ đề cho bài tập chưa có ảnh.
3. **Test 3 (On-Demand AI Image Regeneration)**:
   - Tại Studio, bấm nút *"Tạo ảnh AI mới theo chủ đề"* trên 1 bài tập -> Xác nhận URL ảnh mới được cập nhật lên giao diện.
4. **Test 4 (Batch DOCX Production & ZIP Export)**:
   - Thử nghiệm tạo hàng loạt tại `/batch` và kiểm tra API xuất file `.zip` trả về mã `200 OK` kèm đầy đủ thư mục `assets/images/`.

### Task 5.4: Bộ Xuất Bản Đóng Gói v2 Offline & An Toàn XSS (`beta/core/export-v2.ts`)
- `exportBetaPortfolioHtml(doc)` & `exportBetaPortfolioZip(doc)`: đóng gói `index.html`, `assets/styles.css`, `assets/images/*`, `projects/project-*.html`, và `portfolio-source.json` (manifest v2).
- Nhúng `buildBetaStandaloneMotionAssets(doc.motion)` (`beta/effects/motion-assets.ts`) để hiệu ứng `blur-fade`, `slide-up`, chuyển cảnh và `prefers-reduced-motion` hoạt động offline 100%.
- **Kiểm soát an toàn URL/SVG**: Áp dụng chặt `safeImgSrc`, `safeHref`, `safeDocxHref`, `safeVideoUrl` (chặn `javascript:`, `vbscript:`, `file:`, `data:text/html`, `//`, `/\`, ký tự điều khiển và SVG chứa `<script>`/`on*=`) trên cả HTML chính và `projects/project-*.html`.
- Bảo toàn parity R1: hiển thị đúng `docxUrl`/`videoUrl` tách biệt, `Conclusion` `bulletShape` (kể cả `'none'`) và `aiTools` tùy chọn, bài không ảnh tràn 100%.

### Task 5.5: Bộ Kiểm Thử Hộp Đen E2E v2 (`beta/tests/` -> `npm.cmd run test:e2e:beta`)
- Cấu hình tại `beta/playwright.config.ts`: `baseURL: 'http://127.0.0.1:3000'`, **`reuseExistingServer: true`**, `testDir: './tests'`.
- Các tầng kiểm thử (`smoke.spec.ts`, `tier1-gallery-preview.spec.ts`, `tier1-create-studio.spec.ts`, `tier1-isolation-r3.spec.ts`, `tier2-boundaries.spec.ts`, `tier3-pairwise.spec.ts`, `tier4-workloads.spec.ts` — 66 test cases (8 smoke + 58 Tiers 1–4)) xác minh luồng `/beta` -> `/beta/preview` -> `/beta/create` -> `/beta/studio`, R1 parity, xuất ZIP offline, cô lập lưu trữ `portfolio_v2_beta_*`, và 0px tràn ngang trên Desktop (`1440×900`) & Mobile (`390×844`).

---

## 4. Tiêu chuẩn nghiệm thu toàn dự án (Final Definition of Done)
- [ ] `npx.cmd tsc --noEmit` (`npm.cmd run typecheck`) hoàn tất 100% không lỗi TypeScript; production build cô lập (dùng thư mục output riêng, KHÔNG ghi đè `.next` đang phục vụ cổng 3000) pass.
- [ ] Luồng nạp `.docx` -> tóm tắt -> bóc ảnh/gen ảnh -> chỉnh sửa -> xuất bản ZIP/HTML hoạt động trơn tru trên cả bản chính (`npm.cmd run test:e2e`) lẫn bản v2 (`npm.cmd run test:e2e:beta`).
- [ ] Kiểm tra R3 xác nhận nhánh `main`, 86 tệp `data/portfolios/`, 1.526 tệp `public/uploads/`, `references/`, `tests/` không có bất kỳ sai lệch hash hay chỉnh sửa trái phép nào.

## 5. Ưu tiên Public/Export/QA & An toàn Vận hành
- Sở hữu public deployment mode: local `/` là Factory; Netlify `/` render portfolio tại root; `/studio`, `/batch` và API tạo nội dung bị chặn trên public, không dựa vào `NODE_ENV`.
- **An toàn cổng 3000 & `.next`**: Luôn dùng `npx.cmd`/`npm.cmd`; Playwright phải giữ `reuseExistingServer: true`. **TUYỆT ĐỐI KHÔNG** kill tiến trình cổng 3000 hay xóa/ghi đè `.next` khi server đang chạy; nếu chạy `next build`, dùng bản sao/output directory cô lập (`DIST_DIR`).
- **Cảnh báo Git / Script deploy**: Script `day-len-vercel.bat` thực thi `git push origin main`. **TUYỆT ĐỐI KHÔNG** chạy `day-len-vercel.bat` hoặc push lên `main` khi đang làm việc trên nhánh `portfolio-v2`.
- ZIP mới phải chạy độc lập và có manifest nguồn phiên bản hóa; nhập lại trong Studio khôi phục đúng portfolio, ảnh và đường dẫn; ZIP cũ thiếu nguồn cần lỗi giải thích rõ.
- Kiểm chứng route split, single/bulk export, round-trip ZIP và media. Ghi đúng test đã chạy, lỗi còn tồn tại và không báo hoàn tất khi chưa có bằng chứng.
- Phối hợp Agent 3 về UI nhập ZIP và Agent 1 về manifest; không thay nội dung portfolio/ngữ cảnh hoặc batch parser.
