import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
// Direcciones de las entradas que ahora se leen dentro de otra página
export default () => {
  const d = 'src/entradas';
  return { fusionadas: fs.readdirSync(d, { recursive: true }).filter(f => f.endsWith('.md')).map(f => matter(fs.readFileSync(path.join(d, f), 'utf8')).data).filter(x => x.fusionada && x.permalink).map(x => ({ de: x.permalink, a: x.fusionada })) };
};
