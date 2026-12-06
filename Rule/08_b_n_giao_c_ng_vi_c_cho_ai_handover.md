# BẢN BÀN GIAO TOÀN DIỆN DỰ ÁN (PROJECT HANDOVER SPECIFICATION)
> **Dự án**: AI Portfolio Factory (Production Ready)  
> **Thư mục làm việc**: `e:\Vibe code\Porfollio`  
> **Trạng thái cập nhật 06/12/2026**: Các giai đoạn 8–13 và những thay đổi trước đó được ghi trong live progress. Người dùng chưa hài lòng với kết quả hình ảnh và đã duyệt một lượt redesign mới cho đủ 11 portfolio template. Baseline audit hiện hoàn tất, nhưng implementation của lượt redesign mới **chưa bắt đầu**. Active worktree là `C:\Users\Admin\.copilot\session-state\893f4e59-3aa3-4672-860a-d17971447378\files\main-templates` trên branch `main`; worktree đang có nhiều thay đổi chưa commit từ các lượt trước và không được reset/revert.
> **Ngày cập nhật**: 06/12/2026

---

## 1. Hướng dẫn dành cho AI mới tiếp quản (Quickstart for Next AI)

> **Tiếp tục redesign template:** đọc [Rule/10_live_progress_upgrade.md](10_live_progress_upgrade.md) đến mục Giai đoạn 14 và [portfolio-template-redesign.agent.md](../.github/agents/portfolio-template-redesign.agent.md). Baseline và bước tiếp theo đã được ghi rõ ở đó.

Khi một AI mới được đưa vào thư mục này, AI chỉ cần đọc tài liệu này và làm theo các bước sau để tiếp tục phát triển mà không bị mất ngữ cảnh:

1. **Kiểm tra mà không ảnh hưởng server người dùng**:
   ```powershell
   # Typecheck toàn bộ dự án mà không build hay tắt server
   npx tsc --noEmit
   ```
   **LƯU Ý ĐẶC BIỆT QUAN TRỌNG:** Người dùng thường xuyên chạy ứng dụng phục vụ khách hàng trực tiếp trên cổng 3000. **TUYỆT ĐỐI KHÔNG** chạy `npm run build` hoặc dừng server Next.js dev đang chạy vì sẽ gây gián đoạn công việc của người dùng. Next.js có Fast Refresh tự động hot-reload khi chỉnh sửa code.
2. **Giữ server ứng dụng hiện có**:
   ```powershell
   # Chỉ khởi động server mới khi cổng 3000 chưa có listener.
   npm.cmd run dev
   ```
   Nếu cổng 3000 đã có listener thì giữ nguyên process đó; không can thiệp.
3. **Các trang quan trọng**:
   - Studio Canvas: `http://localhost:3000/studio`
   - Batch Ingestion & Packager: `http://localhost:3000/batch`
   - Public Showcase Mẫu: `http://localhost:3000/thu-trang`, `http://localhost:3000/hq`, `http://localhost:3000/tuthivananhportfolio`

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

