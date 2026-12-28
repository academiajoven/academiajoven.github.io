# Web de la Academia Joven de España

Web estática hecha con Eleventy y alojada en GitHub Pages. Cada cambio en `main` se publica solo.

Las noticias, eventos y fichas están en `src/entradas`, las páginas en `src/paginas`, el menú en `src/_data/menu.json` y los listados en `src/_data/listados.mjs`.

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

Categorías que deciden dónde sale cada entrada: `noticias` (en los medios), `pr27` (premios de 2027), `ri2027` (representación institucional), `fundacion-muy-interesante`, `radio-uned`, `eventos-2027`, `proximos`, `yo-academica`, `academicos-academicos`, `academicos-correspondientes`, `academicos-honor`. Los años nuevos aparecen solos. Para una entrada del año siguiente, usa la carpeta y la categoría de ese año.

Una entrada con `fusionada: /pagina/#apartado` se lee dentro de esa página y su dirección redirige allí. En las páginas, `<!--entrada 1234-->` inserta el texto de una entrada y `<!--lista cats="..." estilo="personas"-->` un listado.

Campos opcionales: `corto` es el titular breve que se ve en las tarjetas (el completo sigue en `title`). En los eventos, `evento` es la fecha (`2027-03-17`), `lugar` el sitio e `inscripcion` el enlace al formulario. En las fichas de académicos, `area` puede ser `vida`, `fisicas` o `sociales`.

La convocatoria abierta se edita en `src/_data/intros.json` y en `src/index.njk`.

Estadísticas sin cookies: crea una cuenta en goatcounter.com y escribe tu código en `goatcounter`, dentro de `src/_data/sitio.json`. Mientras esté vacío no se mide nada.

La página en inglés es `src/en.njk`.

Para verla en tu ordenador: `npm install` y `npm start`.

## Datos que alimentan varias páginas

En la ficha de cada académico, de número o correspondiente: `centro`, `ciudad`, `temas` (separados por punto y coma), `campos` y, si lo tiene, `premio_nacional: true`. Las temáticas están en `src/_data/campos.json`. De ahí salen Expertos para medios, el Mapa y las cifras de la portada. En el mapa, España va por provincias: si la ciudad no se llama igual que su provincia, se añade en `src/_data/provincias.json`. Si aparece una provincia o ciudad extranjera nueva, se añade en `scripts/mapa.mjs` y se vuelve a generar.

Las tomas de posesión se agrupan con la línea «Fecha de toma de posesión» de cada ficha. Los datos ERC se cuentan en la lista de `src/paginas/erc.md`. Las jornadas anuales están en `src/_data/jornadas.json`, los patrocinadores en `src/_data/patrocinadores.json` y las redes sociales en `src/_data/redes.json`.
