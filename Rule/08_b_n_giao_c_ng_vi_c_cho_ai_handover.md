# Portfolio Factory — Handover

Cập nhật: 26/12/2026

| Hạng mục | Trạng thái |
|---|---|
| Workspace | `E:\Vibe code\Porfollio`, branch `chore/remove-beta-v2`; `origin/main` is at `bc418c69`. |
| Source rules | `AGENTS.md` là luật dự án duy nhất; `CLAUDE.md` là entry-point Claude Code. |
| Safety | Bảo toàn thay đổi người dùng; không reset/clean/revert/commit/push/merge/deploy nếu chưa yêu cầu. Không restart port `3000`, `3220`, `3222`; không build đè `.next`. |
| Tình trạng gần nhất | Beta v2 removal và Wrangler/OpenNext config đã được push lên `origin/main` tại `bc418c69`. Task hiện tại: thay toàn bộ `next/font/google` trong root layout bằng CSS variables và Google Fonts runtime stylesheet để loại bỏ lỗi parse font khi Vercel build; thêm OpenNext/Wrangler dependencies và scripts để sửa lỗi thiếu adapter module. |
| Bước tiếp theo | Vercel chạy lại `npm run build`; local `.next` đang tồn tại nên chưa chạy build tại workspace để tránh ghi đè. Chưa push các sửa mới sau `bc418c69`. |

## Files updated

- `package.json`, `package-lock.json`: `next` & `eslint-config-next` -> `15.5.31`; gỡ `@vercel/kv`.
- `next.config.mjs`: `serverExternalPackages`.
- `tsconfig.json`: thêm `"target": "ES2017"`.
- `src/app/layout.tsx`: bỏ toàn bộ `next/font/google` build-time fetch, giữ các font family bằng CSS vars và một Google Fonts stylesheet runtime.
- `package.json`, `package-lock.json`: thêm `@opennextjs/cloudflare`, Wrangler cùng `preview`/`deploy` scripts.
- `src/components/motion/motion-features.ts`: `domAnimation` -> `domMax` (sửa `layoutId` cho `StudioAtelierTemplate` & `ContourTelemetryTemplate`).
- `src/components/motion/ContourTelemetryMotion.tsx`: thay gán `containerRef.current` trong render bằng `useMemo`.
- `src/components/motion/PortfolioMotionPrimitives.tsx`: bỏ wrapper `MotionPreferenceProvider` lồng lặp trên từng item.
- `src/templates/archetypes/FolioFlowTemplate.tsx`: bọc root bằng `MotionPreferenceProvider` (fix `<m.section>` ngoài `LazyMotion`), bỏ wrapper lồng quanh marquee.
- `src/services/deployment/auth-config.ts`: nhận diện env Cloudflare để không tắt xác thực.
- Async `cookies()` / `params`: `src/services/deployment/private-api-guard.ts`, 6 API routes, 2 dynamic pages, 2 beta routes.

## Verification

- `next build` cô lập trên ổ `E:` (`BUILD_EXIT=0`): **pass** (`Compiled successfully in 15.3s`, `Generating static pages (20/20)`, `Middleware 34.3 kB`). Thư mục tạm `.tmp-next15-verify` đã dọn sạch.
- `npm run typecheck`: **pass** (exit 0).
- `npm run check:templates`: **pass** (6 files).
- `git diff --check`: **pass**.
