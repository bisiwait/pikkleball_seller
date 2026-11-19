# Vercel 本番デプロイ手順

Next.js (App Router) + Supabase のパドル比較サイトを Vercel にデプロイするための手順とチェックリストです。

---

## 事前準備チェックリスト

デプロイ前にローカルで以下を実行してください。

```bash
npm install
npm run lint
npm run build
npm run check:security -- --require-build
```

| 項目 | 確認内容 |
|------|----------|
| ビルド | `npm run build` が TypeScript エラーなく完了する |
| OGP | ルート `/pickleball/[slug]/opengraph-image` がビルド出力に含まれる |
| 送客 API | `/api/redirect/[priceId]` がビルド出力に含まれる |
| 秘密鍵 | `npm run check:security -- --require-build` が ✓ で通る |
| Supabase | マイグレーション・シードが本番 DB に適用済み |
| GitHub Actions | `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` が Repository Secrets に設定済み（価格・カタログ同期用） |

---

## 1. GitHub へプッシュ

```bash
git add .
git commit -m "Prepare Vercel production deployment"
git push origin main
```

> ブランチ名が `main` でない場合は、Vercel インポート時に Production Branch を合わせてください。

---

## 2. Vercel でプロジェクトをインポート

1. [Vercel Dashboard](https://vercel.com/dashboard) を開く
2. **Add New… → Project**
3. **Import Git Repository** から GitHub の `pikkleball_seller` を選択
4. Framework Preset: **Next.js**（自動検出）
5. Root Directory: `.`（リポジトリルート）
6. Build Command: `npm run build`（`vercel.json` で指定済み）
7. Output Directory: デフォルト（変更不要）
8. **Environment Variables** を次のセクションどおり設定
9. **Deploy** をクリック

初回デプロイ後、Production URL（例: `https://pikkleball-seller.vercel.app`）が発行されます。

---

## 3. 必須 Environment Variables

Vercel: **Project → Settings → Environment Variables**

Production / Preview / Development すべてに設定することを推奨します（Preview でも OGP・リダイレクト検証が可能）。

| 変数名 | 公開 | 説明 | 取得元 |
|--------|------|------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ クライアント可 | Supabase プロジェクト URL | Supabase Dashboard → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ クライアント可 | Publishable key (`sb_publishable_…`) | 同上 |
| `SUPABASE_SERVICE_ROLE_KEY` | ❌ サーバーのみ | Secret key (`sb_secret_…`) または Legacy `service_role` JWT | 同上（**Secret keys** タブ） |
| `NEXT_PUBLIC_SITE_URL` | ✅ クライアント可 | 本番の完全修飾 URL（末尾スラッシュなし） | Vercel Production URL またはカスタムドメイン |

### 設定例

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
NEXT_PUBLIC_SITE_URL=https://your-app.vercel.app
```

### 重要: 秘密鍵の取り扱い

- **`SUPABASE_SERVICE_ROLE_KEY` に `NEXT_PUBLIC_` を付けない**
- Publishable key (`sb_publishable_…`) を Service Role として設定しない
- `.env.local` は Git にコミットしない（`.gitignore` 済み）
- テンプレートは [`.env.production.example`](../.env.production.example) を参照

`SUPABASE_SERVICE_ROLE_KEY` は以下のサーバー専用コードでのみ参照されます。

- `src/lib/supabase/admin.ts`（`server-only` ガード付き）
- `src/lib/data/gears.ts`（Server Components / Route Handlers 経由）
- `src/app/api/redirect/[priceId]/route.ts`

### 日本版のみ（海外版停止）

本番は **jp.pbprice.com** のみ運用します。`www.pbprice.com` / `pbprice.com` は middleware で **308 リダイレクト**（同一パス）。

| Vercel / env | 推奨値 |
|--------------|--------|
| `NEXT_PUBLIC_SITE_URL` | `https://jp.pbprice.com` |
| `NEXT_PUBLIC_SITE_MARKET` | `jp`（省略可・デフォルト jp） |
| 海外版を再度有効化 | `NEXT_PUBLIC_INTL_EDITION_ENABLED=true` のみ（通常は不要） |

Cron: IndexNow は **jp のみ**（[`vercel.json`](../vercel.json) の intl X 投稿 cron は削除済み）。

### アフィリエイト・Cron（日本版）

正本は [`src/lib/affiliate/env-registry.ts`](../src/lib/affiliate/env-registry.ts) です。

```bash
npm run check:affiliate-env
```

| 優先度 | 変数 | 用途 |
|--------|------|------|
| **推奨** | `AFFILIATE_RAKUTEN_ID` | 楽天 hgc リンク |
| **推奨** | `AFFILIATE_AMAZON_JP_TAG` | Amazon.co.jp |
| **推奨** | `VALUECOMMERCE_SID`, `VALUECOMMERCE_YAHOO_PID` | Yahoo!ショッピング |
| Cron | `CRON_SECRET` | Vercel Cron が `/api/cron/*` を呼ぶ Bearer |

**Vercel Cron（[`vercel.json`](../vercel.json)）**

| UTC | パス | 内容 |
|-----|------|------|
| 01:00 | `/api/cron/distribution` | IndexNow（jp のみ） |
| 09:00 | `/api/cron/social-post?market=jp` | 日本向け X 1 日 1 投稿（`X_API_*` 要） |

<details>
<summary>海外版（停止中・参照用）</summary>

```bash
npm run check:affiliate-env -- --strict-intl   # AFFILIATE_AMAZON_TAG 必須
```

| 変数 | 用途 |
|------|------|
| `AFFILIATE_AMAZON_TAG` | Amazon.com |
| `AFFILIATE_PICKLEBALL_*`, `AFFILIATE_SIX_ZERO` 等 | 各モール |

手動 ASIN CSV / `sync:intl` 等はリポジトリに残っていますが、本番運用対象外です。

</details>

手動テスト（Production）:

```bash
curl -s -H "Authorization: Bearer $CRON_SECRET" \
  "https://www.pbprice.com/api/cron/social-post?market=intl&dry=1"
```

詳細なキー一覧は [`.env.production.example`](../.env.production.example) を参照してください。

**Amazon.com 価格同期（GitHub Actions: `sync-intl-amazon.yml`）**

```bash
# PA-API 未設定 → bootstrap と同様に検索リンクのみ
npm run sync:intl

# 検索プレースホルダ (/s?k=) を PA-API マッチで /dp/ に置換（日常運用向け）
npm run sync:intl -- --upgrade-search

# 試行
npm run sync:intl -- --limit 20 --upgrade-search
```

---

## 4. デプロイ後の疎通テスト

Vercel デプロイ完了後、ローカルから本番 URL を検証します。

```bash
# .env.local に SUPABASE_SERVICE_ROLE_KEY が必要（outbound_clicks 検証用）
PRODUCTION_URL=https://your-app.vercel.app npm run verify:production

# スラッグを指定する場合
npm run verify:production -- --url https://your-app.vercel.app --slug six-zero-double-black-diamond-16mm
```

### 検証内容

| # | チェック | 期待結果 |
|---|----------|----------|
| 1 | `GET /pickleball` | HTTP 200 |
| 2 | `GET /pickleball/{slug}` | HTTP 200 |
| 3 | `GET /pickleball/{slug}/opengraph-image` | HTTP 200、`Content-Type: image/png` |
| 4 | `GET /api/redirect/{priceId}` | HTTP 302 または 307 |
| 5 | Supabase `outbound_clicks` | リダイレクト後、該当 `gear_price_id` の件数が +1 |

### 手動確認（ブラウザ）

- `/pickleball` — カタログが表示される
- `/pickleball/six-zero-double-black-diamond-16mm` — 詳細・シェア UI
- `/pickleball/six-zero-double-black-diamond-16mm/opengraph-image` — OGP 画像
- 詳細ページの「ショップへ行く」— 外部サイトへリダイレクト

### OGP / SNS プレビュー

- [Twitter Card Validator](https://cards-dev.twitter.com/validator) または X の投稿プレビュー
- [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)（任意）

`NEXT_PUBLIC_SITE_URL` が本番ドメインと一致していることを確認してください。

---

## 5. カスタムドメイン（任意）

1. Vercel: **Project → Settings → Domains**
2. ドメインを追加し DNS を設定
3. `NEXT_PUBLIC_SITE_URL` をカスタムドメインに更新
4. **Redeploy** して `verify:production` を再実行

---

## 6. トラブルシューティング

| 症状 | 原因の例 | 対処 |
|------|----------|------|
| カタログ 0 件 | DB 未シード / Service Role 未設定 | マイグレーション実行、Vercel env 確認 |
| 500 on 詳細ページ | `SUPABASE_SERVICE_ROLE_KEY` 欠落 | Vercel Environment Variables を確認して Redeploy |
| OGP 画像が表示されない | Edge runtime + env 不足 | ビルドログ確認、`NEXT_PUBLIC_*` 設定 |
| シェア URL が localhost | `NEXT_PUBLIC_SITE_URL` 未設定 | 本番 URL を設定して Redeploy |
| redirect 404 | 無効な `priceId` | DB に `gear_prices` が存在するか確認 |
| outbound_clicks が増えない | RLS / キー誤り | Secret key が正しいか、テーブルが存在するか確認 |

---

## 7. カタログ・価格の自動同期（GitHub Actions）

Repository Secrets（Settings → Secrets and variables → Actions）:

| Secret | 値 |
|--------|-----|
| `SUPABASE_URL` | Supabase プロジェクト URL（`https://xxxx.supabase.co`） |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key（`sb_secret_...`）または Legacy `service_role` JWT |

### ワークフロー

| ワークフロー | スケジュール | コマンド | 内容 |
|--------------|--------------|----------|------|
| [sync-prices.yml](../.github/workflows/sync-prices.yml) | 毎日 00:00 UTC（09:00 JST） | `npm run sync:prices` | 既存 gear の価格・在庫を更新 |
| [sync-catalog.yml](../.github/workflows/sync-catalog.yml) | 毎日 03:00 UTC（12:00 JST） | `npm run sync:catalog` | 全ブランドのパドルマスター・公式価格を upsert |

手動実行: GitHub → **Actions** → 対象ワークフロー → **Run workflow**。

---

## 関連ファイル

| ファイル | 用途 |
|----------|------|
| [`.env.production.example`](../.env.production.example) | Vercel 用 env テンプレート |
| [`vercel.json`](../vercel.json) | ビルド設定 |
| [`scripts/verify-production.ts`](../scripts/verify-production.ts) | デプロイ後ヘルスチェック |
| [`scripts/check-env-security.ts`](../scripts/check-env-security.ts) | 秘密鍵バンドル漏洩チェック |
| [`.github/workflows/sync-prices.yml`](../.github/workflows/sync-prices.yml) | 日次価格同期 |
| [`.github/workflows/sync-catalog.yml`](../.github/workflows/sync-catalog.yml) | 日次カタログ同期（`sync:catalog`） |
