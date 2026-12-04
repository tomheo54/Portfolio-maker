# BẢN BÀN GIAO TOÀN DIỆN DỰ ÁN (PROJECT HANDOVER SPECIFICATION)
> **Dự án**: AI Portfolio Factory (Bản chính `main`) & **Portfolio v2** (Nhánh `portfolio-v2` / thư mục `beta/`)  
> **Thư mục làm việc**: `e:\Vibe code\Porfollio`  
> **Trạng thái cập nhật**: Giai đoạn 8–11 đã hoàn thành trên `main` (cung cấp script `day-len-vercel.bat` — *chỉ đẩy lên `origin main`, tuyệt đối KHÔNG chạy trên `portfolio-v2`*; bảo toàn 86 hồ sơ `data/portfolios/` và 1.526 tệp `public/uploads/`). Hiện đang triển khai **Giai đoạn 12 (Portfolio v2)** trên nhánh **`portfolio-v2`** trong thư mục **`beta/`** theo tài liệu kiến trúc `beta/ARCHITECTURE_AND_TOPFOLIO.md` (kế thừa 19 mẫu `temp` + 6 archetype bài tập TopFolio = 25 mẫu, R1 đầy đủ, R3 không đụng bản chính).  
> **Remote `origin`**: Đang kết nối tới `https://github.com/tomheo54/Portfolio-maker` (tuyệt đối không push/sửa `main` khi làm việc trên `portfolio-v2`).

---

## 1. Hướng dẫn dành cho AI mới tiếp quản (Quickstart for Next AI)

> **Tiếp tục upgrade đang chạy:** đọc [Rule/10_live_progress_upgrade.md](10_live_progress_upgrade.md), [Rule/07_master_task_checklist.md](07_master_task_checklist.md) (Giai đoạn 12) và `beta/ARCHITECTURE_AND_TOPFOLIO.md` trước để lấy trạng thái gần nhất, ranh giới R3 và việc còn lại.

Khi một AI mới được đưa vào thư mục này, AI chỉ cần đọc tài liệu này và làm theo các bước sau để tiếp tục phát triển mà không bị mất ngữ cảnh:

1. **Kiểm tra nhánh Git & TypeScript mà không ảnh hưởng server người dùng**:
   ```powershell
   # Xác nhận đang đứng đúng nhánh portfolio-v2 (KHÔNG sửa nhánh main)
   git branch --show-current
   # Typecheck toàn bộ dự án (gồm @beta/*) mà không build đè hay tắt server
   npx.cmd tsc --noEmit
   # Chạy E2E cô lập cho v2 (dùng reuseExistingServer: true trên 127.0.0.1:3000)
   npm.cmd run test:e2e:beta
   ```
   **LƯU Ý ĐẶC BIỆT QUAN TRỌNG:** Người dùng thường xuyên chạy ứng dụng trực tiếp trên cổng 3000. **TUYỆT ĐỐI KHÔNG** xóa/ghi đè `.next`, không chạy `npm.cmd run build` đè vào `.next` đang phục vụ hoặc dừng server Next.js dev đang chạy. Next.js có Fast Refresh tự động hot-reload khi chỉnh sửa code.
2. **Giữ server ứng dụng hiện có**:
   ```powershell
   # Chỉ khởi động server mới khi cổng 3000 chưa có listener.
   npm.cmd run dev
   ```
   Nếu cổng 3000 đã có listener thì giữ nguyên process đó; dùng `reuseExistingServer: true` trong Playwright.
3. **Các trang quan trọng**:
   - **Portfolio v2 (`portfolio-v2` / `beta/`)**:
     - Visual Template Gallery: `http://localhost:3000/beta`
     - Interactive Preview Shell: `http://localhost:3000/beta/preview`
     - Guided 3-Step Creation Wizard: `http://localhost:3000/beta/create`
     - Modular v2 Studio: `http://localhost:3000/beta/studio`
   - **Bản chính (`main` — Read-Only trên `portfolio-v2`)**:
     - Studio Canvas: `http://localhost:3000/studio`
     - Batch Ingestion & Packager: `http://localhost:3000/batch`
     - Public Showcase Mẫu thực tế trên đĩa: `http://localhost:3000/portfolio-mau-hoan-chinh`, `http://localhost:3000/portfolio-mau-public`

---

## 2. Đường Dẫn Chi Tiết Của Các Subagents (Antigravity & Project Subagents)

