const h = document.querySelector('.hamburguesa'), menu = document.getElementById('menu');
h.addEventListener('click', () => h.setAttribute('aria-expanded', menu.classList.toggle('abierto')));
const bs = [...menu.querySelectorAll('button')];
const cerrar = s => bs.forEach(b => b !== s && b.setAttribute('aria-expanded', 'false'));
bs.forEach(b => b.addEventListener('click', () => { cerrar(b); b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true'); }));
document.addEventListener('click', e => menu.contains(e.target) || cerrar());
document.addEventListener('keydown', e => e.key === 'Escape' && cerrar());
document.getElementById('idioma').addEventListener('change', e => {
  if (e.target.value) location.href = 'https://translate.google.com/translate?sl=es&tl=' + e.target.value + '&u=' + encodeURIComponent(location.href);
});

// Portada: cada visita muestra a académicos distintos en la red
const lista = document.getElementById('academicos');
if (lista) {
  const a = JSON.parse(lista.textContent);
  document.querySelectorAll('.nodo').forEach(n => {
    const [url, nombre, foto] = a.splice(Math.floor(Math.random() * a.length), 1)[0];
    n.setAttribute('href', url); n.setAttribute('aria-label', nombre);
    n.querySelector('title').textContent = nombre; n.querySelector('image').setAttribute('href', foto);
  });
}

const filtro = document.getElementById('filtro'), area = document.getElementById('area'), tipo = document.getElementById('tipo');
if (filtro) {
  const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const fichas = [...document.querySelectorAll('.rejilla li')];
  const filtrar = () => {
    const q = plano(filtro.value.trim());
    fichas.forEach(f => { f.hidden = !plano(f.dataset.nombre).includes(q) || !!(area && area.value && f.dataset.area !== area.value); });
    document.querySelectorAll('.grupo').forEach(g => { if (tipo && tipo.value && g.dataset.tipo !== tipo.value) g.querySelectorAll('li').forEach(f => { f.hidden = true; }); g.hidden = !g.querySelector('li:not([hidden])'); });
    document.getElementById('sin-resultados').hidden = fichas.some(f => !f.hidden);
  };
  filtro.addEventListener('input', filtrar);
  if (area) area.addEventListener('change', filtrar);
  if (tipo) tipo.addEventListener('change', filtrar);
}

// Listas largas: se muestran de 24 en 24
document.querySelectorAll('[data-tandas]').forEach(ul => {
  const li = [...ul.children], TANDA = 24;
  if (li.length <= TANDA) return;
  let n = TANDA;
  const b = document.createElement('button');
  b.className = 'boton mas'; b.type = 'button';
  const pintar = () => {
    li.forEach((x, i) => { x.hidden = i >= n; });
    b.hidden = n >= li.length;
    b.textContent = `Mostrar más (quedan ${li.length - n})`;
  };
  b.addEventListener('click', () => { const primero = n; n += TANDA; pintar(); li[primero].querySelector('a').focus(); });
  ul.after(b); pintar();
});

// Abre el desplegable al que apunta la dirección
const abrir = () => { const d = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (d && (d.tagName === 'DETAILS' || d.closest('.docs'))) { if (d.tagName === 'DETAILS') d.open = true; d.scrollIntoView(); } };
addEventListener('hashchange', abrir); abrir();

// Vídeos y contenidos externos: se cargan al pulsar
document.addEventListener('click', e => {
  const a = e.target.closest('a.demanda');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const f = document.createElement('iframe'), u = new URL(a.dataset.src);
  if (u.hostname.includes('youtube')) u.searchParams.set('autoplay', '1');
  f.src = u; f.title = a.querySelector('span:not(.play)').textContent; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  a.replaceWith(f); f.focus();
});

// Buscador de expertos por temática
const experto = document.getElementById('experto');
if (experto) {
  const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), n = document.getElementById('cuantos-expertos'), todas = document.getElementById('todos-expertos');
  const li = [...document.querySelectorAll('.expertos>li')].map(e => [e, llano(e.textContent)]), botones = [...document.querySelectorAll('.tematicas button')];
  let campo = '';
  const ver = () => {
    const q = llano(experto.value).split(/\s+/).filter(Boolean); let k = 0;
    li.forEach(([e, t]) => { e.hidden = !(q.every(p => t.includes(p)) && (!campo || e.dataset.campos.split(' ').includes(campo))); if (!e.hidden) k++; });
    botones.forEach(b => b.setAttribute('aria-pressed', b.dataset.campo === campo));
    const activo = botones.find(b => b.dataset.campo === campo);
    n.textContent = (activo ? activo.querySelector('b').textContent + ': ' : '') + (k ? `${k} ${k === 1 ? 'persona' : 'personas'}` : 'nadie con esa búsqueda');
    todas.hidden = !campo && !q.length;
  };
  const elegir = c => { campo = c; ver(); history.replaceState(null, '', c ? '#' + c : location.pathname); };
  botones.forEach(b => b.addEventListener('click', () => { elegir(campo === b.dataset.campo ? '' : b.dataset.campo); if (campo) document.querySelector('.barra-expertos').scrollIntoView({ block: 'start' }); }));
  todas.addEventListener('click', () => { experto.value = ''; elegir(''); experto.focus(); });
  experto.addEventListener('input', ver);
  if (botones.some(b => '#' + b.dataset.campo === location.hash)) { campo = location.hash.slice(1); ver(); }
}

// Mapa: al pulsar una ciudad se ve a su gente junto al mapa
const panel = document.getElementById('panel');
if (panel) {
  const nodos = [...document.querySelectorAll('.mapa a')];
  const abrir = id => {
    const s = document.getElementById(id); if (!s) return;
    nodos.forEach(a => a.classList.toggle('activa', a.dataset.ciudad === id));
    const h = document.createElement('h2'), u = s.querySelector('ul').cloneNode(true);
    h.append(...s.querySelector('h3').cloneNode(true).childNodes);
    u.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); panel.replaceChildren(h, u); panel.hidden = false;
  };
  nodos.forEach(a => a.addEventListener('click', e => { e.preventDefault(); abrir(a.dataset.ciudad); if (matchMedia('(max-width:1000px)').matches) panel.scrollIntoView({ block: 'nearest' }); }));
  if (nodos.length && !matchMedia('(max-width:1000px)').matches) abrir(nodos[0].dataset.ciudad);
}