| Subagent | Đường dẫn File Đặc tả / System Prompt | File mã nguồn trọng tâm (Source Code Paths) | Nhiệm vụ chính |
| :--- | :--- | :--- | :--- |
| **Agent 1: Schema Architect** | • [01_agent_1_template_extractor_schema_architect.md](file:///e:/Vibe%20code/Porfollio/Rule/01_agent_1_template_extractor_schema_architect.md)<br/>• [agent.md](file:///C:/Users/Admin/.gemini/antigravity/brain/945f9ddf-6cf8-43db-b73a-bd225a26720e/.agents/agents/agent-1-schema-architect/agent.md) | • [portfolio.schema.ts](file:///e:/Vibe%20code/Porfollio/src/schema/portfolio.schema.ts)<br/>• [theme.schema.ts](file:///e:/Vibe%20code/Porfollio/src/schema/theme.schema.ts)<br/>• [usePortfolioStore.ts](file:///e:/Vibe%20code/Porfollio/src/store/usePortfolioStore.ts) | Bảo vệ Single Source of Truth của Zod schema; quản lý state Zustand cho việc đổi bố cục, đảo vị trí, thêm bớt biến thể. |
| **Agent 2: Template Engine** | • [02_agent_2_modular_template_engine_visual_block_library.md](file:///e:/Vibe%20code/Porfollio/Rule/02_agent_2_modular_template_engine_visual_block_library.md)<br/>• [agent.md](file:///C:/Users/Admin/.gemini/antigravity/brain/945f9ddf-6cf8-43db-b73a-bd225a26720e/.agents/agents/agent-2-template-engine/agent.md) | • [HeroBlock.tsx](file:///e:/Vibe%20code/Porfollio/src/templates/blocks/HeroBlock.tsx)<br/>• [AboutBlock.tsx](file:///e:/Vibe%20code/Porfollio/src/templates/blocks/AboutBlock.tsx)<br/>• [ProjectsShowcaseBlock.tsx](file:///e:/Vibe%20code/Porfollio/src/templates/blocks/ProjectsShowcaseBlock.tsx)<br/>• [ContactBlock.tsx](file:///e:/Vibe%20code/Porfollio/src/templates/blocks/ContactBlock.tsx)<br/>• [TemplateShell.tsx](file:///e:/Vibe%20code/Porfollio/src/templates/archetypes/TemplateShell.tsx) | Triển khai 6 phong cách Canva (`canva-editorial`, `creative-bold`, `minimal-chic`, `vibrant-student`, `artistic-organic`, `academic-presentation`). |
| **Agent 3: Studio Builder** | • [03_agent_3_visual_studio_builder_theme_customizer_ui.md](file:///e:/Vibe%20code/Porfollio/Rule/03_agent_3_visual_studio_builder_theme_customizer_ui.md)<br/>• [agent.md](file:///C:/Users/Admin/.gemini/antigravity/brain/945f9ddf-6cf8-43db-b73a-bd225a26720e/.agents/agents/agent-3-studio-builder/agent.md) | • [SectionInspector.tsx](file:///e:/Vibe%20code/Porfollio/src/components/studio/SectionInspector.tsx)<br/>• [ThemeCustomizer.tsx](file:///e:/Vibe%20code/Porfollio/src/components/studio/ThemeCustomizer.tsx)<br/>• [AvatarFrame.tsx](file:///e:/Vibe%20code/Porfollio/src/components/visual-primitives/AvatarFrame.tsx)<br/>• [InlineEditableText.tsx](file:///e:/Vibe%20code/Porfollio/src/components/studio/InlineEditableText.tsx) | Phụ trách giao diện Studio, kéo thả (@dnd-kit) thẻ thông tin, đổi layout từng section, upload chân dung và khung viền. |
| **Agent 4: AI & DOCX Pipeline** | • [04_agent_4_ai_content_generator_vision_cloner_mass_production_engine.md](file:///e:/Vibe%20code/Porfollio/Rule/04_agent_4_ai_content_generator_vision_cloner_mass_production_engine.md)<br/>• [agent.md](file:///C:/Users/Admin/.gemini/antigravity/brain/945f9ddf-6cf8-43db-b73a-bd225a26720e/.agents/agents/agent-4-ai-docx-pipeline/agent.md) | • [docx-parser.ts](file:///e:/Vibe%20code/Porfollio/src/services/docx/docx-parser.ts)<br/>• [gemini-service.ts](file:///e:/Vibe%20code/Porfollio/src/services/ai/gemini-service.ts)<br/>• [route.ts (DOCX Ingest)](file:///e:/Vibe%20code/Porfollio/src/app/api/docx-ingest/route.ts) | Xử lý bóc tách file DOCX bài tập, tóm tắt tự động bài học, sinh ảnh AI minh họa bài giảng. |
| **Agent 5: Export & QA Assurance** | • [05_agent_5_publisher_static_exporter_automated_qa.md](file:///e:/Vibe%20code/Porfollio/Rule/05_agent_5_publisher_static_exporter_automated_qa.md)<br/>• [agent.md](file:///C:/Users/Admin/.gemini/antigravity/brain/945f9ddf-6cf8-43db-b73a-bd225a26720e/.agents/agents/agent-5-export-qa/agent.md) | • [zip-exporter.ts](file:///e:/Vibe%20code/Porfollio/src/services/export/zip-exporter.ts)<br/>• [portfolio-factory.spec.ts](file:///e:/Vibe%20code/Porfollio/tests/portfolio-factory.spec.ts) | Đóng gói ZIP độc lập chạy offline (HTML/CSS thuần + assets) và duy trì bộ kiểm thử tự động 10/10 test case. |

---

## 3. Quy trình Gọi Subagent trong Antigravity (Invocation Reference)

Khi AI tiếp quản cần phân chia công việc cho subagent thông qua lệnh `invoke_subagent`, sử dụng mẫu gọi sau:

```typescript
// Ví dụ: Gọi Agent 3 sửa đổi phần Studio Drag & Drop
invoke_subagent({
  TypeName: "agent-3-studio-builder",
  Role: "Studio Builder UI Specialist",
  Prompt: "Nhiệm vụ: Cập nhật component @dnd-kit trong SectionInspector và AboutBlock. Tham khảo tài liệu tại Rule/03_agent_3_visual_studio_builder_theme_customizer_ui.md"
});
```

---

## 4. Các quy tắc quan trọng cần tuân thủ (Rules for Next AI)

1. **Windows PowerShell Commands**:
   - Luôn sử dụng đuôi `.cmd` khi gọi CLI trên Windows: `npx.cmd`, `npm.cmd`, `node.cmd`.
2. **Giữ server local đang phục vụ**:
   - Không dừng process hoặc giải phóng cổng 3000 nếu người dùng chưa yêu cầu.
   - Dùng server đang chạy cho kiểm tra trình duyệt. Nếu cần build production, dùng output directory riêng để không ghi đè `.next` mà server local đang dùng.
   - Nếu port 3000 bận, không kill process; chọn port khác hoặc dừng ở kiểm tra không cần server.
3. **Tiêu chí Đề thi INF2501 (Rubric Compliance)**:
   - Phần **About**: Có các mục tiêu học phần (`Mục tiêu học tập & phát triển (INF2501)`) và mục tiêu portfolio; không hiển thị video giới thiệu bản thân.
   - Phần **Projects**: Chi tiết bài tập phải đủ 3 phần (Mục tiêu bài học, Ý tưởng sư phạm, Sản phẩm & Công cụ).
   - Phần **Contact**: Hiển thị lời cảm ơn và thông tin học phần tại footer; không hiển thị bảng kê khai công cụ AI.
4. **Selector Playwright không được phá vỡ**:
   - Không được xóa các `id` chuẩn: `#hero`, `#about`, `#projects`, `#contact`.
   - Giữ nguyên các test id: `data-testid="swap-about-layout"`, `data-testid="avatar-portrait-image"`, v.v.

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

- **Root routing:** local `/` là AI Portfolio Factory. Netlify `/` render portfolio mẫu trực tiếp, không đổi URL sang `/nguyenngocdiepportfolio`. `next.config.mjs` đóng gói cờ `PORTFOLIO_PUBLIC_ONLY`; `PORTFOLIO_PUBLIC_ONLY=true/false` override, mặc định theo `NETLIFY=true`. Không dựa vào `NODE_ENV` vì `next start` local cũng chạy production mode.
- **Public-only routes:** Netlify chặn `/studio`, `/batch` bằng route layouts và chặn API riêng bằng guard tại route handler; `src/middleware.ts` là lớp bổ sung. `/api/export` được giữ cho public download. Nếu thêm API mới, Agent 5 phải phân loại public/private và cập nhật guard/test.
- **Batch:** job/file/kết quả lưu trong IndexedDB, có trạng thái và retry riêng; một DOCX có thể chứa nhiều bài, nhiều DOCX tạo portfolio tách theo file, và người dùng chọn từng bài trước khi chạy. Hỗ trợ folder/CSV, ghép theo đường dẫn/tên file/vị trí dự phòng, tiếp tục discovery sau refresh.
- **DOCX Studio import:** có thể chọn một file chứa nhiều bài hoặc nhiều file của các bài khác nhau; mỗi file vẫn có thể chứa nhiều bài. Kết quả được nhóm theo file nguồn, cho tìm/lọc/chọn từng bài trước khi nhập.
- **Local drafts:** bản nháp, undo/redo, ảnh thư viện và batch recovery ở trình duyệt cục bộ; không tự ghi portfolio lên server khi auto-save. Dùng backup JSON để chuyển/khôi phục trên máy khác.
- **ZIP round-trip:** `portfolio-source.json` có manifest phiên bản hóa và dữ liệu nguồn; E2E đã export → import vào Studio → sửa nội dung/ảnh → export lại, rồi mở bản ZIP offline và xác minh CSS, ảnh, trang bài tập và liên kết DOCX. ZIP cũ thiếu manifest báo lý do rõ.
- **Git:** remote `origin` đã được gỡ; `.git` và commit history vẫn còn. Chưa push hoặc gắn repo mới. File chưa track `das` thuộc workspace người dùng và không được sửa/xóa.
- **Kiểm thử và server:** focused Playwright cho routing, Batch/DOCX, draft recovery, quota, image library và ZIP round-trip; typecheck và public/local production builds cô lập pass. Local server cổng 3000 được giữ nguyên khi làm việc. Hạng mục ngoài repo duy nhất còn chờ là deploy preview Netlify thực tế; xem live progress để biết chính xác lệnh kiểm tra cuối.

## 7. Handover 06/12/2026 — Redesign 11 portfolio templates

- **Mục tiêu đã duyệt:** redesign 11 portfolio templates và shared visual blocks cần thiết. Giữ nguyên Factory, Batch, Studio shell; Studio editing vẫn phải hoạt động. Mỗi template cần có composition, hierarchy, media treatment và motion có chủ đích; không áp một skin chung hoặc sao chép site tham khảo.
- **Yêu cầu trước đó cần bảo toàn:** công cụ/kỹ năng có thể sắp xếp và xóa trong Studio; nhóm kỹ năng có thể bật/tắt; không đưa bảng kê khai công cụ AI hoặc video intro vào public/ZIP. Motion đã được tích hợp ở các phase trước; redesign này không thêm dependency mới.
- **Tiến độ thật:** baseline audit đã hoàn tất; `FolioFlowTemplate` đã được tái cấu trúc theo reference-led art direction và là template reference đầu tiên được hoàn tất implementation trong lượt này. Kết quả audit và checkpoint nằm trong [Rule/10, Giai đoạn 14](10_live_progress_upgrade.md) và [task-R1-report.md](../.superpowers/sdd/plan/task-R1-report.md).
- **Agent tiếp quản:** dùng [portfolio-template-redesign.agent.md](../.github/agents/portfolio-template-redesign.agent.md); agent này nhắc lại scope, file ownership, test bar và bước kế tiếp.
- **Code boundary:** Agent 2 chỉ sửa `src/engine/**/*`, `src/templates/**/*`, `src/components/visual-primitives/**/*`. Tests phối hợp Agent 5 trong `tests/**/*`. Không sửa schema, Studio state/UI, parser, Batch API, exporter, `src/app/globals.css`, hoặc nội dung portfolio.
- **Kiến trúc cần nhớ:** năm template reference có renderer riêng; sáu template academic hiện dùng `TemplateShell.tsx` cùng `HeroBlock.tsx`/`archetypeStyles.ts` và shared blocks. Không tạo renderer mới chỉ vì giả định file đó đã tồn tại.
- **Môi trường:** bảo toàn cả worktree `main` tại `C:\Users\Admin\.copilot\session-state\893f4e59-3aa3-4672-860a-d17971447378\files\main-templates` và checkout `portfolio-v2` tại `E:\Vibe code\Porfollio`. Không commit/push/merge/deploy. Không dừng hoặc build đè server người dùng trên cổng 3000; preview và các draft đang mở trên 3220/3222 cũng không được restart hoặc thao tác ngoài kiểm thử đã cách ly.
- **Đã hoàn tất 06/12/2026 — FolioFlow:** `src/templates/archetypes/FolioFlowTemplate.tsx` giữ schema/anchors/modal/Studio callbacks/visual primitives; `src/templates/archetypes/FolioFlowScrollStage.tsx` hoàn thiện sân khấu ghim `#tun`, sáu thẻ 3D 704×350px chỉ có nội dung chữ, không thumbnail/nút chi tiết, counter `06 / 06` và pha process cream/cobalt. Các project spread giữ `MediaFrame`, ảnh desktop 660×495px và nút mở modal chi tiết. Header giữ nav FolioFlow với nhãn gọn, chia trái (tên), giữa (liên kết), phải (điều khiển); nav TOC chung bị ẩn để tránh trùng trong preview/public, drawer mục lục vẫn hoạt động. CSS chuyển sang `style jsx global` để tránh text hydration mismatch. `src/components/motion/PortfolioMotionPrimitives.tsx` cung cấp reveal/stagger reduced-motion-aware. Font Cormorant Garamond và Plus Jakarta Sans đã có trong `src/app/layout.tsx`.
- **Kiểm chứng cuối:** `npx.cmd playwright test tests/v1-template-design.spec.ts tests/motion-experience.spec.ts tests/public-portfolio-mobile-overflow.spec.ts` **15/15 pass**; `npx.cmd tsc --noEmit` exit 0; `git diff --check` exit 0 (chỉ cảnh báo line ending LF/CRLF có sẵn). Regression tests xác nhận public hydration sạch, archive không ảnh/nút, detail modal còn hoạt động ở project spread, nav header visible/không chồng tại desktop, TOC chung bị ẩn. Preview desktop 1440×900 xác nhận stage pinned ở `top: 0`, process palette cream/cobalt, counter `06 / 06`; preview mobile 390×844 dùng fallback tĩnh và không tràn ngang.
- **Hoàn tất 06/12/2026 — Fullscreen Assignment Detail:** [AssignmentDetailModal.tsx](../src/templates/blocks/AssignmentDetailModal.tsx) đã có bố cục riêng khi bật toàn màn hình: desktop dùng tỉ lệ 5/7 cho minh chứng/nội dung thay vì chia đôi 6/6, ảnh chuyển sang khung 16:10, cột minh chứng sticky, header lớn hơn và badge nguồn dùng icon Lucide thay emoji. Thêm regression test 1440px trong [v1-template-design.spec.ts](../tests/v1-template-design.spec.ts). `npx.cmd tsc --noEmit` pass; focused FolioFlow **9/9 pass**.
- **Trích xuất tham khảo FolioFlow 06/12/2026:** chạy lại Playwright motion extraction cho URL FolioFlow ở CSS viewport 1440×900, mở entry gate trước khi ghi hình, cuộn 800 px mỗi bước và chờ 650 ms. Đã tạo mới 23 ảnh viewport (PNG 2880×1800 do `deviceScaleFactor: 2`) và `refs/ref-01/motion-spec.json` chứa CSS variables, keyframes, active animations, hover deltas và scroll probes. Xác nhận ảnh đầu/cuối, URL trong báo cáo và số lượng ảnh; không đọc raw HTML/DOM, không dùng full-page screenshot, không sửa code dự án. Link tham khảo 2 và 3 vẫn chưa xử lý.
- **Bước tiếp theo:** triển khai tuần tự renderer tiếp theo theo Giai đoạn 14; ưu tiên `ContourTelemetryTemplate` vì audit ghi nhận portrait/card có thể chạm headline ở 1440px, sau đó là Studio Atelier/Cyber Lanyard/Kinetic Gallery, cuối cùng là sáu academic template. Trong lượt FolioFlow này không chỉnh sửa `data/portfolios/` hoặc `data/docx-files/`, không build đè `.next`, không commit/push/merge/deploy.
