# Portfolio Factory — Handover

Cập nhật: 31/12/2026

| Hạng mục | Trạng thái |
|---|---|
| Workspace | `E:\Vibe code\Porfollio`, branch `main` (giữ nguyên các thay đổi local có sẵn ở `data/portfolios/`, `.wrangler/`, và các sửa lỗi Project Library trước đó). |
| Source rules | `AGENTS.md` là luật dự án duy nhất; `CLAUDE.md` là entry-point Claude Code. |
| Safety | Bảo toàn thay đổi người dùng; không reset/clean/revert/commit/push/merge/deploy nếu chưa yêu cầu. Không restart port `3000`, `3220`, `3222`. |
| Tình trạng gần nhất | Đã bật click-to-edit (`TemplateInlineEdit`) trong section About của `CyberLanyardTemplate.tsx` cho cả **ô trường học / ngành học / niên khóa** dưới ảnh `PORTRAIT // FRAME` (kèm lọc ký tự vô hình `\u3164` để bỏ dấu `·` treo) lẫn **khối `NĂNG LỰC CỐT LÕI` (`SELECT 01–03` và `ACTIVE // 0X`)** — lưu thẳng vào `section.highlights` (tự khởi tạo 3 mục mặc định nếu mảng rỗng). |
| Bước tiếp theo | Người dùng tải lại Studio, mở mẫu `CyberLanyard` và kiểm tra click-to-edit cho trường/ngành/niên khóa và 3 thẻ năng lực cốt lõi; giữ nguyên dữ liệu `data/portfolios/`. |

## Files updated

- `src/templates/archetypes/CyberLanyardTemplate.tsx`: thêm inline edit cho `educationSchool`/`educationDegree`/`educationPeriod` và cho các mục `NĂNG LỰC CỐT LÕI` + khung `ACTIVE // 0X` (`section.highlights`).
- Trước đó (28/12): sửa `isCloudflareWorkerRuntime()` không gọi Wrangler emulator giả trên local và chuyển `GET /api/portfolios` sang `PortfolioSummary` (~7.5–9 KB) + `portfolios-index.json`.

## Verification

- `npm run check:templates -- src/templates/archetypes/CyberLanyardTemplate.tsx`: pass (1 file).
- `git diff --check -- src/templates/archetypes/CyberLanyardTemplate.tsx`: pass.
