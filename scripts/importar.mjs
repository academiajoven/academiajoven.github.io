// Importa el contenido público de WordPress a archivos Markdown.
// Uso: npm run importar   (WP_URL permite indicar otro origen para pruebas)
import fs from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';
import Turndown from 'turndown';
import { tables } from 'turndown-plugin-gfm';
import matter from 'gray-matter';
import sharp from 'sharp';

const SITIO = 'https://academiajoven.es';
const WP = (process.env.WP_URL || SITIO).replace(/\/$/, '');
const RAIZ = path.resolve('src');
const OMITIR = new Set(['/', '/inicio/', '/yo-academica/', '/grupos-de-trabajo/', '/elementor-1212/', '/ultimate-blog-landing/', '/corporate-3-news/', '/publicaciones/']);
const FIJAS = ['2021/10/logo_10-1.png','2025/03/Diapositiva1.jpg','2025/03/Diapositiva3.jpg','2025/07/Diapositiva1.jpg','2025/07/Diapositiva2.jpg','2025/07/Diapositiva3.jpg','2025/07/Diapositiva4.jpg','2024/03/buzon-preview.png','2024/01/Ministerio.png','2024/11/IMG_20221027_165209-scaled.jpg','2022/06/logo-AJE-color.jpg','2025/12/Detectives-del-mar.png','2026/11/06_16_ERC-workshop.jpg','2026/05/Ciencia-y-musica-en-el-espacio.png','2022/05/AVISO-LEGAL.pdf','2022/05/POLITICAS-DE-PRIVACIDAD.pdf'];
const listados = JSON.parse(await fs.readFile(path.join(RAIZ, '_data/listados.json')));
const urlsListado = new Set(listados.map(l => l.url));
const avisos = [];
const archivos = new Map(); // ruta /wp-content/... -> ancho máximo

