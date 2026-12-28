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

const filtro = document.getElementById('filtro');
if (filtro) {
  const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const fichas = [...document.querySelectorAll('.rejilla li')];
  filtro.addEventListener('input', () => {
    const q = plano(filtro.value.trim());
    fichas.forEach(f => { f.hidden = !plano(f.dataset.nombre).includes(q); });
    document.getElementById('sin-resultados').hidden = fichas.some(f => !f.hidden);
  });
}
