# Cloudflare R2 migration and cutover

## Current design

- Bucket: `portfolio-data`
- Worker R2 binding: `DU_LIEU_KHACH_HANG`
- Portfolio objects: `portfolios/{slug}.json`
- Uploads and DOCX objects: `uploads/{relative path}`
- Vercel keeps using the repository filesystem and optional Upstash Redis. R2 calls safely return unavailable outside the Cloudflare Worker runtime.
- Cloudflare does not package or consult the 418 MB repository portfolio directory at request time; portfolio JSON and uploads are read from R2.
- Cloudflare serves old `/uploads/...` URLs through the Worker route backed by R2. The Cloudflare build removes bundled `.open-next/assets/uploads` after OpenNext compiles, so the 425 MB upload corpus is not shipped with every deployment.

## One-time setup

1. In Cloudflare R2, create or confirm bucket `portfolio-data`.
2. In Worker `portfolio-maker` → Settings → Bindings, add an R2 bucket binding named exactly `DU_LIEU_KHACH_HANG` pointing to `portfolio-data`. Keep the existing `WORKER_SELF_REFERENCE` service binding.
3. Create an R2 API token with Object Read & Write for `portfolio-data`. Keep its Access Key ID and Secret Access Key private.
4. From a trusted local shell, set `CLOUDFLARE_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY`, then run `npm run migrate:r2`. This uploads the 47 portfolio JSON files, all files under `public/uploads`, and existing `data/docx-files` into R2. The script reports each failure and exits nonzero if any upload fails.
5. Configure Cloudflare Workers Builds with **Build command** `npm run build:cloudflare && node scripts/prune-cloudflare-uploads.mjs` and **Deploy command** `npx wrangler deploy`. This removes the upload folder from `.open-next/assets` after packaging so the 425 MB corpus is not uploaded as Worker static assets.
6. Deploy once, then verify several portfolio home URLs, project detail URLs, uploaded images, and DOCX links before changing production DNS.

## Normal publishing and future deploys

Portfolio saves, batch-generated portfolios, uploaded DOCX media, and generated images write to R2 at runtime. Publishing a portfolio does not require rebuilding the site. Run a Worker deployment only for code, layout, template, or config changes.

## Vercel safety and retirement

Do not remove the Vercel/Upstash fallback as part of this migration. It keeps existing Vercel traffic and local development working while Cloudflare is verified. Once Cloudflare is confirmed, move the production hostname's DNS/proxy to the Cloudflare Worker and keep the same portfolio slugs and paths; URLs do not need per-portfolio redirects. Retire Vercel only after DNS cutover and validation. If hostnames change, configure Cloudflare redirects for those old hostnames separately.

Do not commit R2 credentials or place them in `wrangler.jsonc`.
