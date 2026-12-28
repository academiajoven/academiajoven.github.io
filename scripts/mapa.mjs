// Genera src/_data/mapa.json. Solo hace falta repetirlo si aparece una ciudad nueva:
//   npm i --no-save world-atlas es-atlas topojson-client d3-geo && node scripts/mapa.mjs
import fs from 'node:fs';
import { feature } from 'topojson-client';
import { geoConicConformal, geoNaturalEarth1, geoPath } from 'd3-geo';
const lee = f => JSON.parse(fs.readFileSync(`${process.env.GEO || 'node_modules'}/${f}`));
// Alcalá va algo desplazada para que no la tape el círculo de Madrid
const C = { 'Alcalá de Henares': [-2.95, 40.93], Barcelona: [2.17, 41.39], Madrid: [-3.70, 40.42], Murcia: [-1.13, 37.99], Zaragoza: [-0.88, 41.65], 'Santiago de Compostela': [-8.54, 42.78], Granada: [-3.60, 37.18], Tarragona: [1.15, 41.05], Valencia: [-0.38, 39.47], 'San Sebastián': [-1.98, 43.32], Salamanca: [-5.66, 40.97], Pamplona: [-1.64, 42.76], Sevilla: [-5.99, 37.39], 'A Coruña': [-8.30, 43.36], León: [-5.57, 42.60], 'Ciudad Real': [-3.93, 38.99], Alicante: [-0.48, 38.35], Mallorca: [2.85, 39.66] };
const X = { París: [2.35, 48.86, 'Francia'], Grenoble: [5.72, 45.19, 'Francia'], Londres: [0.0, 51.45, 'Reino Unido'], Oxford: [-1.45, 51.85, 'Reino Unido'], Potsdam: [13.06, 52.40, 'Alemania'], Heidelberg: [8.69, 49.41, 'Alemania'], Múnich: [11.58, 48.14, 'Alemania'] };
// Lejos: van en el mapa del mundo. Las dos de Estados Unidos, algo separadas para que no se pisen
const L = { Filadelfia: [-73, 36.5, 'Estados Unidos'], 'Ann Arbor': [-92, 48, 'Estados Unidos'], Melbourne: [144.96, -37.81, 'Australia'] };
const corta = d => d.replace(/\d+\.\d+/g, n => (+n).toFixed(1));
const es = lee('es-atlas/es/autonomous_regions.json'), reg = feature(es, es.objects.autonomous_regions);
const can = { ...reg, features: reg.features.filter(f => String(f.id) === '05') };
reg.features = reg.features.filter(f => !['05', '18', '19'].includes(String(f.id)));
const pe = geoConicConformal().rotate([3, 0]).parallels([37, 43]).fitExtent([[10, 10], [690, 510]], reg), ge = geoPath(pe);
const pc = geoConicConformal().rotate([15.7, 0]).parallels([27, 30]).fitExtent([[20, 425], [150, 505]], can), gc = geoPath(pc);
const w = lee('world-atlas/countries-50m.json'), paises = feature(w, w.objects.countries);
const pw = geoConicConformal().rotate([-6, 0]).parallels([44, 53]).fitExtent([[0, 0], [520, 360]], { type: 'MultiPoint', coordinates: [[-9, 44.5], [18, 44.5], [18, 54.5], [-9, 54.5]] }).clipExtent([[0, 0], [520, 360]]), gw = geoPath(pw);
const pon = (p, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => { const [x, y] = p([v[0], v[1]]); return [k, { x: +x.toFixed(1), y: +y.toFixed(1), pais: v[2] || 'España' }]; }));
const mundo = feature(JSON.parse(fs.readFileSync(`${process.env.GEO || 'node_modules'}/world-atlas/countries-110m.json`)), lee('world-atlas/countries-110m.json').objects.countries);
mundo.features = mundo.features.filter(f => f.properties.name !== 'Antarctica');
const pm = geoNaturalEarth1().fitExtent([[2, 2], [518, 358]], mundo), gm = geoPath(pm);
const origen = pm([-3.7, 40.4]);
const arco = ({ x, y }) => { const [a, b] = origen; return `M${a.toFixed(1)} ${b.toFixed(1)}Q${((a + x) / 2).toFixed(1)} ${(Math.min(b, y) - Math.abs(a - x) * .22).toFixed(1)} ${x} ${y}`; };
// Red de nodos: une cada ciudad con su vecina más próxima
const red = o => { const q = Object.values(o), d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), en = [q[0]], r = []; while (en.length < q.length) { let m; for (const a of en) for (const b of q) if (!en.includes(b) && (!m || d(a, b) < m[2])) m = [a, b, d(a, b)]; en.push(m[1]); r.push([m[0].x, m[0].y, m[1].x, m[1].y]); } return r; };
const ciudades = pon(pe, C), europeas = pon(pw, X), lejanas = pon(pm, L), fuera = { ...europeas, ...Object.fromEntries(Object.entries(lejanas).map(([k, v]) => [k, { ...v, lejos: true }])) };
const redEspana = red(ciudades), redFuera = red(europeas), arcos = Object.values(lejanas).map(arco);
ciudades['La Laguna'] = pon(pc, { a: [-16.32, 28.48] }).a;
fs.writeFileSync('src/_data/mapa.json', JSON.stringify({ espana: reg.features.map(f => corta(ge(f))).filter(Boolean), canarias: can.features.map(f => corta(gc(f))).filter(Boolean), europa: paises.features.map(f => gw(f)).filter(Boolean).map(corta), redEspana, redFuera, mundo: mundo.features.map(f => gm(f)).filter(Boolean).map(corta), arcos, origen: origen.map(n => +n.toFixed(1)), ciudades, fuera }));
