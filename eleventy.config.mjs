import fs from 'node:fs';
import MarkdownIt from 'markdown-it';
export default function (cfg) {
  const md = new MarkdownIt({ html: true, linkify: false }).disable('code');
  cfg.setLibrary('md', md);
  cfg.addFilter('markdown', s => md.render(s || ''));
  cfg.addPassthroughCopy({ 'src/css': 'css', 'src/js': 'js', 'src/wp-content': 'wp-content', 'node_modules/@fontsource/open-sans/files/open-sans-latin-{400,600,700}-normal.woff2': 'fuentes', 'node_modules/@fontsource/jost/files/jost-latin-{500,600}-normal.woff2': 'fuentes', 'src/marca': 'marca' });
  cfg.addCollection('agenda', c => c.getFilteredByGlob('src/entradas/**/*.md').filter(e => e.data.evento && new Date(e.data.evento + 'T23:59:59Z') >= new Date()).sort((a, b) => a.data.evento.localeCompare(b.data.evento)));
  cfg.addCollection('academicos', c => c.getFilteredByGlob('src/entradas/**/*.md').filter(e => (e.data.categorias || []).includes('academicos-academicos') && e.data.imagen).sort((a, b) => a.data.title.localeCompare(b.data.title, 'es')));
  cfg.addCollection('yoacademica', c => c.getFilteredByGlob('src/entradas/**/*.md').filter(e => (e.data.categorias || []).includes('yo-academica')).sort((a, b) => b.date - a.date).slice(0, 4));
  cfg.addFilter('dia', d => +d.slice(8, 10));
  cfg.addFilter('mes', d => new Intl.DateTimeFormat('es-ES', { month: 'long', timeZone: 'UTC' }).format(new Date(d)));
  cfg.addFilter('cuantos', (es, cat) => es.filter(e => (e.data.categorias || []).includes(cat)).length);
  // Lo que aún no está en el repositorio se sirve desde la web original.
  cfg.addTransform('archivos', function (html) {
    if (!(this.page.outputPath || '').endsWith('.html')) return html;
    return html.replace(/(["'(])(\/wp-content\/uploads\/[^"'()<>]+)/g, (t, a, r) => {
      let f = r.split(/[?#]/)[0]; try { f = decodeURI(f); } catch {}
      return fs.existsSync('src' + f) ? t : a + 'https://academiajoven.es' + r;
    });
  });
  cfg.addFilter('fecha', d => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d)));
  const SIN_FECHA = ['academicos', 'junta-de-gobierno', 'administracion', 'yo-academica', 'grupos-trabajo', 'programas', 'proximos'];
  cfg.addFilter('conFecha', cs => !(cs || []).some(c => SIN_FECHA.some(s => c.startsWith(s))));
  cfg.addFilter('iso', d => new Date(d).toISOString().slice(0, 10));
  cfg.addFilter('destino', e => e.data.enlace || e.url);
  const hoy = new Date().toISOString().slice(0, 10), LIMITE = 24;
  const cats = e => e.data.categorias || [];
  const vencido = e => e.data.evento && e.data.evento < hoy;
  const porAnio = x => { const m = new Map(); x.forEach(e => { const y = e.date.getUTCFullYear(); m.set(y, [...(m.get(y) || []), e]); }); return m; };
  cfg.addFilter('grupos', (entradas, l) => {
    if (l.agenda) { // próximos: solo los que no han pasado, por orden de celebración
      const x = entradas.filter(e => cats(e).includes('proximos') && !vencido(e)).sort((a, b) => (a.data.evento || '9').localeCompare(b.data.evento || '9'));
      return x.length ? [{ entradas: x }] : [];
    }
    return l.grupos.flatMap(g => {
      let x = entradas.filter(e => cats(e).some(c => g.cats.includes(c)) || (vencido(e) && g.cats.includes('eventos-' + e.data.evento.slice(0, 4))));
      x.sort(l.orden === 'nombre' ? (a, b) => a.data.title.localeCompare(b.data.title, 'es') : l.orden === 'fecha_asc' ? (a, b) => a.date - b.date : (a, b) => b.date - a.date);
      if (l.anio) x = porAnio(x).get(l.anio) || [];
      else if (l.porAnio) x = x.slice(0, LIMITE);
      return [{ titulo: g.titulo, entradas: x }];
    }).filter(g => g.entradas.length);
  });
  cfg.addFilter('anios', es => [...porAnio(es.filter(e => cats(e).includes('noticias'))).keys()].sort((a, b) => b - a));
  cfg.addFilter('futuro', e => !!e.data.evento && e.data.evento >= hoy);
  cfg.addFilter('pendiente', d => !!d && d >= hoy);
  cfg.addFilter('cierre', (t, d) => (d >= hoy ? t : t.replace('Convocatoria 2027, abierta', 'Convocatoria 2027, cerrada').replace('se reciben **hasta', 'se recibieron **hasta').replace(', y ese plazo no se ampliará', '').replace('Las solicitudes se envían a', 'Las solicitudes se enviaban a')));
  cfg.addFilter('seccion', (menu, url) => menu.find(m => m.h && m.h.some(h => h[1] === url)));
  cfg.addFilter('es', (cs, c) => (cs || []).some(x => x.startsWith(c)));
  cfg.addFilter('acordeon', html => html.replace(/<h2>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2>|$)/g, (_, t, c) => {
    const n = (c.match(/<iframe/g) || []).length;
    return `<details class="tema"><summary>${t}${n ? `<small>${n} ${n === 1 ? 'vídeo' : 'vídeos'}</small>` : ''}</summary><div class="videos">${c}</div></details>`;
  }));
  cfg.addCollection('entradas', c => c.getFilteredByGlob('src/entradas/**/*.md'));
  cfg.addCollection('ultimas', c => c.getFilteredByGlob('src/entradas/**/*.md').filter(e => (e.data.categorias || []).includes('noticias')).sort((a, b) => b.date - a.date).slice(0, 6));
  return { dir: { input: 'src', output: '_site' }, markdownTemplateEngine: false, htmlTemplateEngine: 'njk' };
}
