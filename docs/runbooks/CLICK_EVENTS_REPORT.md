# Click events（購入・JP検索リダイレクト計測）

購入（`/api/redirect/{gear_price_id}`）と JP マーケットプレイス検索（`/api/redirect/jp-search`）のクリックを **リダイレクト API のサーバー側** で `click_events` に記録します。ページには計測用リクエストを増やしません。

## スキーマ

| 列 | 説明 |
|----|------|
| `created_at` | クリック時刻（UTC） |
| `kind` | `purchase` \| `jp_search` |
| `gear_slug` | 商品 slug（検索・価格行から解決） |
| `gear_price_id` | 購入時のみ `gear_prices.id` |
| `marketplace` | `rakuten` / `amazon` / `yahoo` 等 |
| `source_path` | Referer のパス（同一サイトのみ。取れなければ `''`） |

個人情報・IP は保存しません。

## 運用

```bash
# 直近 7 日（既定）
npm run clicks:report

# 直近 28 日
npm run clicks:report -- --days 28
```

`.env.local` に `SUPABASE_SERVICE_ROLE_KEY` と Supabase URL が必要です。

## 集計 SQL（日別 × ページ種別 × 商品 × marketplace）

`source_path` からページ種別を付与する例（PostgreSQL）:

```sql
WITH base AS (
  SELECT
    (created_at AT TIME ZONE 'Asia/Tokyo')::date AS day_jst,
    kind,
    COALESCE(gear_slug, '(none)') AS gear_slug,
    COALESCE(marketplace, '(none)') AS marketplace,
    source_path,
    CASE
      WHEN source_path LIKE '/pickleball/brand/%' THEN 'brand'
      WHEN source_path ~ '^/pickleball/[^/]+$' THEN 'product'
      WHEN source_path LIKE '/guide%' THEN 'guide'
      WHEN source_path LIKE '%compare%' THEN 'compare'
      WHEN source_path IN ('/', '/catalog') OR source_path LIKE '/catalog%' THEN 'catalog'
      WHEN source_path LIKE '/pickleball%' THEN 'pickleball_other'
      WHEN source_path = '' THEN 'unknown'
      ELSE 'other'
    END AS page_type
  FROM click_events
  WHERE created_at >= now() - interval '7 days'
)
SELECT
  day_jst,
  page_type,
  gear_slug,
  kind,
  marketplace,
  COUNT(*) AS clicks
FROM base
GROUP BY 1, 2, 3, 4, 5
ORDER BY day_jst DESC, clicks DESC;
```

## 既存 `outbound_clicks` との関係

- **`outbound_clicks`**: 購入リダイレクトのみ。`gear_price_id` + 時刻のみ（参照元・marketplace なし）。従来の本番検証スクリプトが参照。
- **`click_events`**: 購入 + JP 検索。導線別レポート用。購入時は両方に非同期 insert（リダイレクト本体は従来どおり先に 302）。

## マイグレーション適用

```bash
npm run db:apply-migration -- supabase/migrations/20261123000001_click_events.sql
```