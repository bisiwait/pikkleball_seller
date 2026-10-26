import Link from "next/link";
import { getSiteMarket } from "@/lib/market";

import { getGaMeasurementId } from "@/lib/analytics/ga-id";

const gaEnabled = getGaMeasurementId() != null;

export async function SiteFooter() {
  const market = await getSiteMarket();

  if (market === "jp") {
    return (
      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <nav className="mb-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-zinc-700">
            <Link href="/pickleball" className="hover:text-emerald-800">
              パドル一覧
            </Link>
            <Link href="/pickleball/list" className="hover:text-emerald-800">
              全モデル
            </Link>
            <Link href="/pickleball/guide/osusume" className="hover:text-emerald-800">
              おすすめ
            </Link>
            <Link href="/pickleball/guide/beginner" className="hover:text-emerald-800">
              初心者
            </Link>
            <Link href="/pickleball/guide/yasui" className="hover:text-emerald-800">
              安いパドル
            </Link>
            <Link href="/pickleball/brand" className="hover:text-emerald-800">
              ブランド別
            </Link>
            <Link href="/pickleball/deals" className="hover:text-emerald-800">
              セール・値下げ
            </Link>
            <Link href="/pickleball/compare" className="hover:text-emerald-800">
              2本比較
            </Link>
            <a
              href="/feed/deals.xml"
              className="hover:text-emerald-800"
            >
              RSS
            </a>
          </nav>
          <p className="text-sm leading-relaxed text-zinc-600">
            当サイトの購入リンクには、Amazon.co.jp・楽天市場・Yahoo!ショッピングなどのアフィリエイト（紹介）プログラムを利用している場合があります。リンク経由の購入により、当サイト運営者が報酬を受け取ることがあります。
          </p>
          <p className="mt-3 text-sm leading-relaxed text-zinc-500">
            表示価格・在庫は各国内ショップの情報に基づく目安です。送料は国内配送の概算です。購入前に必ず各店舗で最新情報をご確認ください。
          </p>
          <p className="mt-3 text-xs text-zinc-400">
            価格情報の取得に{" "}
            <a
              href="https://developer.yahoo.co.jp/sitemap/"
              className="underline hover:text-zinc-600"
              rel="noopener noreferrer"
              target="_blank"
            >
              Yahoo! JAPAN Webサービス
            </a>
            を利用しています。
          </p>
          {gaEnabled ? (
            <p className="mt-3 text-xs text-zinc-400">
              アクセス解析のため Google Analytics を利用しています（Cookie
              を使用する場合があります）。
            </p>
          ) : null}
          <p className="mt-6 text-xs text-zinc-400">
            © {new Date().getFullYear()} PBprice JP · jp.pbprice.com
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-zinc-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <p className="text-sm leading-relaxed text-zinc-600">
          Outbound purchase links (for example Shop now) may use affiliate
          programs such as Amazon Associates, Pickleball Central, and Pickleball
          Warehouse. We may earn a commission when you buy through those links.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-zinc-500">
          As an Amazon Associate I earn from qualifying purchases. Some outbound
          links may participate in other affiliate programs. Prices and stock
          status are sourced from each retailer and may change without notice.
          Please confirm the latest details on the retailer&apos;s site before
          purchasing.
        </p>
        {gaEnabled ? (
          <p className="mt-3 text-xs text-zinc-400">
            We use Google Analytics to measure traffic (may use cookies).
          </p>
        ) : null}
        <p className="mt-6 text-xs text-zinc-400">
          © {new Date().getFullYear()} PBprice · pbprice.com
        </p>
      </div>
    </footer>
  );
}
