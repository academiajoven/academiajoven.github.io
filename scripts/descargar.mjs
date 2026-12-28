// Descarga las imágenes y documentos citados en src/. Se puede interrumpir y repetir.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const WP = (process.env.WP_URL || 'https://academiajoven.es').replace(/\/$/, '');
const N = +(process.env.N || 2), RAIZ = path.resolve('src'), anchos = new Map(), fallos = [];
for (const f of await fs.readdir(RAIZ, { recursive: true })) {
  if (!/\.(md|njk|json)$/.test(f)) continue;
  const t = await fs.readFile(path.join(RAIZ, f), 'utf8');
  const chica = /^enlace:/m.test(t);
  for (let [r] of t.matchAll(/(?<![\w])\/wp-content\/uploads\/[^"'<>\n?#]+?\.(?:jpe?g|jpe|bmp|png|webp|gif|svg|pdf|docx?|xlsx?|pptx?|odt|zip|mp[34]|avif)(?![\w.-]*\.(?:jpe?g|png|webp|pdf)\b)\b/gi)) {
    try { r = decodeURI(r); } catch {}
    r = r.replace(/\\([()_*\[\]])/g, '$1');
    anchos.set(r, Math.max(anchos.get(r) || 0, chica ? 800 : 1600));
  }
}
const prioridad = r => /logo_10-1|Diapositiva|buzon-preview|Ministerio|IMG_20221027|logo-AJE-color/.test(r) || primero.has(r) ? 0 : 1;
const primero = new Set((process.env.PRIMERO ? await fs.readFile(process.env.PRIMERO, 'utf8') : '').split('\n'));
const cola = [...anchos].sort((a, b) => prioridad(a[0]) - prioridad(b[0])); let hechos = 0;
async function bajar([ruta, ancho]) {
  const dest = path.join(RAIZ, ruta);
  if (!dest.startsWith(path.join(RAIZ, 'wp-content') + path.sep)) return;
  try { await fs.access(dest); return; } catch {}
  let r;
  for (let i = 0; i < 4; i++) {
    try { r = await fetch(WP + encodeURI(ruta), { signal: AbortSignal.timeout(90000) }); if (r.ok || r.status === 404) break; } catch { r = null; }
    await new Promise(x => setTimeout(x, 2000 * 2 ** i));
  }
  if (!r?.ok || /text\/html/.test(r.headers.get('content-type') || '')) { fallos.push(`${r?.status ?? 'sin respuesta'} ${ruta}`); return; }
  let b = Buffer.from(await r.arrayBuffer());
  if (/\.(jpe?g|png|webp)$/i.test(ruta)) try {
    const s = sharp(b).rotate().resize({ width: ancho, withoutEnlargement: true });
    const o = await (/\.png$/i.test(ruta) ? s.png({ palette: true }) : /\.webp$/i.test(ruta) ? s.webp({ quality: 80 }) : s.jpeg({ quality: 80, mozjpeg: true })).toBuffer();
    if (o.length < b.length) b = o;
  } catch { fallos.push(`sin optimizar ${ruta}`); }
  if (b.length > 95e6) { fallos.push(`demasiado grande ${ruta}`); return; }
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest + '.tmp', b); await fs.rename(dest + '.tmp', dest);
}
await Promise.all(Array.from({ length: N }, async () => { while (cola.length) { await bajar(cola.shift()); if (++hechos % 50 === 0) console.log(`${hechos}/${anchos.size}`); } }));
await fs.mkdir('.cache', { recursive: true });
await fs.writeFile('.cache/fallos.txt', fallos.join('\n') + '\n');
console.log(`Terminado: ${anchos.size} archivos citados, ${fallos.length} incidencias en .cache/fallos.txt`);
