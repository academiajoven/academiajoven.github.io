// Tras generar la web, crea versiones ligeras (WebP) de las fotos de las tarjetas y las enlaza.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import sharp from 'sharp';
const S = '_site', CACHE = '.cache/mini', ANCHOS = [320, 640];
await fs.mkdir(CACHE, { recursive: true }); await fs.mkdir(`${S}/mini`, { recursive: true });
const pags = (await fs.readdir(S, { recursive: true })).filter(f => f.endsWith('.html'));
const ID = r => crypto.createHash('sha1').update(r).digest('hex').slice(0, 12);
const dec = r => { try { return decodeURI(r); } catch { return r; } };
const pend = new Map(), ok = new Set();
const html = new Map();
// Solo las listas de tarjetas y la portada: el resto de fotos se deja a su tamaño
const LISTA = /<ul[^>]*class="(?:rejilla|accesos)[^>]*>[\s\S]*?<\/ul>|<div class="actualidad">[\s\S]*?<\/div>|<section class="(?:titulares|yo)">[\s\S]*?<\/section>/g;
const IMG = /<img ([^>]*?)src="(\/wp-content\/uploads\/[^"]+\.(?:jpe?g|jpe|png|webp))"([^>]*)>/gi;
for (const p of pags) {
  const t = await fs.readFile(path.join(S, p), 'utf8'); html.set(p, t);
  for (const [b] of t.matchAll(LISTA)) for (const m of b.matchAll(IMG)) pend.set(m[2], ID(m[2]));
}
const cola = [...pend];
await Promise.all(Array.from({ length: os.cpus().length }, async () => {
  while (cola.length) {
    const [r, id] = cola.shift();
    try {
      for (const w of ANCHOS) {
        const c = `${CACHE}/${id}-${w}.webp`;
        try { await fs.access(c); } catch { await sharp(path.join(S, dec(r))).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 74 }).toFile(c); }
        await fs.copyFile(c, `${S}/mini/${id}-${w}.webp`);
      }
      ok.add(r);
    } catch (e) { console.warn('Sin miniatura:', r, e.message); }
  }
}));
for (const [p, t] of html) {
  const n = t.replace(LISTA, b => b.replace(IMG, (m, a, r, z) => !ok.has(r) ? m : `<img ${a}src="/mini/${pend.get(r)}-640.webp" srcset="/mini/${pend.get(r)}-320.webp 320w, /mini/${pend.get(r)}-640.webp 640w" sizes="(max-width: 860px) 45vw, 260px" decoding="async"${z}>`));
  if (n !== t) await fs.writeFile(path.join(S, p), n);
}
console.log(`${ok.size} miniaturas`);
