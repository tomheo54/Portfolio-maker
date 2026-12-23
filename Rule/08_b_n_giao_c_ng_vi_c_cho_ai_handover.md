# Portfolio Factory — Handover

Cập nhật: 09/12/2026

| Hạng mục | Trạng thái |
|---|---|
| Workspace | `E:\Vibe code\Porfollio`, branch `main`; không có worktree `main-templates` đang checkout. |
| Source rules | `AGENTS.md` là luật dự án duy nhất; `CLAUDE.md` là entry-point Claude Code. Startup được tối ưu: không đọc lại toàn bộ tài liệu mỗi prompt; chỉ nạp phần liên quan. |
| Context | Giữ checkpoint ngắn gồm goal/scope/constraints/verification/next step. Dùng `/compact` khi context dài hoặc đổi task, không compact máy móc mỗi prompt. |
| Skills | Dùng skill adapter chỉ khi phù hợp; đọc entry và references bắt buộc, không load catalog/bundle toàn bộ. `reanimate`/`taste` global chỉ dùng khi trigger. |
| MCP/plugins | Chỉ gọi MCP hẹp khi tool liên quan sẵn có và hữu ích hơn local search. Không enumerate toàn bộ tools, cài/configure MCP/plugin/package/hook nếu chưa được yêu cầu. |
| Safety | Bảo toàn thay đổi người dùng; không reset/clean/revert/commit/push/merge/deploy nếu chưa yêu cầu. Không restart port `3000`, `3220`, `3222`; không build đè `.next`. |
| Hạn chế test | `npm run check:templates` kiểm tra parse TS/TSX và duplicate bindings với chi phí thấp; chạy trước sau sửa template. Chỉ chạy `npm run typecheck`, E2E/Playwright, lint hoặc build khi người dùng yêu cầu. |
| Template scope | Với redesign Giai đoạn 14, chỉ sửa `src/engine/**/*`, `src/templates/**/*`, `src/components/visual-primitives/**/*`, test phối hợp dưới `tests/**/*`. Đọc `Rule/10_live_progress_upgrade.md` khi task chạm redesign. |
| Product contracts | Giữ `#hero`, `#about`, `#projects`, `#contact`, test IDs, reduced-motion và public/ZIP exclusions cho AI-tool inventory/intro video. Không sửa `data/portfolios/` hoặc `data/docx-files/`. |
| Tình trạng code gần nhất | Các thay đổi có trước task này trong `AGENTS.md`, `CLAUDE.md`, `src/scripts/extract-deep-ref.ts`, `FolioFlowTemplate.tsx`, `KineticGalleryTemplate.tsx`, `tests/v1-template-design.spec.ts`, cùng dữ liệu người dùng được bảo toàn. Task hiện tại: CyberLanyard chỉ hiện % ở Skills Frame `progress-bars`, Education render đủ variant, và nav glass được làm gọn/nhẹ hơn. |
| Bước tiếp theo | Người dùng kiểm tra nav glass CyberLanyard cùng skills/education variants; chỉ chạy Playwright/E2E nếu được yêu cầu. |

## Files updated in this handover

- `AGENTS.md`: khởi động theo scope, tối ưu nạp skill/MCP và context.
- `CLAUDE.md`: entry point Claude Code và cách compact/checkpoint tiết kiệm token.
- `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md`: handover rút gọn dưới 40 dòng.
- Task 09/12: inline edit chính cho bốn template reference; compile blockers CyberLanyard/StudioAtelier đã sửa. FolioFlow bỏ CTA, giữ họ tên, marquee tagline dài. Kinetic Gallery dossier mặc định Kỹ năng, dossier filter, và tiêu đề/vai trò trên thanh đầu chạy qua lại khi vượt vùng hiển thị; CyberLanyard dùng carousel project một thẻ và Education full width.
- Verification task CyberLanyard: `npm run check:templates -- src/templates/archetypes/CyberLanyardTemplate.tsx` và `git diff --check -- src/templates/archetypes/CyberLanyardTemplate.tsx Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md` pass. Không chạy Playwright/E2E hoặc typecheck.
- Chưa thay đổi plugin/MCP config, chưa cài thêm skill/dependency.