Dự án kết hợp **5 Subagents chuyên trách của dự án (Project-level)** với **3 Subagents tích hợp sẵn của Antigravity (Built-in Agents)**:

```mermaid
graph TD
    User([Người dùng / Điều phối viên]) --> Orch[Antigravity Orchestrator]

    subgraph Builtin["Antigravity Built-in Capabilities"]
        SelfAgent["self (Full-capability Worker)"]
        ResearchAgent["research (Đọc docs, survey mã nguồn)"]
        BrowserAgent["browser (Kiểm tra tương tác UI)"]
    end

    subgraph ProjectAgents["Project Specialized Subagents"]
        A1["Agent 1: Schema Architect"]
        A2["Agent 2: Template Engine"]
        A3["Agent 3: Studio Builder"]
        A4["Agent 4: AI & DOCX Pipeline"]
        A5["Agent 5: Export & QA Assurance"]
    end

    Orch --> Builtin
    Orch --> ProjectAgents
```

### Bảng Chi Tiết & Đường Dẫn Subagents:
> **Quy tắc R3 trên `portfolio-v2`**: Toàn bộ đường dẫn trong `src/` (trừ thin wrappers `src/app/beta/**`) là **Protected / Read-Only**; mọi chỉnh sửa tính năng v2 thực hiện trong phần **`beta/`** tương ứng của từng Agent.

| Subagent | Tài liệu Đặc tả trong Repo | Mã nguồn Bản chính (`src/` — Read-Only trên `portfolio-v2`) & Bản v2 (`beta/`) | Nhiệm vụ chính |
| :--- | :--- | :--- | :--- |
| **Agent 1: Schema Architect** | `Rule/01_agent_1_template_extractor_schema_architect.md` | • **v1**: `src/schema/portfolio.schema.ts` (19 `temp`), `theme.schema.ts`, `docx-ingestion.schema.ts`, `portfolio-archive.schema.ts`<br/>• **v2**: `beta/core/types.ts` (25 `BetaArchetypeId`), `beta/core/catalog.ts`, `beta/ARCHITECTURE_AND_TOPFOLIO.md` | Bảo vệ Single Source of Truth của Zod schema & hợp đồng dữ liệu v2 (`BetaPortfolioDocument`, `BetaMotionConfig`), không sở hữu Zustand stores. |
| **Agent 2: Template Engine** | `Rule/02_agent_2_modular_template_engine_visual_block_library.md` | • **v1**: `src/templates/blocks/` (`HeroBlock.tsx`, `AboutBlock.tsx`, `ProjectsShowcaseBlock.tsx`, `ContactBlock.tsx`), `TemplateShell.tsx`, `src/components/visual-primitives/AvatarFrame.tsx`<br/>• **v2**: `beta/templates/**/*` (`TempArchetypeBridge`, 6 TopFolio archetypes, `BetaTemplateMiniature`), `beta/effects/**/*` | Triển khai 19 `temp` archetypes (`src/templates/`) + 6 TopFolio assignment archetypes (`beta/templates/`) = 25 mẫu, cùng động cơ hiệu ứng/chuyển cảnh `beta/effects/`. |
| **Agent 3: Studio Builder** | `Rule/03_agent_3_visual_studio_builder_theme_customizer_ui.md` | • **v1**: `src/store/usePortfolioStore.ts`, `src/components/studio/` (`SectionInspector.tsx`, `ThemeCustomizer.tsx`, `InlineEditableText.tsx`), `src/services/browser/`<br/>• **v2**: `beta/core/store.ts`, `beta/core/storage.ts`, `beta/studio/**/*`, `beta/routes/**/*`, `src/app/beta/**` | Sở hữu Zustand store (`usePortfolioStore.ts`, `beta/core/store.ts`), giao diện Gallery (`/beta`), Preview (`/beta/preview`), 3-Step Wizard (`/beta/create`), Studio (`/beta/studio`) và lưu trữ cô lập `portfolio_v2_beta_*`. |
| **Agent 4: AI & DOCX Pipeline** | `Rule/04_agent_4_ai_content_generator_vision_cloner_mass_production_engine.md` | • **v1**: `src/services/docx/docx-parser.ts`, `src/services/ai/summarize-assignments.ts`, `src/services/ai/image-generator.ts`, `src/app/api/docx-ingest/route.ts`<br/>• **v2**: `beta/core/docx-adapter.ts` | Xử lý bóc tách file DOCX bài tập, tóm tắt tự động bài học, sinh ảnh AI minh họa, và adapter nạp DOCX bảo toàn bố cục cho `/beta/create`. |
| **Agent 5: Export & QA Assurance** | `Rule/05_agent_5_publisher_static_exporter_automated_qa.md` | • **v1**: `src/services/export/zip-exporter.ts`, `src/services/deployment/public-mode.ts`, `tests/*.spec.ts`<br/>• **v2**: `beta/core/export-v2.ts`, `beta/tests/*.spec.ts`, `beta/playwright.config.ts` | Đóng gói HTML/ZIP offline (kèm motion parity & XSS URL sanitization) và duy trì cả bộ hồi quy bản chính (`tests/`) lẫn bộ hộp đen v2 (`beta/tests/` — 66 test cases (8 smoke + 58 Tiers 1–4), `npm.cmd run test:e2e:beta`). |

