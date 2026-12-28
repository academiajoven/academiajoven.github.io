import fs from 'node:fs';
import crypto from 'node:crypto';
import MarkdownIt from 'markdown-it';
export default function (cfg) {
  const md = new MarkdownIt({ html: true, linkify: false }).disable('code');
  // Los títulos llevan un identificador para poder enlazarlos
  const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  md.core.ruler.push('ids', st => { const v = new Set(); st.tokens.forEach((t, i) => { if (t.type !== 'heading_open') return; const id = slug((st.tokens[i + 1].children || []).filter(c => c.type === 'text').map(c => c.content).join('')); if (id && !v.has(id)) { v.add(id); t.attrSet('id', id); } }); });
  // La dirección cambia con el contenido: así el navegador nunca usa estilos antiguos
  cfg.addFilter('version', r => r + '?v=' + crypto.createHash('md5').update(fs.readFileSync('src' + r)).digest('hex').slice(0, 8));
  cfg.addFilter('slug_es', slug);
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
  cfg.addFilter('destino', e => e.data.enlace || e.data.fusionada || e.url);
  const hoy = new Date().toISOString().slice(0, 10), LIMITE = 24;
  const cats = e => e.data.categorias || [];
  const vencido = e => e.data.evento && e.data.evento < hoy;
  const porAnio = x => { const m = new Map(); x.forEach(e => { const y = e.date.getUTCFullYear(); m.set(y, [...(m.get(y) || []), e]); }); return m; };
  const TIPOS = {
    medios: /^noticias$/, premios: /^pr\d\d$/, representacion: /^(representacion-institucional|ri\d{4})$/,
    divulgacion: /^(fundacion-muy-interesante|radio-uned|el-pais-con-tu-futuro)$/
  };
  TIPOS.todas = { test: c => ['medios', 'premios', 'representacion', 'divulgacion'].some(t => TIPOS[t].test(c)) };
  const deTipo = (es, t) => es.filter(e => cats(e).some(c => TIPOS[t].test(c)));
  const recientes = (a, b) => b.date - a.date;
  // La misma publicación dada de alta en dos secciones sale una sola vez en "Todas"
  const sinRepetir = es => { const v = new Set(); return es.filter(e => { const k = e.data.title + '|' + (e.data.enlace || e.url); return v.has(k) ? false : v.add(k); }); };
  // Tomas de posesión por convocatoria. Sale todo de las fichas («Fecha de toma de posesión: … ([vídeo](…))»)
  const bruto = e => fs.readFileSync(e.inputPath, 'utf8');
  const video = t => (t.match(/(?:youtu\.be\/|watch\?v=|embed\/)([\w-]{11})/) || [])[1];
  cfg.addFilter('tomas', entradas => {
    const actos = entradas.filter(e => /^Actos de toma de posesión/.test(e.data.title)), titulos = {}, m = new Map();
    actos.forEach(e => { let t = ''; for (const l of bruto(e).split('\n')) { if (l.startsWith('<iframe')) { if (t) titulos[video(l)] = t; t = ''; } else if (l.trim()) { const x = l.match(/^Toma de posesión.*\*\*:\s*(.+)$|^Discurso.*\*\*:\s*(.+)$/); t = x ? (x[1] || x[2]).trim() : ''; } } });
    entradas.filter(e => cats(e).some(c => /^academicos-(academicos|correspondientes)$/.test(c))).forEach(e => {
      const l = bruto(e).split('---').slice(2).join('---').match(/Fecha de toma de posesión:[^\n]*?(20\d\d)[^\n]*/);
      if (!l) return;
      const id = video(l[0]), t = titulos[id];
      if (!m.has(l[1])) m.set(l[1], []);
      m.get(l[1]).push({ e, video: id && 'https://www.youtube.com/watch?v=' + id, discurso: t && t[0].toUpperCase() + t.slice(1) });
    });
    return [...m].sort(([a], [b]) => b - a).map(([anio, personas]) => ({
      anio, personas: personas.sort((a, b) => a.e.data.title.localeCompare(b.e.data.title, 'es')),
      convocatoria: entradas.find(e => cats(e).includes('convocatorias') && e.data.title.startsWith('Convocatoria ' + anio)),
      actos: actos.filter(e => e.data.title.trim().endsWith(anio)).map(e => ({ e, dia: e.data.title.match(/: (\d+ de \w+)/)[1] })).sort((a, b) => parseInt(a.dia) - parseInt(b.dia))
    }));
  });
  // Personas de número con los datos de su ficha: centro, ciudad, temas y campos
  const numero = es => es.filter(e => cats(e).includes('academicos-academicos')).sort((a, b) => a.data.title.localeCompare(b.data.title, 'es'));
  cfg.addFilter('numero', numero);
  const todos = es => es.filter(e => cats(e).some(c => /^academicos-(academicos|correspondientes)$/.test(c)) && e.data.centro).sort((a, b) => a.data.title.localeCompare(b.data.title, 'es'));
  cfg.addFilter('todos', todos);
  cfg.addFilter('delCampo', (es, c) => todos(es).filter(e => (e.data.campos || '').split(' ').includes(c)));
  cfg.addFilter('esCorrespondiente', e => cats(e).includes('academicos-correspondientes'));
  cfg.addFilter('trozos', (t, sep) => (t || '').split(sep).map(x => x.trim()).filter(Boolean));
  // En España se agrupa por provincia; fuera, por ciudad
  const provincias = JSON.parse(fs.readFileSync('src/_data/provincias.json', 'utf8')), sitioDe = e => provincias[e.data.ciudad] || e.data.ciudad;
  cfg.addFilter('ciudades', (entradas, mapa) => {
    const m = new Map(); todos(entradas).forEach(e => { if (e.data.ciudad) m.set(sitioDe(e), [...(m.get(sitioDe(e)) || []), e]); });
    return [...m].map(([ciudad, personas]) => { const f = mapa.fuera[ciudad], p = f || mapa.ciudades[ciudad]; if (!p) throw new Error(`Falta «${ciudad}» en scripts/mapa.mjs o en src/_data/provincias.json`); return { ciudad, personas, fuera: !!f, ...p }; }).sort((a, b) => b.personas.length - a.personas.length || a.ciudad.localeCompare(b.ciudad, 'es'));
  });
  // Datos ERC: se cuentan en la lista de src/paginas/erc.md
  // Se cuentan ayudas: quien tiene «StG y CoG» suma dos
  const datosErc = () => {
    const t = fs.readFileSync('src/paginas/erc.md', 'utf8').split('## Académicos con ayudas ERC')[1], mod = { StG: 0, CoG: 0, PoC: 0, SyG: 0 }, area = {}; let s = '';
    for (const l of t.split('\n')) {
      const h = l.match(/^### (.+)/); if (h) { s = h[1].trim(); if (!/Proof|Synergy/.test(s)) area[s] = 0; continue; }
      const x = l.match(/^\d+\.\s+\[[^\]]+\]\([^)]+\)(.*)/); if (!x) continue;
      if (/Proof/.test(s)) mod.PoC++;
      else if (/Synergy/.test(s)) { mod.SyG++; const a = x[1].replace(/^[:\s]+/, '').trim(); if (a in area) area[a]++; }
      else for (const k of ['StG', 'CoG']) if (x[1].split('_')[0].includes(k)) { mod[k]++; area[s]++; }
    }
    return { total: Object.values(mod).reduce((a, b) => a + b, 0), mod, area: Object.entries(area) };
  };
  cfg.addFilter('resumenErc', html => {
    if (!html || !html.includes('<!--resumen-erc-->')) return html;
    const d = datosErc(), nom = { 'Life Sciences': 'Ciencias de la vida', 'Social Sciences and Humanities': 'Ciencias sociales y humanidades', 'Physical Sciences and Engineering': 'Ciencias físicas e ingeniería' };
    const barras = (t, f) => { const mx = Math.max(...f.map(x => x[1])); return `<div><h3>${t}</h3><dl class="barras">${f.map(([a, b]) => `<dt>${a}</dt><dd><i style="width:${Math.round(b / mx * 100)}%"></i><b>${b}</b></dd>`).join('')}</dl></div>`; };
    return html.replace('<!--resumen-erc-->', `<section class="datos-erc" aria-label="La Academia en datos ERC"><p class="gran"><b>${d.total}</b> ayudas ERC conseguidas por miembros de la Academia</p>${barras('Ayudas por modalidad', [['Starting Grant', d.mod.StG], ['Consolidator Grant', d.mod.CoG], ['Proof of Concept', d.mod.PoC], ['Synergy Grant', d.mod.SyG]])}${barras('Ayudas por área', d.area.map(([a, b]) => [nom[a] || a, b]).sort((a, b) => b[1] - a[1]))}<p class="nota">Las Proof of Concept no se reparten por área.</p></section>`);
  });
  cfg.addFilter('cifras', (entradas, mapa) => {
    const n = numero(entradas), t = todos(entradas), c = new Set(t.map(sitioDe));
    return { numero: n.length, todos: t.length, erc: datosErc().total, premio: n.filter(e => e.data.premio_nacional).length, provincias: [...c].filter(x => mapa.ciudades[x]).length, fuera: [...c].filter(x => mapa.fuera[x]).length, paises: new Set([...c].map(x => (mapa.fuera[x] || mapa.ciudades[x] || {}).pais)).size };
  });
  cfg.addFilter('sesiones', entradas => {
    const M = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    const f = e => { const x = e.data.title.replace(/\s+/g, ' ').match(/(\d+) de (\w+) de (\d{4})/); return x ? Date.UTC(x[3], M.indexOf(x[2]), x[1]) : 0; };
    return entradas.filter(e => cats(e).includes('tomas-de-posesion') && !/^Actos/.test(e.data.title)).sort((a, b) => f(b) - f(a));
  });
  cfg.addFilter('grupos', (entradas, l) => {
    if (l.agenda) {
      const prox = entradas.filter(e => cats(e).includes('proximos') && !vencido(e)).sort((a, b) => (a.data.evento || '9').localeCompare(b.data.evento || '9'));
      const anios = new Map();
      entradas.forEach(e => {
        const c = vencido(e) ? 'eventos-' + e.data.evento.slice(0, 4) : cats(e).find(x => /^eventos-(\d{4}|anteriores)$/.test(x));
        if (c && !prox.includes(e)) anios.set(c, [...(anios.get(c) || []), e]);
      });
      const pasados = [...anios].sort(([a], [b]) => (a === 'eventos-anteriores' ? 1 : b === 'eventos-anteriores' ? -1 : b.localeCompare(a)))
        .map(([c, x]) => ({ titulo: c === 'eventos-anteriores' ? 'Anteriores' : c.slice(8), entradas: x.sort((a, b) => new Date(b.data.evento || b.date) - new Date(a.data.evento || a.date)) }));
      return [{ titulo: 'Próximos eventos', entradas: prox }, ...pasados];
    }
    if (l.tipo && !l.grupos) {
      const x = deTipo(entradas, l.tipo).sort(recientes);
      if (l.anio) return [{ entradas: sinRepetir(porAnio(x).get(l.anio) || []) }];
      if (l.ultimas) return [{ entradas: sinRepetir(x).slice(0, LIMITE) }];
      const anio = e => { for (const c of cats(e)) { const m = c.match(/^(?:pr|ri)(\d{2,4})$/); if (m) return m[1].length === 2 ? '20' + m[1] : m[1]; if (c === 'representacion-institucional') return '2025'; } return String(e.date.getUTCFullYear()); };
      const m = new Map(); x.forEach(e => m.set(anio(e), [...(m.get(anio(e)) || []), e]));
      return [...m].sort(([a], [b]) => b - a).map(([titulo, entradas]) => ({ titulo, entradas }));
    }
    return l.grupos.map(g => {
      const x = entradas.filter(e => cats(e).some(c => g.cats.includes(c)));
      x.sort(l.orden === 'nombre' ? (a, b) => a.data.title.localeCompare(b.data.title, 'es') : recientes);
      return { titulo: g.titulo, entradas: x };
    }).filter(g => g.entradas.length);
  });
  cfg.addFilter('anios', es => [...porAnio(deTipo(es, 'todas')).keys()].sort((a, b) => b - a));
  // Los títulos del texto bajan de nivel de uno en uno, sin saltos; los h6 eran pies de foto
  cfg.addTransform('jerarquia', function (html) {
    if (!(this.page.outputPath || '').endsWith('.html')) return html;
    return html.replace(/(<article[^>]*>)([\s\S]*?)(<\/article>)/, (_, a, c, z) => {
      c = c.replace(/<h6[^>]*>([\s\S]*?)<\/h6>/g, '<p class="pie-foto">$1</p>');
      const pila = []; let prev = 1, fin = [];
      c = c.replace(/<(\/?)h([2-5])([^>]*)>/g, (m, cierre, n, r) => {
        if (cierre) return `</h${fin.pop()}>`;
        n = +n; while (pila.length && pila[pila.length - 1][0] >= n) pila.pop();
        const nivel = pila.length ? pila[pila.length - 1][1] + 1 : 2; pila.push([n, nivel]); fin.push(nivel);
        return `<h${nivel}${r}${nivel !== n ? ` data-n="${n}"` : ''}>`;
      });
      return a + c + z;
    });
  });
  // Los vídeos y otros contenidos externos no cargan nada hasta que se pulsa en ellos
  cfg.addTransform('bajo-demanda', function (html) {
    if (!(this.page.outputPath || '').endsWith('.html')) return html;
    return html.replace(/<iframe[^>]*\bsrc="([^"]+)"[^>]*><\/iframe>/g, (m, src) => {
      const t = (m.match(/title="([^"]*)"/) || [])[1] || '', yt = src.match(/youtube-nocookie\.com\/embed\/([\w-]+)/);
      const sitio = yt ? 'YouTube' : new URL(src).hostname.replace(/^www\./, '');
      const en = yt ? `https://www.youtube.com/watch?v=${yt[1]}` : src;
      return `<a class="demanda" href="${en}" data-src="${src}"><span class="play" aria-hidden="true"></span><span>${!t || t === 'Contenido incrustado' ? (yt ? 'Ver vídeo' : 'Ver contenido') : t}</span><small>${yt ? 'Vídeo' : 'Contenido'} de ${sitio}. Se conecta al pulsar</small></a>`;
    });
  });
  // Páginas compuestas: <!--lista cats="..." estilo="..." orden="..."--> y <!--entrada ID-->
  cfg.addFilter('partes', html => html.split(/(<!--(?:lista|entrada) [^>]*-->)/).map(h => {
    let m = h.match(/^<!--entrada (\d+)-->$/); if (m) return { entrada: m[1] };
    m = h.match(/^<!--lista (.*)-->$/); if (m) return { lista: Object.fromEntries([...m[1].matchAll(/(\w+)="([^"]*)"/g)].map(x => [x[1], x[2]])) };
    return { html: h };
  }));
  cfg.addFilter('seleccion', (es, l) => { const c = l.cats.split(','); return es.filter(e => cats(e).some(x => c.includes(x))).sort(l.orden === 'fecha_asc' ? (a, b) => a.date - b.date : recientes); });
  cfg.addFilter('cuerpoDe', (es, id) => { const e = es.find(x => x.inputPath.endsWith(`-${id}.md`)); if (!e) throw new Error('No existe la entrada ' + id); 
    // La portada de la entrada se añade si no está ya dentro del texto
    const base = u => u.split('/').pop().replace(/\.\w+$/, '').replace(/-\d+x\d+$|-\d$|-scaled$/g, '').toLowerCase();
    const i = e.data.imagen, ya = !i || [...e.rawInput.matchAll(/\]\((\/wp-content[^)]+)\)/g)].some(m => base(m[1]) === base(i));
    return (ya ? '' : `<img src="${i}" alt="" loading="lazy">`) + md.render(e.rawInput);
  });
  cfg.addFilter('tipoBusqueda', (cs, evento) => {
    const c = cs || [], hay = r => c.some(x => r.test(x));
    if (hay(/^(academicos-|junta-de|administracion)/)) return 'Personas';
    if (hay(/^yo-academica$/)) return 'Yo Académica';
    if (evento || hay(/^(eventos-|proximos|tomas-de)/)) return 'Eventos';
    if (hay(/^convocatorias$/)) return 'Convocatorias';
    if (hay(TIPOS.premios)) return 'Premios';
    if (hay(TIPOS.representacion)) return 'Representación';
    if (hay(TIPOS.divulgacion)) return 'Divulgación';
    if (hay(TIPOS.medios)) return 'En los medios';
    return 'Páginas';
  });
  cfg.addFilter('seccionDe', (cs, url, archivo, evento) => {
    const c = cs || [], hay = r => c.some(x => r.test(x));
    if (archivo) return '';
    if (hay(/^academicos-/)) return '/academicos/';
    if (hay(/^(junta-de-gobierno|administracion)$/)) return '/gobierno/';
    if (hay(/^yo-academica$/)) return '/actividades/yo-academica/';
    if (hay(/^tomas-de-posesion$/)) return '/tomas-de-posesion/';
    if (evento || hay(/^(eventos-|proximos)/)) return '/agenda/';
    if (hay(/^(cc-|ciencias-)/)) return '/centros-educativos/';
    if (c.some(x => TIPOS.todas.test(x))) return '/noticias/';
    return url;
  });
  cfg.addFilter('futuro', e => !!e.data.evento && e.data.evento >= hoy);
  cfg.addFilter('pendiente', d => !!d && d >= hoy);
  cfg.addFilter('cierre', (t, d) => (d >= hoy ? t : t.replace('Convocatoria 2027, abierta', 'Convocatoria 2027, cerrada').replace('se reciben **hasta', 'se recibieron **hasta').replace(', y ese plazo no se ampliará', '').replace('Las solicitudes se envían a', 'Las solicitudes se enviaban a')));
  cfg.addFilter('seccion', (menu, url) => menu.find(m => m.h && m.h.some(h => h[1] === url)));
  cfg.addFilter('es', (cs, c) => (cs || []).some(x => x.startsWith(c)));
  cfg.addFilter('acordeon', html => html.replace(/<h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2|$)/g, (_, t, c) => {
    const n = (c.match(/<iframe/g) || []).length;
    return `<details class="tema"><summary>${t}${n ? `<small>${n} ${n === 1 ? 'vídeo' : 'vídeos'}</small>` : ''}</summary><div class="videos">${c}</div></details>`;
  }));
  cfg.addCollection('entradas', c => c.getFilteredByGlob('src/entradas/**/*.md'));
  cfg.addCollection('ultimas', c => c.getFilteredByGlob('src/entradas/**/*.md').filter(e => (e.data.categorias || []).includes('noticias')).sort((a, b) => b.date - a.date).slice(0, 6));
  return { dir: { input: 'src', output: '_site' }, markdownTemplateEngine: false, htmlTemplateEngine: 'njk' };
}
