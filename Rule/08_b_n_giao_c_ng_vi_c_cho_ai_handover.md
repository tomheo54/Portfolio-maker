# Portfolio Factory — Handover

Cập nhật: 26/12/2026

| Hạng mục | Trạng thái |
|---|---|
| Workspace | `E:\Vibe code\Porfollio`, branch `chore/remove-beta-v2`; `main` remains at `c727a9789c28e910468289009b89ca40333435c0`. |
| Source rules | `AGENTS.md` là luật dự án duy nhất; `CLAUDE.md` là entry-point Claude Code. |
| Safety | Bảo toàn thay đổi người dùng; không reset/clean/revert/commit/push/merge/deploy nếu chưa yêu cầu. Không restart port `3000`, `3220`, `3222`; không build đè `.next`. |
| Tình trạng gần nhất | Wrangler/OpenNext config đã tạo cho Worker `portfolio-maker`, gồm self-reference cùng tên để tránh binding lệch `portfolio-factory`; chưa cài package và chưa deploy. Beta v2 removal vẫn nằm trên branch riêng, chưa commit. |
| Bước tiếp theo | Cài `@opennextjs/cloudflare` và `wrangler`, chạy `opennextjs-cloudflare build` rồi preview; nếu Cloudflare báo self-reference chưa tồn tại, deploy bootstrap không có binding một lần rồi thêm lại binding và deploy. |

## Files updated

- `package.json`, `package-lock.json`: `next` & `eslint-config-next` -> `15.5.31`; gỡ `@vercel/kv`.
- `next.config.mjs`: `serverExternalPackages`.
- `tsconfig.json`: thêm `"target": "ES2017"`.
- `src/app/layout.tsx`: chuyển `Cinzel` (`l/font?kit=` gây crash `loader.js:122`) và `Shippori Mincho B1` (610 files) sang `<link>` CSS Google Fonts gộp; giữ nguyên CSS vars `--font-cinzel`, `--font-shippori-mincho` và 10 font `next/font/google` còn lại.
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