---

## 3. Quy trình Gọi Subagent trong Antigravity (Invocation Reference)

Khi AI tiếp quản cần phân chia công việc cho subagent thông qua lệnh `invoke_subagent`, sử dụng mẫu gọi sau:

```typescript
// Ví dụ: Gọi Agent 3 sửa đổi phần Studio Inspector trong beta/
invoke_subagent({
  TypeName: "agent-3-studio-builder",
  Role: "Studio Builder UI Specialist",
  Prompt: "Nhiệm vụ: Cập nhật panel điều khiển trong beta/studio/editor/ProjectsInspectorPanel.tsx (hoặc SectionInspector.tsx trên main). KHÔNG sửa src/templates/blocks/AboutBlock.tsx (thuộc Agent 2). Tham khảo Rule/03_agent_3_visual_studio_builder_theme_customizer_ui.md"
});
```

---

## 4. Các quy tắc quan trọng cần tuân thủ (Rules for Next AI)

0. **Bảo toàn tuyệt đối bản chính & bài đã xuất (R3 — Bắt buộc trên `portfolio-v2`)**:
   - Mọi công việc Portfolio v2 nằm trên nhánh git `portfolio-v2` trong thư mục `beta/`, thin wrappers `src/app/beta/**` và `Rule/`.
   - **TUYỆT ĐỐI KHÔNG** sửa nhánh `main`, `src/` (ngoài `src/app/beta/**`), `data/portfolios/` (86 tệp), `public/uploads/` (1.526 tệp), `public/presets/`, `references/`, `tests/`, hay `portfolio-studio-*` storage keys.
   - Bản v2 chỉ dùng IndexedDB `portfolio_v2_beta_drafts_db` và `localStorage` tiền tố `portfolio_v2_beta_*`.
   - **TUYỆT ĐỐI KHÔNG** chạy `day-len-vercel.bat` trên nhánh `portfolio-v2` (script này thực thi `git push origin main`).
1. **Windows PowerShell Commands**:
   - Khi gọi CLI npm/npx trên Windows PowerShell luôn dùng đuôi `.cmd` (`npx.cmd`, `npm.cmd`); với Node.js dùng `node` / `node.exe`.
2. **Giữ server local đang phục vụ & an toàn `.next`**:
   - Không dừng process hoặc giải phóng cổng 3000 nếu người dùng chưa yêu cầu; không xóa/ghi đè `.next` (`Remove-Item .next` / `rm -rf .next`) khi server đang chạy.
   - Playwright dùng `reuseExistingServer: true` trên server cổng 3000 đang chạy (`beta/playwright.config.ts`). Nếu cần build production, dùng output directory riêng để không ghi đè `.next`.
3. **Tiêu chí Đề thi INF2501 & Quy tắc Video / AI (R1 Parity)**:
   - Phần **About**: Có các mục tiêu học phần (`Mục tiêu học tập & phát triển (INF2501)`) và mục tiêu portfolio; `introVideoUrl` chỉ giữ tùy chọn tương thích schema và **không** render video giới thiệu bản thân trong `AboutBlock`.
   - Phần **Projects**: Chi tiết bài tập đủ 3 phần (Mục tiêu bài học, Ý tưởng sư phạm, Sản phẩm & Công cụ); **hỗ trợ `mediaType: 'image' | 'video'` và `videoUrl` tách biệt hoàn toàn với `docxUrl` và `links[]`**; bài tập không có ảnh/video tự động tràn rộng 100% không khung nét đứt.
   - Phần **Contact / Conclusion**: Contact footer hiển thị lời cảm ơn và thông tin học phần/giảng viên (không hiển thị bảng kê khai công cụ AI tại Contact footer); `Conclusion.aiTools` là tùy chọn và hỗ trợ `bulletShape: 'none'`.
