/**
 * Category page URLs for mall HTML scrapers.
 */

export const PICKLEBALL_CENTRAL_CATEGORY_URLS = [
  "https://pickleballcentral.com/paddles/by-brand/6-0-six-zero-pickleball-paddles/",
  "https://pickleballcentral.com/paddles/by-brand/joola-pickleball-paddles/",
  "https://pickleballcentral.com/paddles/by-brand/selkirk-sports/",
  "https://pickleballcentral.com/paddles/by-brand/crbn-pickleball-paddles/",
  "https://pickleballcentral.com/paddles/by-brand/paddletek-pickleball-paddles/",
  "https://pickleballcentral.com/paddles/by-brand/gearbox-pickleball/",
  "https://pickleballcentral.com/paddles/by-brand/diadem-pickleball/",
  "https://pickleballcentral.com/paddles/by-brand/11six24/",
  "https://pickleballcentral.com/paddles/by-brand/friday-pickle/",
  ...Array.from({ length: 19 }, (_, index) =>
    index === 0
      ? "https://pickleballcentral.com/paddles/all-pickleball-paddles/"
      : `https://pickleballcentral.com/paddles/all-pickleball-paddles/?page=${index + 1}`,
  ),
];

export const PICKLEBALL_WAREHOUSE_CATEGORY_URLS = [
  "https://www.pickleballwarehouse.com/Six_Zero_Pickleball_Paddles/catpage-SIXZEROPAD.html",
  "https://www.pickleballwarehouse.com/JOOLA_Pickleball_Paddles/catpage-JOOLAPAD.html",
  "https://www.pickleballwarehouse.com/Selkirk_Pickleball_Paddles/catpage-SELKPADDLES.html",
  "https://www.pickleballwarehouse.com/CRBN_Pickleball_Paddles/catpage-CRBNPAD.html",
  "https://www.pickleballwarehouse.com/Paddletek_Pickleball_Paddles/catpage-PTEKPBP.html",
  "https://www.pickleballwarehouse.com/Gearbox_Pickleball_Paddles/catpage-GEARBOXPBP.html",
  "https://www.pickleballwarehouse.com/Diadem_Pickleball_Paddles/catpage-DIAPBP.html",
  "https://www.pickleballwarehouse.com/11SIX24_Pickleball_Paddles/catpage-11SIXPADD.html",
  "https://www.pickleballwarehouse.com/RPM_Pickleball_Paddles/catpage-RPMPADDLE.html",
  "https://www.pickleballwarehouse.com/adidas_Pickleball_Paddles/catpage-ADIPPAD.html",
  "https://www.pickleballwarehouse.com/Babolat_Pickleball_Paddles/catpage-BABPBP.html",
  "https://www.pickleballwarehouse.com/Engage_Pickleball_Paddles/catpage-ENPBP.html",
  "https://www.pickleballwarehouse.com/Franklin_Pickleball_Paddles/catpage-PBXPADDLES.html",
  "https://www.pickleballwarehouse.com/HEAD_Pickleball_Paddles/catpage-HEADPBP.html",
  "https://www.pickleballwarehouse.com/Wilson_Pickleball_Paddles/catpage-WILSONPBP.html",
];
