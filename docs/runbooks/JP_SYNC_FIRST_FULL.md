# Runbook: 初回 JP 価格フル同期（`sync_audit` 付き）

**対象:** 運営者（ローカル PC）・本番 Supabase `cggurwxyyvtfumgaawmy`  
**フル同期コマンド:** `npm run sync:jp -- --force`  
**いま実行しない:** 楽天の許可 IP 登録後、チャットで「**IP登録完了**」を伝えてからフル同期を開始する。

---

## 0. 前提

| 項目 | 内容 |
|------|------|
| アーキテクチャ | バッチのみが `gear_prices` / `sync_audit` に書き込む（[PRICE_SYNC_ARCHITECTURE.md](../PRICE_SYNC_ARCHITECTURE.md)） |
| 順序 | Amazon.co.jp → 楽天市場 → Yahoo!ショッピング |
| 監査 | `supabase/migrations/20261121000001_sync_audit.sql` |
| 詳細 env | [JP_PRICE_SYNC.md](../JP_PRICE_SYNC.md) |

---

## 1. マイグレーション（`sync_audit`）

### 方法 A: スクリプト（推奨）

1. `.env.local` に **いずれか** を設定（値は Git / ログに出さない）:

   - `SUPABASE_DB_PASSWORD` — Dashboard → Project Settings → **Database** → Database password  
   - または `DATABASE_URL` — Connection string（Session pooler / Direct どちらでも可）

2. 適用:

```bash
npx tsx scripts/apply-sql-migration.ts supabase/migrations/20261121000001_sync_audit.sql
```

3. 確認（PostgREST）:

```bash
npx tsx scripts/query-sync-audit.ts --latest
```

テーブル未作成なら `Could not find the table 'public.sync_audit'` となる。

### 方法 B: SQL Editor

1. [Supabase SQL Editor](https://supabase.com/dashboard/project/cggurwxyyvtfumgaawmy/sql/new) を開く  
2. `supabase/migrations/20261121000001_sync_audit.sql` の全文を貼り付けて **Run**

---

## 2. 環境変数（ローカル `.env.local`）

**必須**

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

**JP 同期（未設定の小売は `skipped` + 監査に `missing_env`）**

| 変数 | 小売 |
|------|------|
| `AFFILIATE_AMAZON_JP_TAG` | Amazon（bootstrap） |
| `AMAZON_PA_API_ACCESS_KEY` + `AMAZON_PA_API_SECRET_KEY` | Amazon（PA-API、任意） |
| `RAKUTEN_APPLICATION_ID` + `RAKUTEN_ACCESS_KEY` | 楽天 |
| `YAHOO_SHOPPING_APP_ID` | Yahoo |

秘密の**値**をチャットや CI ログに貼らない。`npm run check:affiliate-env` でキー名の有無のみ確認できる。

---

## 3. 楽天許可 IP（フル同期の GO 条件）

1. 同期を実行するマシンのグローバル IP を確認:

```bash
curl -s https://ifconfig.me
```

2. [楽天ウェブサービス](https://webservice.rakuten.co.jp/) → アプリ管理 → **許可された IP アドレス** に上記 IP を追加（アプリ種別は **バックエンド**）。
3. 登録後、チャットで **「IP登録完了」** と伝える（ここまでフル同期は開始しない）。

GitHub Actions の日次同期を楽天で動かす場合は、**ランナーの egress IP** も別途許可リストに載せる（固定 IP でない場合はローカルフル同期の方が現実的）。

---

## 4. スモークテスト（5 gear）

**目的:** 監査ログが DB に残ること。楽天 IP 未登録時は `api_error` が期待どおり記録される。

```bash
npm run sync:jp -- --limit 5
```

コンソール先頭付近:

```text
sync_audit run_id: <uuid>
```

### 4.1 監査の確認

```bash
npm run sync:audit -- <uuid>
# または
npm run sync:audit -- --latest
```

**楽天 IP 未登録時の期待例（5 gear × 3 小売 = 15 行程度）**

| retailer | outcome | api_status | reject_reason | api_error_code |
|----------|---------|------------|---------------|----------------|
| 楽天市場 | `no_search` | `error` | `api_error` | `403` または `CLIENT_IP_NOT_ALLOWED` |
| Amazon.co.jp | `written` / `written_placeholder` / `skipped` | 状況による | — | — |
| Yahoo!ショッピング | 多くは `skipped`（`YAHOO_SHOPPING_APP_ID` 未設定時） | `skipped` | `missing_env` | `missing_env:YAHOO_SHOPPING_APP_ID` |

Supabase SQL（任意）:

```sql
SELECT retailer, outcome, api_status, reject_reason, api_error_code, count(*)
FROM sync_audit
WHERE run_id = '<uuid>'
GROUP BY 1, 2, 3, 4, 5
ORDER BY count(*) DESC;
```

**成功条件（スモーク）**

- コマンドが **exit code 0**（`sync_audit` flush 成功）
- 上記 `run_id` で行が参照できる
- 楽天行に `api_status=error`, `reject_reason=api_error`

---

## 5. 初回フル同期（「IP登録完了」後のみ）

```bash
npm run sync:jp -- --force
```

- `--force` … 既存価格行があっても全 gear を再処理
- 所要: カタログ全件 × 3 小売 × API 間隔 → **数時間**想定
- 中断しても再実行可能。各実行は新しい `run_id`

### 5.1 フル同期後の GO チェック

```sql
SELECT outcome, count(*)
FROM sync_audit
WHERE run_id = '<uuid>'
GROUP BY 1
ORDER BY count DESC;
```

- 楽天で `api_status=error` が全体の大半 → IP またはキーを再確認
- `written` / `written_placeholder` が増えていること
- `gear_prices` の `last_checked_at` が更新されていること（別途 SQL）

### 5.2 GitHub Actions（本番日次）

リポジトリ Secrets に少なくとも:

- `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`
- `RAKUTEN_*` / `AFFILIATE_RAKUTEN_ID`
- （推奨）`AFFILIATE_AMAZON_JP_TAG`, `YAHOO_SHOPPING_APP_ID`

ワークフロー: `.github/workflows/sync-jp-retailers.yml`

---

## 6. やってはいけないこと

- 「IP登録完了」前に `npm run sync:jp -- --force`（全件）を実行しない
- 本番ページ・API から楽天/Amazon/Yahoo API を叩かない
- DB パスワードを Vercel Production に登録しない（マイグレーション用ローカルのみ）

---

## 7. トラブルシュート

| 症状 | 対処 |
|------|------|
| `Could not find the table 'public.sync_audit'` | §1 マイグレーション未適用 |
| 終了 code 1 / audit flush 失敗 | 上と同じ |
| 楽天のみ全件 `api_error` | 許可 IP・App 種別（バックエンド） |
| Amazon 全 `skipped` | `AFFILIATE_AMAZON_JP_TAG` |
| Yahoo 全 `skipped` | `YAHOO_SHOPPING_APP_ID` |

監査スキーマ詳細: [JP_PRICE_SYNC.md](../JP_PRICE_SYNC.md)