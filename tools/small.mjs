// Phone-sized copies of large pictures: node tools/small.mjs  (run after adding pictures to public/media or public/v2/c)
import { existsSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import sharp from 'sharp';
let n = 0, a = 0, b = 0;
for (const [dir, min, w] of [['public/media', 900, 720], ['public/v2/c', 560, 480]]) {
  const files = readdirSync(dir).filter((f) => f.endsWith('.webp') && !f.endsWith('-s.webp') && !existsSync(`${dir}/${f.slice(0, -5)}-s.webp`));
  for (let i = 0; i < files.length; i += 4) await Promise.all(files.slice(i, i + 4).map(async (f) => {
    const src = `${dir}/${f}`, out = `${dir}/${f.slice(0, -5)}-s.webp`, m = await sharp(src).metadata(), size = statSync(src).size;
    if (m.width < min || size < 30000 || m.pages > 1) return;
    await sharp(src).resize(w).webp({ quality: 78, effort: 5 }).toFile(out);
    const s = statSync(out).size; if (s > size * .75) return unlinkSync(out);
    n++; a += size; b += s;
  }));
}
console.log(n, 'small copies', Math.round(a / 1024), 'KB ->', Math.round(b / 1024), 'KB');
