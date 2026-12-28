// "enlace": la entrada apunta a otro sitio. "fusionada": su contenido se lee dentro de otra página.
// En los dos casos no se genera página propia.
export default { layout: 'pagina.njk', eleventyComputed: { permalink: d => (d.enlace || d.fusionada ? false : d.permalink) } };
