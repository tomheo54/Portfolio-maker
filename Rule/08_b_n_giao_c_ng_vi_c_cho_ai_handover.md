# Portfolio Factory — Handover

Cập nhật: 26/12/2026

| Hạng mục | Trạng thái |
|---|---|
| Workspace | `E:\Vibe code\Porfollio`, branch `main` (commit `1a2c2c7` đã push fix `wrangler.jsonc` `assets.html_handling`/`not_found_handling`). |
| Source rules | `AGENTS.md` là luật dự án duy nhất; `CLAUDE.md` là entry-point Claude Code. |
| Safety | Bảo toàn thay đổi người dùng; không reset/clean/revert/commit/push/merge/deploy nếu chưa yêu cầu. |
| Tình trạng gần nhất | Đã nén ảnh WebP (`max 1280px, q75`) toàn bộ 41/47 file portfolio JSON quá lớn trong `data/portfolios/`: **417.47 MB → 59.76 MB** (-85.7%), file lớn nhất còn **4.27 MB** (`nguyenthidiemquynhportfolio.json`: 11.94 MB → 1.80 MB; `lehuyenmyportfolio.json`: 34.29 MB → 2.94 MB). Đã thêm bộ nén ảnh tự động cho cả trích xuất DOCX phía server (`compress-docx-image.ts` + `docx-parser.ts`) và phía trình duyệt (`compress-image-client.ts` + `portfolio-image-library.ts`, `DocxImportWizard.tsx`, `PortfolioArchiveImporter.tsx`). |
| Bước tiếp theo | Chạy `npm run migrate:r2` (với biến `CLOUDFLARE_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`) để đồng bộ các file JSON đã nén lên Cloudflare R2 bucket `portfolio-data`, sau đó tải lại `/nguyenthidiemquynhportfolio` kiểm tra hết lỗi 1102. |

## Files updated

- `data/portfolios/*.json` (41 files): nén ảnh base64 sang WebP 1280px q75 (giữ nguyên SVG/GIF và ảnh nhỏ hơn 40KB).
- `scripts/compress-existing-portfolios.mjs`: script nén tái sử dụng có cache SHA-256.
- `src/utils/compress-image-client.ts`: nén ảnh phía trình duyệt qua Canvas → WebP/JPEG (max 1280px, q0.75, bỏ qua SVG/GIF và ảnh < 64KB).
- `src/services/docx/compress-docx-image.ts`: nén ảnh DOCX phía server Node bằng `sharp` (dynamic import ẩn khỏi bundler, tự bỏ qua trên Cloudflare Workers).
- `src/services/docx/docx-parser.ts`: gọi `compressExtractedImageBuffer` khi trích xuất ảnh DOCX.
- `src/services/browser/portfolio-image-library.ts`: nén ảnh trong `extractImagesFromDocxFile` và `imageFileToDataUrl`.
- `src/components/studio/DocxImportWizard.tsx`, `src/components/studio/PortfolioArchiveImporter.tsx`: nén ảnh đại diện và ảnh khôi phục từ ZIP.

## Verification

- `node scripts/compress-existing-portfolios.mjs`: pass (`41/47` files, `417.47 MB -> 59.76 MB`).
- JSON validation: `47 OK, 0 BAD`, max `4.27 MB`.
- `npm run typecheck`: xem lần chạy cuối.
- `git diff --check -- src scripts`: pass.
