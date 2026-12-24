import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMarketPublicUrl } from "@/lib/market/config";
import { getSiteMarket } from "@/lib/market/server";

export const revalidate = 86400;

const SITEMAP_URL = "https://jp.pbprice.com/sitemap.xml";
const GSC_HOME = "https://search.google.com/search-console";

export async function generateMetadata(): Promise<Metadata> {
  const market = await getSiteMarket();
  if (market !== "jp") return {};
  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const title = "無料で売上を伸ばす — 運用のしかた（PBprice JP）";
  const description =
    "楽天アフィ・Search Console・週次シェアの手順を1ページにまとめました。GitHub は不要です。";
  return {
    title,
    description,
    robots: { index: false, follow: true },
    alternates: { canonical: `${origin}/pickleball/guide/unyou` },
    openGraph: { title, description, url: `${origin}/pickleball/guide/unyou`, type: "article" },
  };
}

export default async function UnyouGuidePage() {
  const market = await getSiteMarket();
  if (market !== "jp") notFound();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <p className="text-sm text-zinc-500">
        <Link href="/pickleball/guide" className="hover:text-zinc-900">
          ← ガイド一覧
        </Link>
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900">
        無料で売上を伸ばす運用
      </h1>
      <p className="mt-3 leading-relaxed text-zinc-600">
        価格の自動更新だけではクリックは増えません。
        <strong className="font-medium text-zinc-900">週2〜3回のシェア</strong>
        と、初回だけの検索登録がセットです。
      </p>

      <section className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
        <h2 className="text-lg font-semibold text-zinc-900">
          いまサイト側ですでに済んでいること
        </h2>
        <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-zinc-700">
          <li>Google 所有権確認用タグ（HTML）を全ページに設置済み</li>
          <li>サイトマップ・RSS・商品の構造化データ</li>
          <li>楽天・Amazon.co.jp・Yahoo の価格を毎日自動更新（GitHub Actions）</li>
          <li>GA4 計測（本番に設定済みのとき）</li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-zinc-900">
          あなたがやること①（初回5分・無料）
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          Google Search Console にサイトを登録すると、検索からの表示・クリックが見えるようになります。
        </p>
        <ol className="mt-4 space-y-4 text-sm text-zinc-800">
          <li className="rounded-lg border border-zinc-200 bg-white p-4">
            <span className="font-semibold">1. Search Console を開く</span>
            <br />
            <a
              href={GSC_HOME}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block font-medium text-emerald-700 hover:underline"
            >
              Google Search Console
            </a>
            に Google アカウントでログイン
          </li>
          <li className="rounded-lg border border-zinc-200 bg-white p-4">
            <span className="font-semibold">2. プロパティを追加</span>
            <br />
            種類: <strong>URL プレフィックス</strong> →{" "}
            <code className="rounded bg-zinc-100 px-1">https://jp.pbprice.com</code>
          </li>
          <li className="rounded-lg border border-zinc-200 bg-white p-4">
            <span className="font-semibold">3. 所有権の確認</span>
            <br />
            方法: <strong>HTML タグ</strong> を選び「確認」をクリック（サイトにタグ済みのためそのまま成功するはず）
          </li>
          <li className="rounded-lg border border-zinc-200 bg-white p-4">
            <span className="font-semibold">4. サイトマップを送信</span>
            <br />
            左メニュー「サイトマップ」→ 新しいサイトマップに次を貼って送信:
            <br />
            <code className="mt-2 block break-all rounded bg-zinc-100 p-2 text-xs">
              sitemap.xml
            </code>
            <span className="mt-1 block text-xs text-zinc-500">
              フル URL: {SITEMAP_URL}
            </span>
          </li>
        </ol>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-zinc-900">
          あなたがやること②（毎週15分・無料）
        </h2>
        <ol className="mt-3 list-inside list-decimal space-y-2 text-sm text-zinc-700">
          <li>
            <Link href="/pickleball/deals" className="font-medium text-emerald-700 hover:underline">
              セール・今すぐ買える一覧
            </Link>
            の「今週シェアする3本」から1〜2本を{" "}
            <strong>X または LINE</strong> に投稿（有料 API 不要）
          </li>
          <li>月1回、同ページ上部の一覧シェアも投稿</li>
          <li>
            <Link href="/pickleball" className="font-medium text-emerald-700 hover:underline">
              カタログ
            </Link>
            の「迷ったら比較から」を月1回シェア
          </li>
        </ol>
        <Link
          href="/pickleball/deals"
          className="mt-4 inline-flex rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          今すぐ deals を開く
        </Link>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-zinc-900">月1の確認（無料）</h2>
        <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-zinc-700">
          <li>Search Console → 検索パフォーマンス（表示・クリック）</li>
          <li>楽天アフィリエイト → クリック・成果</li>
        </ul>
      </section>

      <p className="mt-10 text-xs text-zinc-500">
        Bing も登録する場合は{" "}
        <a
          href="https://www.bing.com/webmasters"
          target="_blank"
          rel="noopener noreferrer"
          className="text-emerald-700 hover:underline"
        >
          Bing Webmaster Tools
        </a>
        に同じ URL とサイトマップを登録します（任意）。
      </p>
    </div>
  );
}