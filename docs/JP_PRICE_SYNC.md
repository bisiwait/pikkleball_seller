# Japan retailer price sync (`npm run sync:jp`)

Batch-only path: `scripts/sync-jp-retailers.ts` → `gear_prices` / `retailer_product_mappings` / **`sync_audit`**.  
Page requests never call marketplaces (see [PRICE_SYNC_ARCHITECTURE.md](./PRICE_SYNC_ARCHITECTURE.md)).

**Operator runbook (初回フル同期・スモーク):** [runbooks/JP_SYNC_FIRST_FULL.md](./runbooks/JP_SYNC_FIRST_FULL.md)

## Order

1. **Amazon.co.jp** — PA-API search, or search-link bootstrap when PA-API unavailable  
2. **楽天市場** — Rakuten Ichiba API + matcher  
3. **Yahoo!ショッピング** — Yahoo Shopping API + matcher  

## `sync_audit` schema (Supabase)

Migration: `supabase/migrations/20261121000001_sync_audit.sql`

| Column | Type | Notes |
|--------|------|--------|
| `id` | uuid | PK |
| `run_id` | uuid | One ID per `npm run sync:jp` invocation (printed at start) |
| `gear_id` | uuid | FK `gears` |
| `slug` | text | Denormalized for reporting |
| `retailer` | text | `Amazon.co.jp` / `楽天市場` / `Yahoo!ショッピング` |
| `keywords_tried` | text[] | Up to 3 JP search strings |
| `api_status` | text | `ok` \| `error` \| `skipped` |
| `api_error_code` | text | e.g. `403`, `CLIENT_IP_NOT_ALLOWED`, `missing_env:YAHOO_SHOPPING_APP_ID` |
| `candidates_count` | int | API hits for best attempt |
| `best_score` | numeric | Matcher score of best candidate (if any) |
| `best_title` | text | Listing title (if any) |
| `reject_reason` | text | See below |
| `outcome` | text | `written` \| `written_placeholder` \| `rejected` \| `no_search` \| `skipped` |
| `created_at` | timestamptz | |

**`outcome` meanings**

- `written` — Real JPY price row upserted to `gear_prices`  
- `written_placeholder` — Amazon `/s?` search URL at ¥1 only (`hasShareableJpPrice` stays false)  
- `rejected` — API returned listings but matcher rejected all  
- `no_search` — Zero candidates and/or API error for that gear  
- `skipped` — Retailer env missing, or `--missing-only` row already exists  

**`reject_reason` (examples)**

`no_results`, `brand`, `thickness`, `token_coverage`, `score_below_0.8`, `accessory`, `price_below_10000`, `api_error`, `missing_env`, `existing_price_row`, `pa_api_unavailable`

RLS: enabled, no public policies (service role / batch only).

## Environment variables

### Required for any run

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Write `gear_prices` + `sync_audit` |

### Per retailer (unset = retailer skipped, audit rows `skipped` + `missing_env`)

| Variable | Retailer | If missing |
|----------|----------|------------|
| `AFFILIATE_AMAZON_JP_TAG` | Amazon bootstrap **or** redirect tag | Amazon step skipped (no PA-API path) |
| `AMAZON_PA_API_ACCESS_KEY` + `AMAZON_PA_API_SECRET_KEY` | Amazon product search | Falls back to bootstrap when tag is set |
| `RAKUTEN_APPLICATION_ID` + `RAKUTEN_ACCESS_KEY` | 楽天 search | 楽天 skipped |
| `AFFILIATE_RAKUTEN_ID` | Redirect (not search) | Search can still run if API keys set |
| `YAHOO_SHOPPING_APP_ID` | Yahoo search | Yahoo skipped |

Optional cache revalidation after sync: `REVALIDATE_SECRET` or `CRON_SECRET` (see `scripts/lib/revalidate-site.ts`).

Never commit or log secret **values**. `check:affiliate-env` lists readiness without printing values.

## Local full sync (operator PC on Rakuten allowlisted IP)

1. Apply migration on Supabase (`sync_audit` table).  
2. Copy `.env.production.example` → `.env.local` and set variables above.  
3. Confirm Rakuten developer console: **this machine’s public IP is allowlisted**.  
4. Run:

```bash
npm run sync:jp -- --force
```

`--force` disables `--missing-only` default and re-processes all gears per retailer.

Smoke test:

```bash
npm run sync:jp -- --force --limit 5
```

5. Note console `sync_audit run_id: <uuid>`. Query:

```sql
SELECT outcome, reject_reason, api_status, count(*)
FROM sync_audit
WHERE run_id = '<uuid>'
GROUP BY 1, 2, 3
ORDER BY count DESC;
```

**Runtime:** ~3 keywords × delay per gear per retailer (楽天 1.8s, Yahoo 1.1s, Amazon 1.1s) — full catalog is **hours**.

## GitHub Actions (`sync-jp-retailers.yml`)

Scheduled daily. Uses repository Secrets (same env names as above).

**Current typical failure mode:** Rakuten returns `403` / `CLIENT_IP_NOT_ALLOWED` from GitHub-hosted runners (IP not allowlisted). The workflow still **writes `sync_audit`** rows with `api_status=error` and `reject_reason=api_error` so you can see failures without console-only logs.

**Operator actions (not code):**

- Register **GitHub Actions egress IPs** in Rakuten allowlist **or** run production full sync from allowlisted PC only.  
- Add missing Secrets: `AFFILIATE_AMAZON_JP_TAG`, `YAHOO_SHOPPING_APP_ID` (workflow already references them; empty secret = skip + audit).  

## A / B / C classification (after one successful audit run)

Map from `sync_audit` (per gear × retailer), not from page traffic:

| User class | Audit signal (楽天/Amazon/Yahoo) |
|------------|-----------------------------------|
| **A** Matching | `outcome=rejected` with `reject_reason` in (`brand`, `thickness`, `token_coverage`, `score_below_0.8`, …) |
| **B** Source gap | All retailers `outcome=no_search` and `reject_reason=no_results` (no or useless marketplace hits) — **B still needs manual channel check** |
| **C** Not sold in JP | Mostly `no_results` across retailers **plus** business rules (pack SKUs, etc.) — add later via spec flags, not in this phase |

Until 楽天 search returns **`api_status=ok`** for most gears, counts will be dominated by **`api_error`**, not true A/B/C.

**After one clean local full sync (楽天 ok):** expect many `written` / `rejected` / `no_search` rows → SQL pivot by `slug` to fill the 334 gap; placeholder remains `written_placeholder` (17+) separate from shareable prices.