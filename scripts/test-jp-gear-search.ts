import { pickBestListingMatch } from "./lib/jp-price-sync/gear-search";
import type { MasterGearRecord } from "../src/lib/matching/matcher";

const rakutenCoralHybrid = {
  title:
    "【正規代理店】シックスゼロ コーラル ハイブリッド 16mm ピックルボール パドル Six Zero Coral Hybrid プロ仕様 USAP認定 カーボンファイバー",
  price: 35860,
  url: "https://item.rakuten.co.jp/by-org/sz-coral-h/",
  currency: "JPY",
};

const rakutenCoralLw = {
  title:
    "【正規代理店】Six Zero シックスゼロ Coral 16mm Lightweight コーラル ライトウェイト ピックルボール パドル USA Pickleball公認",
  price: 35860,
  url: "https://item.rakuten.co.jp/by-org/sz-coral-lw/",
  currency: "JPY",
};

const gears: MasterGearRecord[] = [
  {
    id: "pro",
    brand: "Six Zero",
    model: "Coral Pro Hybrid 16mm",
    slug: "six-zero-coral-pro-hybrid-16mm",
    specs: { thickness_mm: 16 },
  },
  {
    id: "hybrid",
    brand: "Six Zero",
    model: "Coral Hybrid 16mm",
    slug: "six-zero-coral-hybrid-16mm",
    specs: { thickness_mm: 16 },
  },
  {
    id: "lw",
    brand: "Six Zero",
    model: "Coral Hybrid 16mm Lightweight",
    slug: "six-zero-coral-hybrid-lightweight-16mm",
    specs: { thickness_mm: 16 },
  },
];

function assertMatch(
  label: string,
  listing: (typeof rakutenCoralHybrid),
  gear: MasterGearRecord,
  expected: boolean,
) {
  const picked = pickBestListingMatch([listing], gear, gears);
  const matched = picked !== null;
  if (matched !== expected) {
    console.error(`${label}: expected ${expected ? "match" : "no match"}, got ${matched}`);
    process.exit(1);
  }
}

assertMatch("pro vs coral-h", rakutenCoralHybrid, gears[0], false);
assertMatch("hybrid vs coral-h", rakutenCoralHybrid, gears[1], true);
assertMatch("lw vs coral-h", rakutenCoralHybrid, gears[2], false);
assertMatch("pro vs coral-lw", rakutenCoralLw, gears[0], false);
assertMatch("hybrid vs coral-lw", rakutenCoralLw, gears[1], false);
assertMatch("lw vs coral-lw", rakutenCoralLw, gears[2], true);

const bnbArtisanTrap = {
  title:
    "【中古】【輸入品・未使用】J.K. Adams 17-3/4-Inch-by-11-Inch Hardwood Artisan Cutting Board%カンマ% Paddle-Shaped by J.K. Adams",
  price: 39168,
  url: "https://item.rakuten.co.jp/skymarketplus/b0015rwx02/",
  currency: "JPY",
};

const bnbOriginalTrap = {
  title:
    "スイートスポットトレーニング ピックルボールパドル オリジナルピックルボールトレーナー練習用パドル ミニヘッド ショット スイングトレーニング用エクストラロングハンドル 16mmコア T700カーボンフェイス Franklin Sports フランクリンスポーツ",
  price: 14980,
  url: "https://item.rakuten.co.jp/palmsamerica/ays6dzrkhw/",
  currency: "JPY",
};

const bnbGears: MasterGearRecord[] = [
  {
    id: "bnb-artisan",
    brand: "Bread & Butter",
    model: "The Artisan 16mm",
    slug: "bread-butter-the-artisan-16mm",
    specs: { thickness_mm: 16 },
  },
  {
    id: "bnb-original",
    brand: "Bread & Butter",
    model: "The Original 16mm",
    slug: "bread-butter-the-original-16mm",
    specs: { thickness_mm: 16 },
  },
  ...gears,
];

assertMatch("bnb artisan vs cutting board", bnbArtisanTrap, bnbGears[0], false);
assertMatch("bnb original vs franklin trainer", bnbOriginalTrap, bnbGears[1], false);

console.log("JP gear search variant guards passed.");
