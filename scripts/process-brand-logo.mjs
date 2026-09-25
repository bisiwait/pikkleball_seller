import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const assetsDir =
  "C:/Users/ADMIN/.cursor/projects/c-Users-ADMIN-OneDrive-development-pikkleball-seller/assets";
const brandDir = path.resolve("public/brand");

fs.mkdirSync(brandDir, { recursive: true });

const headerSrc = path.join(assetsDir, "pbprice-logo-header.png");
const emblemSrc = path.join(assetsDir, "pbprice-emblem.png");

const headerMeta = await sharp(headerSrc)
  .trim({ threshold: 12 })
  .resize({ height: 72, withoutEnlargement: false })
  .png({ compressionLevel: 9 })
  .toFile(path.join(brandDir, "pbprice-logo-header.png"));

const emblemMeta = await sharp(emblemSrc)
  .trim({ threshold: 12 })
  .resize({ width: 72, height: 72, fit: "contain", background: "#ffffff" })
  .png({ compressionLevel: 9 })
  .toFile(path.join(brandDir, "pbprice-emblem.png"));

await sharp(emblemSrc)
  .trim({ threshold: 12 })
  .resize({ width: 32, height: 32, fit: "contain", background: "#ffffff" })
  .png({ compressionLevel: 9 })
  .toFile(path.join(brandDir, "pbprice-emblem-32.png"));

console.log(
  JSON.stringify({
    header: headerMeta,
    emblem: emblemMeta,
  }),
);
