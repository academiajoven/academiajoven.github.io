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
