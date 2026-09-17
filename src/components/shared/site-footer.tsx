export function SiteFooter() {
  return (
    <footer className="border-t border-zinc-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <p className="text-sm leading-relaxed text-zinc-600">
          当サイトの「ショップへ」などの購入リンクには、Amazon Associates・Pickleball
          Central・Pickleball Warehouse
          などのアフィリエイト（紹介）プログラムを利用している場合があります。リンク経由の購入により、当サイト運営者が報酬を受け取ることがあります。
        </p>
        <p className="mt-3 text-sm leading-relaxed text-zinc-500">
          As an Amazon Associate I earn from qualifying purchases. Some outbound
          links may participate in other affiliate programs. Prices and stock
          status are sourced from each retailer and may change without notice.
          Please confirm the latest details on the retailer&apos;s site before
          purchasing.
        </p>
        <p className="mt-6 text-xs text-zinc-400">
          © {new Date().getFullYear()} GearCompare · pbprice.com
        </p>
      </div>
    </footer>
  );
}