4. **Selector Playwright không được phá vỡ**:
   - Bản chính: giữ nguyên `#hero`, `#about`, `#projects`, `#contact` và `data-testid="swap-about-layout"`, `data-testid="avatar-preview-img"`, v.v.
   - Bản v2 (`beta/`): giữ nguyên bộ selector trong `beta/tests/fixtures/beta-selectors.ts` (`data-testid="beta-*"`).

---

## 5. Cập nhật nội dung portfolio gần nhất (12/11/2026)

- Thanh điều hướng và tiêu đề hiển thị bên trong Section cùng lấy từ `section.title` người dùng nhập; nếu rỗng, nhãn điều hướng quay về mặc định theo loại Section. Logic nhãn nằm trong `src/templates/archetypes/TemplateShell.tsx`; các block nội dung cũng render `section.title`.
- Section Projects trước đây thiếu trường chỉnh sửa tiêu đề trong Studio; đã thêm ô `Tiêu đề mục` để đổi toàn bộ heading như “Project • 06 Bài Tập Thực Hành”, đồng thời cập nhật nhãn điều hướng.
- Phần Footer trong Studio cho phép sửa tên hiển thị, căn trái/giữa/phải, ngành/chức danh và tên trường. Tên và ngành/chức danh đồng bộ với hồ sơ chủ nhân và Hero; tên trường lưu trong `ContactSection.courseInfo.institution` để hiển thị trên trang và ZIP export.
- Email hiển thị tại Contact có thể sửa trong Inspector; email được cập nhật tại `AboutSection.contactInfo.email`, là nguồn dùng chung cho nút mailto trên trang và ZIP export.
- Tags từng bài tập có thể sửa, thêm và xóa trong Inspector; cập nhật `ProjectItem.tags` để đồng bộ lên thẻ bài tập và trang chi tiết.
- Tag nhanh Hero có thể sửa trực tiếp trên canvas; trong chế độ Studio có nút thêm/xóa ngay cạnh các tag. Kết quả & điểm nhấn (`keyTakeaways`) và thẻ thông tin (`metrics`, ví dụ Quy trình/Công cụ) của bài tập đều hỗ trợ chỉnh sửa, thêm và xóa.
- Khi cập nhật tên, vị trí tên, MSSV hoặc lớp, giữ nguyên tên trường đã nhập; không ghi đè bằng giá trị mặc định.
- Các thay đổi Studio ở `src/components/studio/SectionInspector.tsx`; schema footer ở `src/schema/portfolio.schema.ts`; hiển thị và ZIP export ở `src/templates/blocks/ContactBlock.tsx` và `src/services/export/zip-exporter.ts`.
- Xác minh gần nhất: `npx.cmd tsc --noEmit` và `npm.cmd run build` thành công; E2E `Projects section title updates its heading and navigation label`, `Contact email is editable and updates its displayed mail link`, `Project tags can be edited, added, and removed`, `Project information chips can be edited, added, and removed`, và test Hero tags đều pass. Test thẻ thông tin báo pass nhưng Playwright runner treo trong teardown và đã được dừng sau khi assertion hoàn tất. E2E Test 7C vẫn chưa tới phần kiểm tra Footer do lỗi assertion họa tiết Projects; chưa tuyên bố toàn bộ E2E đạt.

## 6. Handover vận hành và nâng cấp (13/11/2026)

