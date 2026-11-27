# 国内版（jp.pbprice.com）の流入を増やす

SEO だけでは数週間〜数ヶ月かかります。**検索登録 + 定期的な外部からのリンク（SNS）** をセットで行ってください。

> 無料の週次・月次ルーティン（売上向け）は [FREE_GROWTH_JP.md](./FREE_GROWTH_JP.md) を参照。

## 1. コードで済んでいること

- `sitemap.xml` / `robots.txt`（jp のみ）
- 構造化データ（WebSite / FAQ）
- RSS: `https://jp.pbprice.com/feed/deals.xml`
- Vercel Cron: IndexNow（`INDEXNOW_KEY` 設定時）

## 2. 今日やる（手動・15分）

### Google Search Console

1. [Search Console](https://search.google.com/search-console) → プロパティ追加 → **URL プレフィックス** `https://jp.pbprice.com`
2. 所有権確認: Vercel に  
   `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=（HTML タグの content 値）`  
   を Production に追加 → 再デプロイ → Search Console で「確認」
3. **サイトマップ** → `https://jp.pbprice.com/sitemap.xml` を送信

### Bing Webmaster Tools

1. [Bing Webmaster](https://www.bing.com/webmasters) に同ドメイン追加
2. サイトマップを同 URL で送信

### コマンド（ローカル or CI）

Google / Bing の sitemap ping API は廃止・制限されています。**Search Console / Bing Webmaster でサイトマップ送信が必須**です。`npm run ping:discovery` は IndexNow（`INDEXNOW_KEY` 設定時）と確認用です。

## 3. 毎週やる（流入の種）

| 施策 | 内容 |
|------|------|
| **X（手動・無料）** | `/pickleball/deals/ops` の「今日のX投稿」または deals のシェア文を **週2〜3回**。API 課金なし |
| **LINE（手動・無料）** | 商品・deals ページの **LINE** ボタンでコート／知人へ共有 |
| **コート** | タイ在住ならコート掲示板・LINE グループに「国内価格比較」1行 + URL（スパムにならない程度） |
| **比較 URL** | 人気2本の `/pickleball/compare?slugs=a,b` を1本投稿（検索意図に近い） |
| **価格 sync** | `npm run sync:jp` を月1〜2回（鮮度は SEO の間接要因） |

## 4. 数値の見方（GA4）

- **日本 1件** → ほぼ自分のアクセスか、Search Console 未登録で検索流入ゼロに近い状態
- GSC 登録後 **「検索パフォーマンス」** で表示回数・クリックを見る（GA より早く出る）

## 5. env（Vercel Production 推奨）

| 変数 | 用途 |
|------|------|
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | GA4 |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Search Console 確認 |
| `INDEXNOW_KEY` | IndexNow（任意・英数字キー、`https://jp.pbprice.com/{キー}.txt` と一致。`/indexnow-key.txt` はエイリアス） |
| `NEXT_PUBLIC_SITE_URL` | `https://jp.pbprice.com` |

---

**要点:** サイトは「待てば来る」状態ではない。**Search Console + 週次 SNS（deals ページのシェア文）** が国内向けの最小セットです。