const esperar = ms => new Promise(r => setTimeout(r, ms));
async function pedir(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (migracion academiajoven)' } });
      if (r.ok || r.status === 404 || r.status === 400 || i === 3) return r;
    } catch (e) { if (i === 3) throw e; }
    await esperar(1500 * 2 ** i);
  }
}
async function todo(tipo, campos) {
  const res = [];
  for (let p = 1; ; p++) {
    const r = await pedir(`${WP}/wp-json/wp/v2/${tipo}?per_page=100&page=${p}&_fields=${campos}`);
    if (!r.ok) { if (p > 1 && r.status === 400) break; throw new Error(`${tipo} página ${p}: HTTP ${r.status}`); }
    res.push(...await r.json());
    if (p >= +(r.headers.get('x-wp-totalpages') || 1)) break;
  }
  return res;
}
async function enParalelo(lista, n, fn) {
  const cola = [...lista.entries()];
  await Promise.all(Array.from({ length: n }, async () => { while (cola.length) { const [i, x] = cola.shift(); await fn(x, i); } }));
}
const texto = html => cheerio.load(html || '', null, false).text().replace(/\s+/g, ' ').trim();
const esPropio = u => /(^|\.)academiajoven\.es$/.test(u.hostname);
function urlLocal(href) { // enlaces propios -> relativos a la raíz
  let u; try { u = new URL(href, SITIO + '/'); } catch { return href; }
  if (!/^https?:$/.test(u.protocol) || !esPropio(u)) return href;
  return u.pathname + u.search + u.hash;
}
function registrar(href, ancho = 1600) {
  const l = urlLocal(href);
  if (l.startsWith('/wp-content/uploads/')) {
    const ruta = decodeURI(l.split(/[?#]/)[0]);
    archivos.set(ruta, Math.max(archivos.get(ruta) || 0, ancho));
  }
  return l;
}

const td = new Turndown({ headingStyle: 'atx', bulletListMarker: '-', codeBlockStyle: 'fenced' });
td.use(tables);
td.keep(['iframe', 'details', 'video', 'audio', 'sup', 'sub', 'u']);
td.addRule('tarjetas', { filter: n => n.nodeName === 'UL' && n.classList.contains('rejilla'), replacement: (_, n) => `\n\n${n.outerHTML.replace(/\n\s*\n/g, '\n')}\n\n` });

function limpiar(html) {
  const $ = cheerio.load(html, null, false);
  $('script,style,noscript,svg,form,.row-bg-wrap,.screen-reader-text,.nectar-shape-divider-wrap,.sharing-default-minimal,.addtoany_share_save_container,#single-below-header').remove();
  $('*').contents().filter((_, n) => n.type === 'comment').remove();
  // Acordeones
  $('.wp-block-advgb-accordion-item, .toggle').each((_, e) => {
    const cab = $(e).find('.advgb-accordion-header-title, .toggle-title, > h3').first();
    const cuerpo = $(e).find('.advgb-accordion-body, .inner-toggle-wrap').first();
    if (!cab.length || !cuerpo.length) return;
    $(e).replaceWith(`<details><summary>${cheerio.load('<b></b>', null, false)('b').text(cab.text().trim()).html()}</summary>${cuerpo.html()}</details>`);
  });
  // Rejillas de Salient
  $('.nectar-post-grid-item').each((_, e) => {
    const a = $(e).find('a').first().attr('href'), img = $(e).find('img').first().attr('src'), t = $(e).find('.post-heading').first().text().trim();
    const li = $('<li><a><span></span></a></li>');
    li.find('a').attr('href', a || '#'); li.find('span').text(t);
    if (img) li.find('a').prepend($('<img alt="" loading="lazy">').attr('src', img));
    $(e).replaceWith(li);
  });
  $('li').each((_, e) => { const p = $(e).parent(); if (p.length && !p.is('ul,ol') && !p.is('li')) { const ul = $('<ul class="rejilla"></ul>'); p.children('li').first().before(ul); ul.append(p.children('li')); } });
  $('img').each((_, e) => {
    const i = $(e); let s = i.attr('data-src') || i.attr('data-nectar-img-src') || i.attr('src') || '';
    if (!s || s.startsWith('data:')) return i.remove();
    s = registrar(s);
    e.attribs = { src: s, alt: i.attr('alt') || '', loading: 'lazy' };
  });
  $('a[href]').each((_, e) => { $(e).attr('href', registrar($(e).attr('href'))); });
  $('iframe').each((_, e) => {
    const i = $(e); let s = i.attr('data-src') || i.attr('data-cky-src') || i.attr('src') || '';
    if (!s || s === 'about:blank') return i.remove();
    if (s.startsWith('//')) s = 'https:' + s;
    s = s.replace('://www.youtube.com/embed/', '://www.youtube-nocookie.com/embed/');
    e.attribs = { src: s, title: i.attr('title') || 'Contenido incrustado', loading: 'lazy', allowfullscreen: '' };
  });
  $('p,h1,h2,h3,h4,h5,h6').each((_, e) => { if (!$(e).text().trim() && !$(e).find('img,iframe').length) $(e).remove(); });
  $('*').each((_, e) => { if (e.attribs) for (const k of ['style', 'id', 'width', 'height']) if (!(e.name === 'iframe')) delete e.attribs[k]; });
  return $;
}
const aMarkdown = html => td.turndown(limpiar(html).html()).replace(/\n{3,}/g, '\n\n').trim();

async function cuerpoPublico(ruta) { // HTML ya maquetado, para lo hecho con el constructor visual
  const r = await pedir(WP + ruta);
  if (!r.ok) { avisos.push(`${ruta}: HTTP ${r.status}`); return null; }
  const $ = cheerio.load(await r.text());
  const z = $('.post-content .content-inner').first().length ? $('.post-content .content-inner').first()
    : $('.main-content > .row').last().length ? $('.main-content').first() : $('main').first();
  z.find('h1').first().remove();
  return z.html() || '';
}
async function escribir(rel, datos, cuerpo) {
  const f = path.join(RAIZ, rel);
  await fs.mkdir(path.dirname(f), { recursive: true });
  for (const k of Object.keys(datos)) if (datos[k] === undefined || datos[k] === '') delete datos[k];
  await fs.writeFile(f, matter.stringify('\n' + cuerpo + '\n', datos));
}

console.log('Leyendo', WP);
const cats = new Map((await todo('categories', 'id,slug,name')).map(c => [c.id, c.slug]));
const medios = new Map((await todo('media', 'id,source_url,alt_text')).map(m => [m.id, m]));
const entradas = await todo('posts', 'id,date,slug,link,title,excerpt,content,categories,featured_media');
const paginas = await todo('pages', 'id,link,title,content');
for (const d of ['entradas', 'paginas']) for (const f of await fs.readdir(path.join(RAIZ, d), { recursive: true })) if (f.endsWith('.md')) await fs.rm(path.join(RAIZ, d, f));
const vistas = new Set();

await enParalelo(entradas, 4, async p => {
  let u; try { u = new URL(p.link, SITIO + '/'); } catch { avisos.push(`Enlace no válido en la entrada ${p.id}: ${p.link}`); }
  const externa = !u || !esPropio(u) || u.pathname.startsWith('/wp-content/') || /^\/(test|web)\//.test(u.pathname) || u.pathname === '/';
  const m = medios.get(p.featured_media);
  const datos = {
    title: texto(p.title.rendered), date: new Date(p.date + 'Z'), categorias: p.categories.map(c => cats.get(c)).filter(Boolean),
    imagen: m ? registrar(m.source_url, externa ? 800 : 1200) : undefined, alt: m?.alt_text || undefined, extracto: texto(p.excerpt.rendered).replace(/\[vc_.*$/s, '').slice(0, 260)
  };
  let cuerpo = '';
  if (externa) datos.enlace = u ? registrar(u.href) : p.link;
  else {
    const ruta = decodeURI(u.pathname);
    if (vistas.has(ruta)) avisos.push(`Ruta repetida: ${ruta}`); vistas.add(ruta);
    datos.permalink = ruta.endsWith('/') ? ruta : ruta + '/';
    let html = p.content.rendered;
    if (/\[(vc_|nectar_)/.test(html)) html = await cuerpoPublico(u.pathname) ?? '';
    cuerpo = aMarkdown(html);
  }
  await escribir(`entradas/${p.date.slice(0, 4)}/${p.slug.slice(0, 80)}-${p.id}.md`, datos, cuerpo);
});

const intros = {};
await enParalelo(paginas, 3, async p => {
  const ruta = decodeURI(new URL(p.link, SITIO + '/').pathname);
  if (OMITIR.has(ruta) || vistas.has(ruta)) return;
  const html = await cuerpoPublico(new URL(p.link, SITIO + '/').pathname);
  if (html === null) return;
  if (urlsListado.has(ruta)) {
    const $ = cheerio.load(html, null, false);
    $('.nectar-post-grid-item,article.post,.posts-container,.nectar-post-grid-wrap,.blog-recent,.post-area,.nectar-recent-posts-slider').remove();
    const md = aMarkdown($.html());
    if (md.replace(/[#\s*_-]/g, '').length > 60) { intros[ruta] = md; avisos.push(`Revisar texto de cabecera: ${ruta}`); }
    return;
  }
  vistas.add(ruta);
  await escribir(`paginas/${ruta.replace(/^\/|\/$/g, '').replace(/\//g, '--')}.md`, { title: texto(p.title.rendered), permalink: ruta }, aMarkdown(html));
});
await fs.writeFile(path.join(RAIZ, '_data/intros.json'), JSON.stringify(intros, null, 2) + '\n');

FIJAS.forEach(f => registrar('/wp-content/uploads/' + f));
let bytes = 0, fallos = 0;
await enParalelo([...archivos], 6, async ([ruta, ancho]) => {
  const dest = path.join(RAIZ, ruta);
  if (!dest.startsWith(path.join(RAIZ, 'wp-content') + path.sep)) return;
  try { bytes += (await fs.stat(dest)).size; return; } catch {}
  const r = await pedir(WP + encodeURI(ruta));
  if (!r.ok) { fallos++; avisos.push(`Archivo no disponible (${r.status}): ${ruta}`); return; }
  let b = Buffer.from(await r.arrayBuffer());
  if (/\.(jpe?g|png|webp)$/i.test(ruta)) {
    try {
      const s = sharp(b).rotate().resize({ width: ancho, withoutEnlargement: true });
      const o = await (/\.png$/i.test(ruta) ? s.png({ compressionLevel: 9, palette: true }) : /\.webp$/i.test(ruta) ? s.webp({ quality: 80 }) : s.jpeg({ quality: 80, mozjpeg: true })).toBuffer();
      if (o.length < b.length) b = o;
    } catch (e) { avisos.push(`Imagen sin optimizar: ${ruta}`); }
  }
  if (b.length > 95e6) { avisos.push(`Supera el límite de GitHub: ${ruta}`); return; }
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, b); bytes += b.length;
});
await fs.mkdir('.cache', { recursive: true });
await fs.writeFile('.cache/avisos.txt', avisos.join('\n') + '\n');
console.log(`${entradas.length} entradas, ${paginas.length} páginas, ${archivos.size - fallos} archivos (${(bytes / 1e6).toFixed(0)} MB), ${avisos.length} avisos en .cache/avisos.txt`);
