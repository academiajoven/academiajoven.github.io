// Las entradas con "enlace" apuntan a otro sitio y no generan página propia.
export default { layout: 'pagina.njk', eleventyComputed: { permalink: d => (d.enlace ? false : d.permalink) } };
