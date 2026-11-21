# Price sync architecture (JP / catalog)

## Principle

**Price matching and external retailer APIs run only in batch jobs.** Results are persisted to Supabase `gear_prices`. Pages, layouts, and user-facing API routes **read** that table and never call Amazon / Rakuten / Yahoo / PA-API or run `matchExternalProduct` on a request.

This keeps Vercel Fluid CPU predictable and matches production affiliate compliance (scheduled refresh, not scrape-on-view).

## Batch writers (allowed)

| Entry | What it does |
|-------|----------------|
| `npm run sync:jp` → `scripts/sync-jp-retailers.ts` | Amazon.co.jp → 楽天 → Yahoo; matcher + APIs; upsert `gear_prices` + **`sync_audit`** |
| GitHub Actions `.github/workflows/sync-jp-retailers.yml` | Daily `sync:jp` |
| [JP_PRICE_SYNC.md](./JP_PRICE_SYNC.md) | Env vars, local full sync, audit schema |
| `npm run sync:intl`, `sync:retailer`, `sync:prices`, `sync:catalog`, `scrape:retailers` | Other pipelines; same rule — scripts only |
| `scripts/lib/revalidate-site.ts` (from batch) | Cache revalidation after sync |

Matcher implementation: `src/lib/matching/matcher.ts` (import **only** from `scripts/**` and tests).

## Runtime readers (required)

| Layer | Role |
|-------|------|
| `src/lib/data/gears.ts` | Supabase `gears` + joined `gear_prices` / `retailers` |
| `src/lib/catalog/market-offer.ts`, filters, deals | Lowest price, labels — **in-memory on DB rows** |
| `src/app/api/redirect/[priceId]/route.ts` | Read one `gear_prices` row, redirect with affiliate URL |
| `src/lib/catalog/jp-price-index.ts` | Cached index from `getCachedPickleballGears()` — **not** live API |

Cron routes (`/api/cron/*`) may read DB for social/discovery; they must **not** sync prices.

## Forbidden in `src/app`, components, and runtime `src/lib`

- Import `scripts/lib/jp-price-sync`, `intl-price-sync`, `retailer-scrapers`, `retailer-pipeline`
- Import `@/lib/matching/matcher` (use `@/types/matching` for shared types if needed)
- `gear_prices` insert / upsert / update from request handlers
- On-demand HTTP to retailer search or PA-API to “refresh” a product page

## Verification

```bash
npm run verify:price-boundary
```

Also enforced via ESLint `no-restricted-imports` on runtime `src/**` (excluding `src/lib/matching/**`).