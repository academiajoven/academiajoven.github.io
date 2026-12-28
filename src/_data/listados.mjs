import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
// Listados de la web. Las páginas de noticias por año se añaden solas a partir de las entradas.
const base = [
  {"url": "/academicos/", "titulo": "Académicos", "estilo": "personas", "orden": "nombre", "directorio": true, "grupos": [{"titulo": "De número", "cats": ["academicos-academicos"]}, {"titulo": "Correspondientes", "cats": ["academicos-correspondientes"]}, {"titulo": "De honor", "cats": ["academicos-honor"]}, {"titulo": "In memoriam", "cats": ["academicos-de-honor-in-memoriam", "academicos-de-honor-in-memoriam-academicos"]}]},
  {"url": "/tomas-de-posesion/", "titulo": "Tomas de posesión", "estilo": "tarjetas", "orden": "fecha", "grupos": [{"cats": ["tomas-de-posesion"]}]},
  {"url": "/provision-de-plazas/", "titulo": "Convocatorias", "estilo": "lista", "orden": "fecha", "grupos": [{"cats": ["convocatorias"]}]},
  {"url": "/agenda/", "titulo": "Agenda", "estilo": "tarjetas", "agenda": true},
  {"url": "/noticias/", "titulo": "Noticias", "estilo": "tarjetas", "orden": "fecha", "tipo": "todas", "ultimas": true},
  {"url": "/noticias/en-los-medios/", "titulo": "En los medios", "estilo": "tarjetas", "orden": "fecha", "tipo": "medios", "seccion": "/noticias/"},
  {"url": "/premios-y-reconocimientos/", "titulo": "Premios y reconocimientos", "estilo": "tarjetas", "orden": "fecha", "tipo": "premios", "seccion": "/noticias/"},
  {"url": "/representacion-institucional/", "titulo": "Representación institucional", "estilo": "tarjetas", "orden": "fecha", "tipo": "representacion", "seccion": "/noticias/"},
  {"url": "/divulgacion/", "titulo": "Divulgación", "estilo": "tarjetas", "orden": "fecha", "tipo": "divulgacion", "seccion": "/noticias/", "grupos": [{"titulo": "Fundación Muy Interesante", "cats": ["fundacion-muy-interesante"]}, {"titulo": "Radio UNED", "cats": ["radio-uned"]}, {"titulo": "El País con tu Futuro", "cats": ["el-pais-con-tu-futuro"]}]},
  {"url": "/actividades/yo-academica/", "titulo": "Yo Académica", "estilo": "personas", "orden": "fecha", "grupos": [{"cats": ["yo-academica"]}]}
];
const NOTICIA = /^(noticias|pr\d\d|ri\d{4}|representacion-institucional|fundacion-muy-interesante|radio-uned|el-pais-con-tu-futuro)$/;
export default () => {
  const d = 'src/entradas', anios = new Set();
  for (const f of fs.readdirSync(d, { recursive: true })) {
    if (!f.endsWith('.md')) continue;
    const x = matter(fs.readFileSync(path.join(d, f), 'utf8')).data;
    if ((x.categorias || []).some(c => NOTICIA.test(c))) anios.add(new Date(x.date).getUTCFullYear());
  }
  return [...base, ...[...anios].sort((a, b) => b - a).map(y => ({ url: `/noticias/${y}/`, titulo: `Noticias de ${y}`, estilo: 'tarjetas', orden: 'fecha', tipo: 'todas', anio: y, seccion: '/noticias/' }))];
};
