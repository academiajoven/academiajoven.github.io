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

Campos opcionales: `corto` es el titular breve que se ve en las tarjetas (el completo sigue en `title`). En los eventos, `evento` es la fecha (`2027-03-17`), `lugar` el sitio e `inscripcion` el enlace al formulario. En las fichas de académicos, `area` puede ser `vida`, `fisicas` o `sociales`.

La convocatoria abierta se edita en `src/_data/intros.json` y en `src/index.njk`.

Para verla en tu ordenador: `npm install` y `npm start`.
