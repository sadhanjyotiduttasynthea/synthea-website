// Generates responsive WebP sizes from assets-src/ into public/media/.
import sharp from "sharp";
import { readdir } from "node:fs/promises";
const widths = [640, 1024, 1672];
for (const f of (await readdir("assets-src")).filter((f) => f.endsWith(".webp"))) {
  const base = f.replace(/\.webp$/, "");
  for (const w of widths) {
    const info = await sharp(`assets-src/${f}`).resize({ width: w, withoutEnlargement: true }).webp({ quality: w > 1100 ? 80 : 76, effort: 6 }).toFile(`public/media/${base}-${w}.webp`);
    process.stdout.write(`${base}-${w}: ${Math.round(info.size / 1024)}KB  `);
  }
  console.log();
}
