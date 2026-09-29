export function SeoAutomationStatus() {
  return (
    <section className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-5">
      <h2 className="text-lg font-semibold text-emerald-950">検索・インデックス（サーバー側で自動）</h2>
      <p className="mt-2 text-sm leading-relaxed text-emerald-900">
        Google Search Console で URL を1本ずつ登録する作業は<strong>不要</strong>です。以下は本番で動いています。
      </p>
      <ul className="mt-4 space-y-2 text-sm text-emerald-950">
        <li className="flex gap-2">
          <span aria-hidden>✓</span>
          <span>
            サイトマップ <code className="text-xs">/sitemap.xml</code>（jp のみ・441 URL）
          </span>
        </li>
        <li className="flex gap-2">
          <span aria-hidden>✓</span>
          <span>IndexNow（毎日 Cron + GitHub で sitemap 全 URL 通知）</span>
        </li>
        <li className="flex gap-2">
          <span aria-hidden>✓</span>
          <span>
            <code className="text-xs">robots.txt</code> と canonical（jp.pbprice.com）
          </span>
        </li>
        <li className="flex gap-2">
          <span aria-hidden>✓</span>
          <span>価格 sync（GitHub Actions 日次）</span>
        </li>
      </ul>
      <p className="mt-4 text-xs text-emerald-800">
        GSC のサイトマップが「成功」なら、あとは Google が順にクロールします。表示回数は GSC
        の「検索パフォーマンス」で数週間後から確認できます。
      </p>
    </section>
  );
}
