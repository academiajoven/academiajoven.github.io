# Web de la Academia Joven de España

Web estática hecha con Eleventy y alojada en GitHub Pages. Cada cambio en `main` se publica solo.

Las noticias, eventos y fichas están en `src/entradas`, las páginas en `src/paginas`, el menú en `src/_data/menu.json` y los listados en `src/_data/listados.json`.

Para añadir una noticia crea un archivo en `src/entradas/2026/`:

```
---
title: Título de la noticia
date: 2026-12-28
categorias: [noticias]
imagen: /wp-content/uploads/2026/12/foto.jpg
enlace: https://periodico.es/articulo
---
```

Con `enlace`, la tarjeta lleva a ese sitio. Sin `enlace`, escribe el texto debajo y añade `permalink: /noticias/mi-noticia/`.

Para verla en tu ordenador: `npm install` y `npm start`. `npm run importar` vuelve a traer todo desde WordPress y sobrescribe `src/entradas` y `src/paginas`; úsalo solo durante la migración.