- **Root routing:** local `/` là AI Portfolio Factory. Netlify `/` render portfolio mẫu trực tiếp, không đổi URL sang slug (slug mẫu thực tế hiện có là `/portfolio-mau-hoan-chinh`). `next.config.mjs` đóng gói cờ `PORTFOLIO_PUBLIC_ONLY`; `PORTFOLIO_PUBLIC_ONLY=true/false` override, mặc định theo `NETLIFY=true`. Không dựa vào `NODE_ENV` vì `next start` local cũng chạy production mode.
- **Public-only routes:** Netlify chặn `/studio`, `/batch` bằng route layouts và chặn API riêng bằng guard tại route handler; `src/middleware.ts` là lớp bổ sung. `/api/export` được giữ cho public download. Nếu thêm API mới, Agent 5 phải phân loại public/private và cập nhật guard/test.
- **Batch:** job/file/kết quả lưu trong IndexedDB, có trạng thái và retry riêng; một DOCX có thể chứa nhiều bài, nhiều DOCX tạo portfolio tách theo file, và người dùng chọn từng bài trước khi chạy. Hỗ trợ folder/CSV, ghép theo đường dẫn/tên file/vị trí dự phòng, tiếp tục discovery sau refresh.
- **DOCX Studio import:** có thể chọn một file chứa nhiều bài hoặc nhiều file của các bài khác nhau; mỗi file vẫn có thể chứa nhiều bài. Kết quả được nhóm theo file nguồn, cho tìm/lọc/chọn từng bài trước khi nhập.
- **Local drafts:** bản nháp, undo/redo, ảnh thư viện và batch recovery ở trình duyệt cục bộ; không tự ghi portfolio lên server khi auto-save. Dùng backup JSON để chuyển/khôi phục trên máy khác.
- **ZIP round-trip:** `portfolio-source.json` có manifest phiên bản hóa và dữ liệu nguồn; E2E đã export → import vào Studio → sửa nội dung/ảnh → export lại, rồi mở bản ZIP offline và xác minh CSS, ảnh, trang bài tập và liên kết DOCX. ZIP cũ thiếu manifest báo lý do rõ.
- **Git:** `origin` đang trỏ tới `https://github.com/tomheo54/Portfolio-maker` (Giai đoạn 8 từng tạm ngắt kết nối và Giai đoạn 11 đã nối lại). Khi phát triển trên `portfolio-v2`, tuyệt đối **không** push hoặc sửa nhánh `main`, không chạy `day-len-vercel.bat`. File chưa track `das` thuộc workspace người dùng và không được sửa/xóa.
- **Kiểm thử và server:** focused Playwright cho routing, Batch/DOCX, draft recovery, quota, image library và ZIP round-trip; typecheck và public/local production builds cô lập pass. Local server cổng 3000 được giữ nguyên khi làm việc. Hạng mục ngoài repo duy nhất còn chờ cho bản chính là deploy preview Netlify thực tế; xem live progress để biết chính xác lệnh kiểm tra cuối.

---

## 7. Handover Portfolio v2 (`portfolio-v2` / `beta/`)

- **Kiến trúc Hybrid Mô-đun (`beta/ARCHITECTURE_AND_TOPFOLIO.md`)**: Tái sử dụng read-only `src/schema/`, `src/services/docx/`, `src/services/ai/`, `src/templates/` (19 mẫu `temp`) và xây nhân v2 sạch trong `beta/` (`core/`, `effects/`, `templates/`, `studio/`, `routes/`, `tests/`) gắn qua 4 thin wrappers `src/app/beta/**` (`@beta/*` trong `tsconfig.json`, `./beta/**/*.{js,ts,jsx,tsx,mdx}` trong `tailwind.config.ts`).
- **Chuyển hóa TopFolio (`https://topfolio.net/#mau`, ma trận A1–A6)**:
  - **25 mẫu**: giữ đủ **19 mẫu `temp`** (gồm `medical-ruby`) + **6 archetype bài tập cá nhân** (`assignment-dossier`, `study-scrapbook`, `swiss-casestudy`, `academic-bento`, `editorial-magazine`, `academic-print-cv`), loại bỏ hoàn toàn bảng giá SaaS, đăng ký/OAuth, subdomain `.topfolio.net`, WebGL nặng và hack `zoom: 0.86`.
  - **4 màn hình v2**: `/beta` (Gallery lọc Lĩnh vực × Bố cục, `.hsw`, thẻ trình duyệt 16:10 `scale(0.4)`), `/beta/preview` (Desktop/Tablet/Mobile, `1440×900`/`1920×1080`/`1280×800`, `Chạy lại hiệu ứng`, Fullscreen, Section Jump Chips `.hsw`, Trước/Sau), `/beta/create` (3 bước với `preserve-theme`), `/beta/studio` (Split-screen Canvas–Inspector + `MotionInspectorPanel`).
- **Kiểm thử & Bàn giao v2**:
  - Bộ E2E hộp đen `beta/tests/` gồm **66** test cases (8 smoke + 58 Tiers 1–4) chạy qua `npm.cmd run test:e2e:beta` (`beta/playwright.config.ts` với `reuseExistingServer: true`).
  - Bảo toàn R1 + R3 (1.645 tệp baseline `data/`, `public/`, `references/`, nhánh `main`, lưu trữ cô lập `portfolio_v2_beta_*`).
