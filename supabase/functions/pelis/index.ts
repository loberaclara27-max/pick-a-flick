// Pick a Flick — servidor de pelis
// Acciones:
//   { action: "providers" }                 → plataformas en España
//   { action: "round", ...prefs }           → 5 pelis con ficha completa
// Las claves de TMDB y OMDb viven en secretos del proyecto, nunca en la web.

const TMDB = "https://api.themoviedb.org/3";
const TMDB_KEY = Deno.env.get("TMDB_API_KEY") ?? "";
let OMDB_KEY: string | null = Deno.env.get("OMDB_API_KEY") ?? null;
// Si no está como secreto, se lee de la tabla privada app_config (solo accesible desde el servidor)
async function omdbKey() {
  if (OMDB_KEY !== null) return OMDB_KEY;
  try {
    const url = Deno.env.get("SUPABASE_URL"), sk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const r = await fetch(`${url}/rest/v1/app_config?key=eq.omdb&select=value`, { headers: { apikey: sk ?? "", Authorization: `Bearer ${sk}` } });
    const rows = await r.json();
    OMDB_KEY = rows?.[0]?.value ?? "";
  } catch { OMDB_KEY = ""; }
  return OMDB_KEY;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// ---------- Etiquetas: lista cerrada en español ----------
const KEYWORD_TAGS: Record<string, string> = {
  "space": "Espacio", "outer space": "Espacio", "space travel": "Espacio", "astronaut": "Espacio", "space mission": "Espacio",
  "time travel": "Viajes en el tiempo", "heist": "Atraco", "bank robbery": "Atraco", "robbery": "Atraco",
  "serial killer": "Asesino en serie", "based on true story": "Basada en hechos reales", "based on a true story": "Basada en hechos reales",
  "true crime": "Basada en hechos reales", "biography": "Biografía", "dystopia": "Distopía", "post-apocalyptic future": "Postapocalíptico",
  "post-apocalyptic": "Postapocalíptico", "revenge": "Venganza", "survival": "Supervivencia", "alien": "Extraterrestres",
  "alien life-form": "Extraterrestres", "alien invasion": "Extraterrestres", "first contact": "Extraterrestres",
  "artificial intelligence (a.i.)": "Inteligencia artificial", "artificial intelligence": "Inteligencia artificial", "robot": "Robots",
  "high school": "Instituto", "friendship": "Amistad", "family": "Familia", "family relationships": "Familia",
  "father daughter relationship": "Padres e hijos", "father son relationship": "Padres e hijos",
  "mother daughter relationship": "Padres e hijos", "mother son relationship": "Padres e hijos",
  "coming of age": "Hacerse mayor", "road trip": "Road trip", "superhero": "Superhéroes", "based on comic": "Basada en cómic",
  "based on novel or book": "Basada en libro", "world war ii": "Segunda Guerra Mundial", "war": "Guerra", "prison": "Cárcel",
  "prison escape": "Cárcel", "murder": "Asesinato", "investigation": "Investigación", "detective": "Investigación",
  "police": "Policías", "conspiracy": "Conspiración", "magic": "Magia", "witch": "Brujas", "dragon": "Dragones",
  "ghost": "Fantasmas", "haunted house": "Casa encantada", "zombie": "Zombis", "vampire": "Vampiros", "music": "Música",
  "musician": "Música", "dancing": "Baile", "dance": "Baile", "sports": "Deporte", "boxing": "Deporte", "football (soccer)": "Deporte",
  "wedding": "Bodas", "christmas": "Navidad", "dream": "Sueños", "parallel world": "Realidades paralelas", "multiverse": "Realidades paralelas",
  "mafia": "Mafia", "gangster": "Mafia", "organized crime": "Mafia", "drug trafficking": "Drogas", "kidnapping": "Secuestro",
  "hostage": "Secuestro", "island": "Islas", "ocean": "Mar", "sea": "Mar", "desert": "Desierto", "new york city": "Nueva York",
  "paris, france": "París", "spain": "España", "madrid, spain": "España", "barcelona, spain": "España", "journalism": "Periodismo",
  "journalist": "Periodismo", "hollywood": "Hollywood", "cooking": "Cocina", "chef": "Cocina", "food": "Cocina", "dog": "Perros",
  "dinosaur": "Dinosaurios", "pirate": "Piratas", "western": "Vaqueros", "cowboy": "Vaqueros", "martial arts": "Artes marciales",
  "kung fu": "Artes marciales", "car race": "Carreras", "racing": "Carreras", "spy": "Espías", "espionage": "Espías",
  "secret agent": "Espías", "politics": "Política", "courtroom": "Juicios", "lawyer": "Juicios", "twist ending": "Giros de guion",
  "satire": "Sátira", "parody": "Parodia", "lgbt": "LGTBI", "feminism": "Feminismo", "teenager": "Adolescentes",
  "small town": "Pueblo pequeño", "love triangle": "Triángulo amoroso", "romantic comedy": "Comedia romántica",
  "monster": "Monstruos", "kaiju": "Monstruos", "virtual reality": "Realidad virtual", "hacker": "Hackers", "fairy tale": "Cuento",
  "talking animal": "Animales que hablan", "animals": "Animales", "mountain": "Montaña", "natural disaster": "Desastres",
  "cult": "Sectas", "small-town": "Pueblo pequeño", "best friends": "Amistad", "summer": "Verano", "nostalgia": "Nostalgia",
};
const TONE: Record<number, string> = {
  35: "Para reír", 27: "Da miedo", 28: "Adrenalina", 10749: "Romántica", 18: "Emotiva", 12: "Épica", 16: "Para toda la familia",
  10751: "Para toda la familia", 53: "Tensión", 878: "Alucinante", 80: "Oscura", 9648: "Intriga", 14: "Mágica", 10402: "Musical",
  36: "Histórica", 10752: "Bélica", 37: "Del oeste", 99: "Real como la vida",
};
const NICE: Record<string, string> = { "disney plus": "Disney+", "apple tv": "Apple TV+", "amazon prime video": "Prime Video", "hbo max": "Max" };
const nice = (n: string) => NICE[(n ?? "").trim().toLowerCase()] ?? (n ?? "").trim();
const OK = /^(netflix|amazon prime video|disney plus|max|hbo max|movistar plus\+|movistar plus\+ ficción total|filmin|skyshowtime|apple tv\+?|atresplayer|flixolé|mubi|crunchyroll)$/i;
const ROUND1_POOL = [35, 28, 878, 27, 10749, 18, 53, 12, 16, 80];
const KIDS_POOL = [16, 10751, 35, 12, 14, 878, 28];

// ---------- utilidades ----------
async function tmdb(path: string, params: Record<string, string | number | boolean | undefined> = {}) {
  const u = new URL(TMDB + path);
  u.searchParams.set("api_key", TMDB_KEY);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") u.searchParams.set(k, String(v));
  const r = await fetch(u);
  if (!r.ok) throw new Error(`TMDB ${r.status} en ${path}`);
  return await r.json();
}
const shuffle = <T>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

type Prefs = {
  providers: number[]; kids: boolean; exclude: number[];
  likeGenres?: number[]; avoidGenres?: number[]; likePeople?: number[]; likeKeywords?: number[];
  likeDecades?: number[]; likeAwards?: boolean;
  round?: number;
};

function baseDiscover(p: Prefs) {
  const q: Record<string, string | number | boolean> = {
    language: "es-ES", region: "ES", watch_region: "ES", include_adult: false,
    with_watch_monetization_types: "flatrate", "vote_count.gte": 400,
  };
  if (p.providers?.length) q.with_watch_providers = p.providers.join("|");
  if (p.kids) { q.certification_country = "ES"; q["certification.lte"] = "12"; }
  if (p.avoidGenres?.length) q.without_genres = p.avoidGenres.join(",");
  return q;
}

const sagaOf = (t: string) => (t ?? "").toLowerCase().split(/[:\-–(]/)[0].replace(/\s+\d+\s*$/, "").trim();
const takenSagas = new Set<string>();
async function pickFrom(p: Prefs, extra: Record<string, string | number>, taken: Set<number>, tries = 3, mainGenre?: number) {
  for (let t = 0; t < tries; t++) {
    const page = 1 + Math.floor(Math.random() * (t === 0 ? 3 : 6));
    const d = await tmdb("/discover/movie", { ...baseDiscover(p), "vote_average.gte": 6.4, sort_by: "popularity.desc", page, ...extra });
    const cand: any[] = shuffle((d.results ?? []).filter((m: any) =>
      !taken.has(m.id) && m.poster_path && !takenSagas.has(sagaOf(m.title)) && (!mainGenre || m.genre_ids?.[0] === mainGenre)));
    if (cand.length) { takenSagas.add(sagaOf(cand[0].title)); return cand[0].id as number; }
    if ((d.total_pages ?? 0) < page) continue;
  }
  return null;
}

async function omdb(imdbId: string | undefined) {
  const key = await omdbKey();
  if (!key || !imdbId) return { imdb: null, oscars: 0 };
  try {
    const r = await fetch(`https://www.omdbapi.com/?i=${imdbId}&apikey=${key}`);
    const d = await r.json();
    const won = /Won (\d+) Oscars?/i.exec(d.Awards ?? "");
    const rating = d.imdbRating && d.imdbRating !== "N/A" ? d.imdbRating.replace(".", ",") : null;
    return { imdb: rating, oscars: won ? Number(won[1]) : 0 };
  } catch { return { imdb: null, oscars: 0 }; }
}

async function card(id: number, providers: number[]) {
  const m = await tmdb(`/movie/${id}`, { language: "es-ES", append_to_response: "credits,keywords,external_ids,watch/providers" });
  let overview = m.overview;
  if (!overview) { try { overview = (await tmdb(`/movie/${id}`, { language: "en-US" })).overview; } catch { /* nada */ } }
  const dir = (m.credits?.crew ?? []).find((c: any) => c.job === "Director");
  const cast = (m.credits?.cast ?? []).slice(0, 3).map((c: any) => ({ id: c.id, name: c.name }));
  const tags: { key: string; label: string; kind: string; kw?: number[] }[] = [];
  const seen = new Set<string>();
  for (const k of m.keywords?.keywords ?? []) {
    const label = KEYWORD_TAGS[(k.name ?? "").toLowerCase()];
    if (label && !seen.has(label)) { seen.add(label); tags.push({ key: "t:" + label, label, kind: "tema", kw: [k.id] }); }
    else if (label) tags.find((t) => t.label === label)?.kw?.push(k.id);
    if (tags.length >= 3) break;
  }
  const g0 = m.genres?.[0]?.id;
  if (g0 && TONE[g0]) tags.push({ key: "g:" + g0 + ":tono", label: TONE[g0], kind: "tono" });
  const es = m["watch/providers"]?.results?.ES?.flatrate ?? [];
  const where = [...new Set(es.filter((p: any) => OK.test((p.provider_name ?? "").trim()) && (!providers.length || providers.includes(p.provider_id))).map((p: any) => nice(p.provider_name)))];
  const o = await omdb(m.external_ids?.imdb_id ?? m.imdb_id);
  return {
    id: m.id, title: m.title, year: (m.release_date ?? "").slice(0, 4), runtime: m.runtime ?? null,
    overview: overview ?? "", poster: m.poster_path, backdrop: m.backdrop_path,
    genres: (m.genres ?? []).slice(0, 2).map((g: any) => ({ id: g.id, name: g.name })),
    director: dir ? { id: dir.id, name: dir.name } : null, cast, tags,
    where, tmdbRating: m.vote_average ? m.vote_average.toFixed(1).replace(".", ",") : null,
    imdb: o.imdb, oscars: o.oscars,
  };
}

async function round(p: Prefs) {
  takenSagas.clear();
  const taken = new Set<number>(p.exclude ?? []);
  const ids: number[] = [];
  const add = (id: number | null) => { if (id && !taken.has(id)) { taken.add(id); ids.push(id); } };

  if ((p.round ?? 1) <= 1) {
    // Tanda 1: 5 géneros distintos para tantear al grupo
    const pool = shuffle((p.kids ? KIDS_POOL : ROUND1_POOL).filter((g) => !(p.avoidGenres ?? []).includes(g)));
    for (const g of pool) { if (ids.length >= 5) break; add(await pickFrom(p, { with_genres: g }, taken, 3, g)); }
  } else {
    const lg = p.likeGenres ?? [];
    const plan: Record<string, string | number>[] = [];
    if (lg[0]) plan.push({ with_genres: lg[0] }, { with_genres: lg[0], sort_by: "vote_average.desc", "vote_count.gte": 1500 });
    if (p.likePeople?.length) plan.push({ with_people: p.likePeople.slice(0, 4).join("|") });
    if (p.likeKeywords?.length) plan.push({ with_keywords: p.likeKeywords.slice(0, 6).join("|") });
    for (const d of (p.likeDecades ?? []).slice(0, 2)) plan.push({ ...(lg[0] ? { with_genres: lg[0] } : {}), "primary_release_date.gte": `${d}-01-01`, "primary_release_date.lte": `${d + 9}-12-31` });
    if (p.likeAwards) plan.push({ ...(lg[0] ? { with_genres: lg[0] } : {}), sort_by: "vote_average.desc", "vote_count.gte": 4000 });
    if (lg[1]) plan.push({ with_genres: lg[1] });
    if (lg[0] && lg[1]) plan.push({ with_genres: `${lg[0]},${lg[1]}` });
    if (lg[2]) plan.push({ with_genres: lg[2] });
    for (const extra of plan) { if (ids.length >= 5) break; add(await pickFrom(p, extra, taken)); }
  }
  // Relleno si faltan
  let guard = 0;
  while (ids.length < 5 && guard++ < 6) add(await pickFrom(p, {}, taken, 2));
  const cards = await Promise.all(ids.slice(0, 5).map((id) => card(id, p.providers ?? [])));
  return shuffle(cards);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!TMDB_KEY) return json({ error: "Falta la clave de TMDB en el servidor." }, 500);
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === "providers") {
      const d = await tmdb("/watch/providers/movie", { watch_region: "ES", language: "es-ES" });
      const list = (d.results ?? [])
        .filter((p: any) => OK.test((p.provider_name ?? "").trim()))
        .sort((a: any, b: any) => (a.display_priorities?.ES ?? a.display_priority ?? 99) - (b.display_priorities?.ES ?? b.display_priority ?? 99))
        .map((p: any) => ({ id: p.provider_id, name: nice(p.provider_name), logo: p.logo_path }));
      return json({ providers: list });
    }
    if (body.action === "round") {
      const p: Prefs = {
        providers: (body.providers ?? []).map(Number).filter(Boolean).slice(0, 12),
        kids: !!body.kids, exclude: (body.exclude ?? []).map(Number).slice(0, 500), round: Number(body.round ?? 1),
        likeGenres: (body.likeGenres ?? []).map(Number).slice(0, 3), avoidGenres: (body.avoidGenres ?? []).map(Number).slice(0, 6),
        likePeople: (body.likePeople ?? []).map(Number).slice(0, 6), likeKeywords: (body.likeKeywords ?? []).map(Number).slice(0, 10),
        likeDecades: (body.likeDecades ?? []).map(Number).filter((d: number) => d >= 1900 && d <= 2030).slice(0, 2), likeAwards: !!body.likeAwards,
      };
      return json({ movies: await round(p) });
    }
    if (body.action === "search") {
      const q = String(body.query ?? "").trim().slice(0, 80);
      if (q.length < 2) return json({ results: [] });
      const d = await tmdb("/search/movie", { query: q, language: "es-ES", region: "ES", include_adult: false });
      const providers = (body.providers ?? []).map(Number).filter(Boolean).slice(0, 12);
      const kids = !!body.kids;
      const base = (d.results ?? []).filter((m: any) => m.poster_path).slice(0, 8);
      const results = await Promise.all(base.map(async (m: any) => {
        const out: any = { id: m.id, title: m.title, year: (m.release_date ?? "").slice(0, 4), poster: m.poster_path, warn: [] as string[] };
        try {
          const x = await tmdb(`/movie/${m.id}`, { append_to_response: "watch/providers,release_dates" });
          const flat = x["watch/providers"]?.results?.ES?.flatrate ?? [];
          const mine = flat.filter((p: any) => providers.includes(p.provider_id));
          out.where = [...new Set(flat.filter((p: any) => OK.test((p.provider_name ?? "").trim()) && (!providers.length || providers.includes(p.provider_id))).map((p: any) => nice(p.provider_name)))];
          if (providers.length && !mine.length) out.warn.push(flat.length ? "No está en vuestras plataformas" : "No está en ninguna plataforma de suscripción");
          const es = (x.release_dates?.results ?? []).find((r: any) => r.iso_3166_1 === "ES");
          const cert = (es?.release_dates ?? []).map((r: any) => (r.certification ?? "").trim()).find((c: string) => c) ?? "";
          out.cert = cert;
          if (kids && cert && !/^(A|TP|APTA|7|12)$/i.test(cert)) out.warn.push(`No recomendada para menores de 13 (${cert})`);
        } catch { /* sin datos extra */ }
        return out;
      }));
      return json({ results });
    }
    if (body.action === "cards") {
      const ids = (body.ids ?? []).map(Number).filter(Boolean).slice(0, 12);
      const providers = (body.providers ?? []).map(Number).filter(Boolean).slice(0, 12);
      return json({ movies: await Promise.all(ids.map((id: number) => card(id, providers))) });
    }
    return json({ error: "Acción desconocida" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
