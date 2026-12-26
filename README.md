# Pick a Flick

Web para elegir juntos qué peli ver esta noche: cada uno desliza pelis desde su móvil y la app encuentra la que os apetece a todos.

- Web estática (`index.html`, `styles.css`, `app.js`), publicada con GitHub Pages.
- Sesiones en directo con Supabase (proyecto `que-peli-vemos`).
- `supabase/functions/pelis`: servidor que pide las pelis a TMDB y la nota de IMDb a OMDb. Las claves viven en el servidor, nunca en la web.

Datos e imágenes de [TMDB](https://www.themoviedb.org/). Esta app usa la API de TMDB pero no está avalada ni certificada por TMDB.
