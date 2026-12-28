// Índice del buscador: las páginas de la web y también las noticias que enlazan a otros sitios.
import fs from 'node:fs/promises';
import path from 'node:path';
import * as pagefind from 'pagefind';
import matter from 'gray-matter';
const TIPO = c => /^pr\d\d$/.test(c) ? 'Premios' : /^(ri\d{4}|representacion-institucional)$/.test(c) ? 'Representación' : /^(fundacion-muy-interesante|radio-uned|el-pais-con-tu-futuro)$/.test(c) ? 'Divulgación' : c === 'noticias' ? 'En los medios' : null;
const { index } = await pagefind.createIndex({ forceLanguage: undefined });
const r = await index.addDirectory({ path: '_site' });
if (r.errors.length) throw new Error(r.errors.join('\n'));
let n = 0; const vistas = new Set();
for (const f of await fs.readdir('src/entradas', { recursive: true })) {
  if (!f.endsWith('.md')) continue;
  const d = matter(await fs.readFile(path.join('src/entradas', f), 'utf8')).data;
  if (!d.enlace || !d.title || vistas.has(d.title + d.enlace)) continue;
  vistas.add(d.title + d.enlace);
  const fecha = new Date(d.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const { errors } = await index.addCustomRecord({
    url: d.enlace, language: 'es', content: `${fecha}. ${d.title} ${d.extracto || ''}`,
    meta: { title: d.corto || d.title }, filters: { Tipo: [(d.categorias || []).map(TIPO).find(Boolean) || 'En los medios'] }
  });
  if (errors.length) console.warn(f, errors); else n++;
}
await index.writeFiles({ outputPath: '_site/pagefind' });
await pagefind.close();
console.log(`Buscador: ${r.page_count} páginas y ${n} noticias externas`);
