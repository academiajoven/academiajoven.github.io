// Genera src/_data/mapa.json. Solo hace falta repetirlo si aparece una ciudad nueva:
//   npm i --no-save world-atlas es-atlas topojson-client d3-geo && node scripts/mapa.mjs
import fs from 'node:fs';
import { feature } from 'topojson-client';
import { geoConicConformal, geoPath } from 'd3-geo';
const lee = f => JSON.parse(fs.readFileSync(`${process.env.GEO || 'node_modules'}/${f}`));
// Alcalá va algo desplazada para que no la tape el círculo de Madrid
const C = { 'Alcalá de Henares': [-3.05, 40.88], Barcelona: [2.17, 41.39], Madrid: [-3.70, 40.42], Murcia: [-1.13, 37.99], Zaragoza: [-0.88, 41.65], 'Santiago de Compostela': [-8.54, 42.88], Granada: [-3.60, 37.18], Tarragona: [1.25, 41.12], Valencia: [-0.38, 39.47], 'San Sebastián': [-1.98, 43.32], Salamanca: [-5.66, 40.97], Pamplona: [-1.64, 42.81], Sevilla: [-5.99, 37.39] };
const X = { París: [2.35, 48.86, 'Francia'], Londres: [-0.13, 51.51, 'Reino Unido'], Oxford: [-1.26, 51.75, 'Reino Unido'], Potsdam: [13.06, 52.40, 'Alemania'], Heidelberg: [8.69, 49.41, 'Alemania'], 'Ann Arbor': [-83.74, 42.28, 'Estados Unidos'] };
const corta = d => d.replace(/\d+\.\d+/g, n => (+n).toFixed(1));
const es = lee('es-atlas/es/autonomous_regions.json'), reg = feature(es, es.objects.autonomous_regions);
reg.features = reg.features.filter(f => !/Canarias|Ceuta|Melilla/.test(f.properties.name || '') && !['05', '18', '19'].includes(String(f.id)));
const pe = geoConicConformal().rotate([3, 0]).parallels([37, 43]).fitExtent([[10, 10], [690, 510]], reg), ge = geoPath(pe);
const w = lee('world-atlas/countries-50m.json'), paises = feature(w, w.objects.countries);
const pw = geoConicConformal().rotate([-6, 0]).parallels([42, 54]).fitExtent([[0, 0], [420, 300]], { type: 'MultiPoint', coordinates: [[-6, 46.5], [16, 46.5], [16, 55], [-6, 55]] }).clipExtent([[0, 0], [420, 300]]), gw = geoPath(pw);
const pon = (p, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => { const [x, y] = p([v[0], v[1]]); return [k, { x: +x.toFixed(1), y: +y.toFixed(1), pais: v[2] || 'España' }]; }));
fs.writeFileSync('src/_data/mapa.json', JSON.stringify({ espana: reg.features.map(f => corta(ge(f))).filter(Boolean), europa: paises.features.map(f => gw(f)).filter(Boolean).map(corta), ciudades: pon(pe, C), fuera: pon(pw, X) }));
