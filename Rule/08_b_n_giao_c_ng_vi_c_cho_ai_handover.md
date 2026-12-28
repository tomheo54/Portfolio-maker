# Portfolio Factory — Handover

Cập nhật: 28/12/2026

| Hạng mục | Trạng thái |
|---|---|
| Workspace | `E:\Vibe code\Porfollio`, branch `main` (có thay đổi local chưa commit ở `data/portfolios/` và `.wrangler/`). |
| Source rules | `AGENTS.md` là luật dự án duy nhất; `CLAUDE.md` là entry-point Claude Code. |
| Safety | Bảo toàn thay đổi người dùng; không reset/clean/revert/commit/push/merge/deploy nếu chưa yêu cầu. Không restart port `3000`, `3220`, `3222`. |
| Tình trạng gần nhất | Đã sửa **2 nguyên nhân gốc** khiến Thư viện dự án trống/không truy cập được: (1) Trên local `next dev`, `isCloudflareWorkerRuntime()` gọi `getCloudflareContext({ async: true })` khiến `@opennextjs/cloudflare` tự chạy Wrangler/Miniflare giả với `.wrangler/state/v3/r2` rỗng → trả `{"portfolios":[]}` và `404` cho mọi slug local. Đã sửa đọc `globalThis[Symbol.for('__cloudflare-context__')]` trực tiếp và trả `false` khi `NODE_ENV === 'development'`. (2) Trên Cloudflare Workers, `GET /api/portfolios` trước đây tải song song toàn bộ 47 JSON (~60 MB) bằng `Promise.all` gây tràn RAM/Error 1102, còn UI nuốt lỗi im lặng. Giờ mặc định chỉ trả `PortfolioSummary` (~7.5–9 KB) qua `customMetadata` + `portfolios-index.json`, UI có loading/error/retry/empty state. |
| Bước tiếp theo | Tải lại `http://localhost:3000` kiểm tra đủ 49 portfolio (đã verify live API). Khi deploy Cloudflare Workers: commit/push code và chạy `day-len-r2.bat` để đẩy `data/portfolios-index.json` (9 KB) lên R2. |

## Files updated

- `src/services/storage/r2-portfolio-storage.ts`: sửa `isCloudflareWorkerRuntime()` / `getPortfolioBucket()` không gọi Wrangler emulator trên local; thêm `listPortfolioSummariesFromR2()`, `customMetadata` và `portfolios-index.json`.
- `src/services/storage/portfolio-summary.ts`: `PortfolioSummary` + `toPortfolioSummary`.
- `src/services/storage/cloud-storage.ts`: thêm `listPortfolioSummariesFromCloud()`.
- `src/services/export/portfolio-repository.ts`: thêm `listSavedPortfolioSummaries()`.
- `src/app/api/portfolios/route.ts`: mặc định trả summaries (hỗ trợ `?full=1`), trả HTTP 503 khi lỗi.
- `src/components/studio/RecentPortfolioDrafts.tsx`: thêm loading, báo lỗi + Thử lại, empty state.
- `scripts/build-portfolio-index.mjs`, `scripts/migrate-local-data-to-r2.mjs`, `data/portfolios-index.json` (9 KB), `day-len-r2.bat` (local gitignored).

## Verification

- Live `GET http://localhost:3000/api/portfolios`: **HTTP 200, 49 portfolios, 7,584 bytes** (trước đó `[]` 17 bytes).
- Live `GET http://localhost:3000/api/portfolios?slug=nguyenthidiemquynhportfolio`: **HTTP 200, 1.88 MB** (trước đó `404`).
- `npm run typecheck`: **pass (exit 0)**. `git diff --check -- src scripts`: **pass**.
