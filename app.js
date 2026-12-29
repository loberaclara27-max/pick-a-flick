// Pick a Flick — v1 family & friends
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.47.10/+esm";

const SUPABASE_URL = "https://xdmyejgbbtdcwuxwbiua.supabase.co";
const SUPABASE_KEY = "sb_publishable_XhpxKFX-i3DHXyNrD940MQ_Tsgc3cOy";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const IMG = "https://image.tmdb.org/t/p/";

// ---------- Gestos ----------
const PATHS = {
  pop: '<path d="M5.5 9.5h13l-1.5 10.6a1 1 0 0 1-1 .9H8a1 1 0 0 1-1-.9z"/><path d="M10.2 9.5l.4 11.5M13.8 9.5l-.4 11.5"/><path d="M6.2 9.5a2.6 2.6 0 0 1 2.3-3.9A3.2 3.2 0 0 1 12 3.8a3.2 3.2 0 0 1 3.5 1.8 2.6 2.6 0 0 1 2.3 3.9"/>',
  ref: '<path d="M19.5 11A7.5 7.5 0 0 0 6.2 6.8L4.5 8.6"/><path d="M4.5 4.5v4.1h4.1"/><path d="M4.5 13a7.5 7.5 0 0 0 13.3 4.2l1.7-1.8"/><path d="M19.5 19.5v-4.1h-4.1"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  skip: '<path d="M6.5 5.5l8.5 6.5-8.5 6.5z"/><path d="M18 5.5v13"/>',
  thumb: '<path d="M16.5 4.5h2.8a1 1 0 0 1 1 1v6.8a1 1 0 0 1-1 1h-2.8"/><path d="M16.5 13.3l-3.4 6.2a1.8 1.8 0 0 1-3.3-1.3l.9-3.3H5.6a2 2 0 0 1-2-2.3l1.1-6.3a2.4 2.4 0 0 1 2.4-1.8h9.4z"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/>',
};
const ico = (k, size = 22, color = "currentColor", fill = "none") =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[k]}</svg>`;

const G = {
  right: { label: "Me apetece", icon: "pop", c: "#3E9C5E", soft: "#E6F4EA", desc: "Tengo ganas de verla", arrow: "→" },
  upright: { label: "Repetiría", icon: "ref", c: "#3E9C5E", soft: "#E6F4EA", desc: "La vi, me gustó y me apetece volver a verla", arrow: "↗" },
  upleft: { label: "Otro día", icon: "clock", c: "#C9962E", soft: "#FBF1DC", desc: "La vi y me gustó, pero hoy no me apetece", arrow: "↖" },
  left: { label: "Paso por ahora", icon: "skip", c: "#8C8799", soft: "#F1EFF4", desc: "No me apetece verla", arrow: "←" },
  down: { label: "No me gustó", icon: "thumb", c: "#D45B50", soft: "#FBE7E5", desc: "La vi y la descarto", arrow: "↓" },
};
const BTN_ORDER = ["left", "upleft", "down", "upright", "right"];
const YES = (g) => g === "right" || g === "upright";
const U = { right: [1, 0], left: [-1, 0], down: [0, 1], upright: [0.7071, -0.7071], upleft: [-0.7071, -0.7071] };
const THRESH = 90;
function dirOf(dx, dy) {
  const a = Math.atan2(-dy, dx) * 180 / Math.PI;
  if (a > -60 && a <= 22.5) return "right";
  if (a > 22.5 && a <= 90) return "upright";
  if (a > 90 && a <= 157.5) return "upleft";
  if (a > 157.5 || a <= -120) return "left";
  return "down";
}
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch { /* iPhone no vibra */ } };

// ---------- Utilidades ----------
const $app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem("qpv:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("qpv:" + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
};
function toast(msg) { const t = document.getElementById("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2600); }
const PALETTE = [["#2A2440", "#fff"], ["#DCE6FF", "#2A3B7A"], ["#F3E2FF", "#5B2A7A"], ["#E6F4EA", "#2E6B44"], ["#FBF1DC", "#7A5A12"], ["#FBE7E5", "#8A2E26"]];
const avatar = (name, i) => { const [bg, fg] = PALETTE[i % PALETTE.length]; return `<div class="avatar" style="background:${bg};color:${fg}">${esc((name || "?").trim().charAt(0).toUpperCase())}</div>`; };
const code6 = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[b % 31]).join("");
const shareUrl = (code) => location.origin + location.pathname + "#" + code;
async function fn(body) {
  const { data, error } = await sb.functions.invoke("pelis", { body });
  if (error) { let m = error.message; try { m = (await error.context.json()).error || m; } catch { /* nada */ } throw new Error(m); }
  if (data?.error) throw new Error(data.error);
  return data;
}

// ---------- Estado ----------
const S = {
  view: "home", session: null, me: null, people: [], votes: [], likes: new Set(), busy: false,
  tut: { step: 0, wrong: null, fly: null }, providers: null, form: { name: "", session: "Peli de esta noche", prov: new Set(store.get("prov", [])), kids: false, mode: "auto" },
  props: [], search: { q: "", results: [], loading: false }, sug: {},
  channel: null, poll: null,
};
const isHost = () => !!S.me?.is_host;
const host = () => S.people.find((p) => p.is_host);
const roundCards = (r = S.session?.round) => (S.session?.rounds?.[String(r)] ?? []);
const myVotes = (r = S.session?.round) => S.votes.filter((v) => v.participant_id === S.me?.id && v.round === r);
const votesOf = (pid, r) => S.votes.filter((v) => v.participant_id === pid && v.round === r);
const isCustom = () => S.session?.mode === "custom";
const propsFor = (r) => S.props.filter((p) => p.for_round === r);
const closed = (r) => (S.session?.rounds?.closed ?? []).includes(r);

// ---------- Datos de sesión ----------
async function loadSession(code) {
  const { data: s } = await sb.from("sessions").select("*").eq("code", code).maybeSingle();
  if (!s) return false;
  S.session = s;
  await refresh();
  const pid = store.get("pid:" + s.id, null);
  S.me = S.people.find((p) => p.id === pid) ?? null;
  subscribe();
  return true;
}
async function refresh() {
  if (!S.session) return;
  const id = S.session.id;
  const [s, p, v, pr] = await Promise.all([
    sb.from("sessions").select("*").eq("id", id).single(),
    sb.from("participants").select("*").eq("session_id", id).order("joined_at"),
    sb.from("votes").select("participant_id,round,movie_id,gesture").eq("session_id", id),
    sb.from("proposals").select("for_round,movie_id,card,participant_id").eq("session_id", id).order("created_at"),
  ]);
  if (s.data) S.session = s.data;
  if (p.data) S.people = p.data;
  if (v.data) S.votes = v.data;
  if (pr.data) S.props = pr.data;
}
function subscribe() {
  if (S.channel) sb.removeChannel(S.channel);
  const id = S.session.id;
  let t;
  const later = () => { clearTimeout(t); t = setTimeout(async () => { if (dragging) return later(); await S.pending; await refresh(); route(); }, 150); };
  S.channel = sb.channel("s-" + id)
    .on("postgres_changes", { event: "*", schema: "public", table: "sessions", filter: `id=eq.${id}` }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "participants", filter: `session_id=eq.${id}` }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "votes", filter: `session_id=eq.${id}` }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "proposals", filter: `session_id=eq.${id}` }, later)
    .subscribe();
  clearInterval(S.poll);
  S.poll = setInterval(async () => { if (document.visibilityState === "visible" && !dragging) { await refresh(); route(); } }, 10000);
}

// ---------- Decidir qué pantalla toca ----------
function roundState(r) {
  const cards = roundCards(r);
  const done = S.people.filter((p) => votesOf(p.id, r).length >= cards.length);
  const allDone = cards.length > 0 && (done.length === S.people.length || (closed(r) && done.length > 0));
  if (!allDone) return { allDone: false, done };
  const voters = done;
  const scored = cards.map((c) => {
    const vs = voters.map((p) => ({ p, g: votesOf(p.id, r).find((v) => v.movie_id === c.id)?.gesture }));
    return { c, vs, yes: vs.filter((x) => YES(x.g)).length, rights: vs.filter((x) => x.g === "right").length };
  }).sort((a, b) => b.yes - a.yes || b.rights - a.rights);
  const top = scored[0];
  const match = top && top.yes === voters.length;
  return { allDone: true, done, voters, scored, top, match, showResult: match || r >= 2 };
}
function route() {
  const s = S.session;
  if (!s) { if (!["tutIntro", "tutorial", "tutEnd", "tutLikes", "create", "notfound"].includes(S.view)) S.view = "home"; return render(); }
  if (!S.me) { S.view = "join"; return render(); }
  const inTut = ["tutIntro", "tutorial", "tutEnd", "tutLikes"].includes(S.view);
  if (s.status === "lobby") { if (!inTut) S.view = "lobby"; }
  else if (s.status === "done") S.view = "done";
  else if (s.status === "round") {
    if (!store.get("tutDone", false) && !["tutIntro", "tutorial", "tutEnd", "tutLikes"].includes(S.view)) S.view = "tutIntro";
    else if (["tutIntro", "tutorial", "tutEnd", "tutLikes"].includes(S.view)) { /* sigue en el tutorial */ }
    else if (myVotes().length < roundCards().length) S.view = "swipe";
    else { const st = roundState(s.round); S.view = !st.allDone ? "waiting" : isCustom() ? "ranking" : st.showResult ? "result" : "summary"; }
  }
  render();
}

// ---------- Acciones ----------
async function createSession() {
  const f = S.form;
  if (!f.name.trim()) return toast("Pon tu nombre");
  S.busy = true; render();
  try {
    const code = code6();
    const { data: s, error } = await sb.from("sessions").insert({ code, name: f.session.trim() || "Peli de esta noche", providers: [...f.prov], kids: f.kids, mode: f.mode }).select().single();
    if (error) throw error;
    store.set("prov", [...f.prov]);
    await join(s, f.name, true);
    location.hash = code;
  } catch (e) { toast("No se pudo crear: " + e.message); }
  S.busy = false; route();
}
async function join(s, name, asHost = false) {
  const hist = store.get("history", {});
  const seen = Object.entries(hist).filter(([, g]) => g === "down").map(([id]) => Number(id)).slice(0, 300);
  const { data: p, error } = await sb.from("participants").insert({ session_id: s.id, name: name.trim().slice(0, 40), is_host: asHost, seen }).select().single();
  if (error) throw error;
  store.set("pid:" + s.id, p.id); store.set("name", name.trim());
  S.session = s; S.me = p;
  await refresh(); subscribe();
}
function prefs() {
  const byId = {}; Object.entries(S.session.rounds).forEach(([k, arr]) => { if (/^\d+$/.test(k)) arr.forEach((c) => (byId[c.id] = c)); });
  const w = { right: 2, upright: 2, upleft: 1, left: -1, down: -2 };
  const gs = {};
  S.votes.forEach((v) => (byId[v.movie_id]?.genres ?? []).forEach((g) => (gs[g.id] = (gs[g.id] ?? 0) + (w[v.gesture] ?? 0))));
  return sb.from("likes").select("tag_key").eq("session_id", S.session.id).then(({ data }) => {
    const people = new Set(), kws = new Set(), decades = new Set(); let awards = false;
    (data ?? []).forEach(({ tag_key: k }) => {
      if (k.startsWith("g:")) { const g = Number(k.split(":")[1]); gs[g] = (gs[g] ?? 0) + 2; }
      else if (k.startsWith("p:")) people.add(Number(k.slice(2)));
      else if (k.startsWith("d:")) decades.add(Number(k.slice(2)));
      else if (k === "o:oscar") awards = true;
      else if (k.startsWith("t:")) Object.values(byId).forEach((c) => c.tags.filter((t) => t.key === k).forEach((t) => (t.kw ?? []).forEach((x) => kws.add(x))));
    });
    const sorted = Object.entries(gs).sort((a, b) => b[1] - a[1]);
    return {
      likeGenres: sorted.filter(([, v]) => v > 0).slice(0, 3).map(([g]) => Number(g)),
      avoidGenres: sorted.filter(([, v]) => v <= -3).map(([g]) => Number(g)),
      likePeople: [...people], likeKeywords: [...kws], likeDecades: [...decades], likeAwards: awards,
      exclude: [...Object.keys(byId).map(Number), ...S.people.flatMap((p) => p.seen ?? [])],
      learned: { like: sorted.filter(([, v]) => v > 0).slice(0, 3).map(([g]) => g), avoid: sorted.filter(([, v]) => v <= -3).map(([g]) => g), byId },
    };
  });
}
async function newRound() {
  if (!isHost() || S.busy) return;
  S.busy = true; render();
  try {
    if (isCustom()) { await newCustomRound(); S.busy = false; return route(); }
    const s = S.session, r = (s.round || 0) + 1;
    const p = r === 1 ? { exclude: S.people.flatMap((x) => x.seen ?? []) } : await prefs();
    const { movies } = await fn({ action: "round", round: r, providers: s.providers, kids: s.kids, ...p });
    if (!movies?.length) throw new Error("No he encontrado pelis con estos filtros");
    const rounds = { ...s.rounds, [r]: movies };
    const { error } = await sb.from("sessions").update({ rounds, round: r, status: "round", winner: null }).eq("id", s.id);
    if (error) throw error;
    await refresh();
  } catch (e) { toast(e.message); }
  S.busy = false; route();
}
// ---------- Modo «Proponemos nosotros» ----------
function winners(r) {
  const st = roundState(r);
  if (!st.allDone) return [];
  let w = st.scored.filter((x) => x.yes > 0 && x.yes > st.voters.length / 2);
  if (!w.length) w = st.scored.filter((x) => x.yes > 0).slice(0, 3);
  if (!w.length) w = st.scored.slice(0, 3);
  return w.slice(0, 6).map((x) => x.c);
}
function nextCards() {
  const s = S.session, r = (s.round || 0) + 1;
  const list = [...(r > 1 ? winners(s.round) : []), ...propsFor(r).map((p) => p.card)];
  const seen = new Set();
  return list.filter((c) => !seen.has(c.id) && seen.add(c.id));
}
async function newCustomRound() {
  const s = S.session, r = (s.round || 0) + 1;
  const cards = nextCards();
  if (cards.length < 2) throw new Error("Hacen falta al menos 2 pelis para votar");
  const rounds = { ...s.rounds, [r]: cards };
  const { error } = await sb.from("sessions").update({ rounds, round: r, status: "round", winner: null }).eq("id", s.id);
  if (error) throw error;
  S.search = { q: "", results: [], loading: false };
  await refresh();
}
async function addProposal(id, forRound) {
  document.activeElement?.blur?.();
  if (propsFor(forRound).some((p) => p.movie_id === id)) return;
  S.busy = true;
  try {
    const { movies } = await fn({ action: "cards", ids: [id], providers: S.session.providers });
    const card = movies?.[0];
    if (!card) throw new Error("No encuentro esa peli");
    const { error } = await sb.from("proposals").insert({ session_id: S.session.id, for_round: forRound, movie_id: card.id, card, participant_id: S.me.id });
    if (error && !/duplicate/.test(error.message)) throw error;
    S.search = { q: "", results: [], loading: false };
    await refresh(); toast(`«${card.title}» añadida`);
  } catch (e) { toast(e.message); }
  S.busy = false; route();
  document.getElementById("q")?.focus();
}
async function addCard(card, forRound) {
  if (propsFor(forRound).some((p) => p.movie_id === card.id)) return;
  const { error } = await sb.from("proposals").insert({ session_id: S.session.id, for_round: forRound, movie_id: card.id, card, participant_id: S.me.id });
  if (error && !/duplicate/.test(error.message)) return toast(error.message);
  await refresh(); toast(`«${card.title}» añadida`); route();
}
async function loadSuggestions(r) {
  const key = S.session.id + ":" + r;
  if (key in S.sug) return;
  S.sug[key] = "loading";
  try {
    const { data } = await sb.from("likes").select("tag_key").eq("session_id", S.session.id).limit(1);
    if (!data?.length) { S.sug[key] = null; return route(); }
    const p = await prefs();
    const exclude = [...p.exclude, ...S.props.map((x) => x.movie_id)];
    const { movies } = await fn({ action: "round", round: 2, providers: S.session.providers, kids: false, ...p, exclude });
    S.sug[key] = (movies ?? []).slice(0, 4);
  } catch { S.sug[key] = null; }
  route();
}
function sugBlock(r) {
  const v = S.sug[S.session.id + ":" + r];
  if (v === undefined) { setTimeout(() => loadSuggestions(r), 0); return ""; }
  if (v === null || (Array.isArray(v) && !v.length)) return "";
  if (v === "loading") return `<div class="stack"><label>Ideas para la tanda ${r + 1}</label><p class="muted small">Buscando pelis con lo que os ha gustado…</p></div>`;
  const taken = new Set(propsFor(r + 1).map((p) => p.movie_id));
  return `<div class="stack"><label>Ideas para la tanda ${r + 1}</label>
    <p class="muted small">Mezclan lo que habéis marcado con corazón. Solo tú las ves.</p>
    <div class="panel stack" style="gap:6px">${v.map((m, k) => `<div class="hit">${m.poster ? `<img src="${IMG}w92${esc(m.poster)}" alt="">` : '<span class="noimg"></span>'}
      <div class="grow"><div class="ht">${esc(m.title)}</div><div class="muted small">${esc([m.year, m.genres?.[0]?.name, m.director?.name].filter(Boolean).join(" · "))}</div></div>
      ${taken.has(m.id) ? '<span class="pill" style="background:var(--chip)">Añadida</span>' : `<button class="btn ghost addbtn" data-sug="${k}">Añadir</button>`}</div>`).join("")}</div></div>`;
}
async function removeProposal(id, forRound) {
  await sb.from("proposals").delete().match({ session_id: S.session.id, for_round: forRound, movie_id: id });
  await refresh(); route();
}
let searchT;
function runSearch(q, forRound) {
  S.search.q = q;
  clearTimeout(searchT);
  searchT = setTimeout(async () => {
    if (q.trim().length < 2) { S.search.results = []; paintResults(forRound); return; }
    try { S.search.results = (await fn({ action: "search", query: q, providers: S.session?.providers ?? [], kids: !!S.session?.kids })).results ?? []; } catch { S.search.results = []; }
    if (S.search.q === q) paintResults(forRound);
  }, 350);
}
function searchResults(forRound) {
  const taken = new Set(propsFor(forRound).map((p) => p.movie_id));
  return S.search.results.map((m) => `<div class="hit ${m.warn?.length ? "warn" : ""}">${m.poster ? `<img src="${IMG}w92${esc(m.poster)}" alt="">` : '<span class="noimg"></span>'}
    <div class="grow"><div class="ht">${esc(m.title)}</div><div class="muted small">${esc([m.year, m.where?.length ? m.where.join(", ") : ""].filter(Boolean).join(" · "))}</div>
      ${(m.warn ?? []).map((w) => `<div class="wtxt">${esc(w)}</div>`).join("")}</div>
    ${taken.has(m.id) ? '<span class="pill" style="background:var(--chip)">Añadida</span>' : `<button class="btn ghost addbtn" data-add="${m.id}" data-for="${forRound}">Añadir</button>`}</div>`).join("");
}
function paintResults(forRound) {
  const el = document.getElementById("results");
  if (!el) return;
  el.innerHTML = searchResults(forRound);
  el.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => { b.disabled = true; b.textContent = "…"; addProposal(Number(b.dataset.add), Number(b.dataset.for)); }));
}
function searchBox(forRound, placeholder) {
  return `<div class="stack"><div class="sbox"><input type="text" id="q" placeholder="${esc(placeholder)}" value="${esc(S.search.q)}" autocomplete="off" enterkeyhint="search" data-for="${forRound}"><button type="button" id="qclear" aria-label="Borrar búsqueda">×</button></div>
    <div id="results" class="stack" style="gap:6px">${searchResults(forRound)}</div></div>`;
}
function propList(forRound, canRemoveAll) {
  const list = propsFor(forRound);
  if (!list.length) return "";
  return `<div class="stack" style="gap:6px">${list.map((p) => { const who = S.people.find((x) => x.id === p.participant_id); const mine = p.participant_id === S.me.id;
    return `<div class="hit">${p.card.poster ? `<img src="${IMG}w92${esc(p.card.poster)}" alt="">` : '<span class="noimg"></span>'}
      <div class="grow"><div class="ht">${esc(p.card.title)}</div><div class="muted small">${esc([p.card.year, who ? "propuesta de " + who.name : ""].filter(Boolean).join(" · "))}</div></div>
      ${canRemoveAll || mine ? `<button class="btn link small" data-del="${p.movie_id}" data-for="${forRound}" aria-label="Quitar ${esc(p.card.title)}">Quitar</button>` : ""}</div>`; }).join("")}</div>`;
}
function bindSearch() {
  const q = document.getElementById("q");
  if (q) {
    q.addEventListener("input", () => runSearch(q.value, Number(q.dataset.for)));
    q.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); q.blur(); } });
    on("qclear", "click", () => { q.value = ""; S.search = { q: "", results: [], loading: false }; paintResults(Number(q.dataset.for)); q.focus(); });
  }
  paintResults(q ? Number(q.dataset.for) : 1);
  document.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => removeProposal(Number(b.dataset.del), Number(b.dataset.for))));
}
function ranking() {
  const r = S.session.round, st = roundState(r), win = new Set(winners(r).map((c) => c.id));
  const next = nextCards();
  const top = st.scored[0], c = top.c, rest = st.scored.slice(1);
  const votesRow = (vs) => vs.map((x) => x.g ? `<span title="${esc(x.p.name)}: ${G[x.g].label}">${ico(G[x.g].icon, 15, G[x.g].c)}</span>` : "").join("");
  return `<section class="screen">
    <div style="text-align:center" class="stack"><div class="kicker">Fin de la tanda ${r} · ${top.yes === st.voters.length ? "¡Match!" : "La que más gusta"}</div><h2>${top.yes} de ${st.voters.length} dicen que sí</h2></div>
    ${resultCard(c)}
    <div style="text-align:center"><h2 style="font-size:30px">${esc(c.title)}</h2>
      <p class="muted small" style="margin-top:4px">${[c.imdb ? "★ " + c.imdb + " IMDb" : "", c.year, c.runtime ? c.runtime + " min" : "", c.where?.[0] ? "en " + c.where[0] : ""].filter(Boolean).map(esc).join(" · ")}</p></div>
    <div class="panel stack" style="gap:2px">${top.vs.map(({ p, g }) => { const m = G[g]; return `<div class="person">${avatar(p.name, S.people.indexOf(p))}<div class="grow">${esc(p.name)}</div>${m ? `<span class="pill" style="background:${m.soft};color:${m.c}">${ico(m.icon, 14, m.c)}${m.label}</span>` : ""}</div>`; }).join("")}</div>
    ${rest.length ? `<div class="stack"><label>El resto, por orden</label>
    <div class="panel stack" style="gap:4px">${rest.map(({ c, yes, vs }, k) => `<div class="hit">
      <span class="muted small" style="width:16px;text-align:right;font-weight:700">${k + 2}</span>
      ${c.poster ? `<img src="${IMG}w92${esc(c.poster)}" alt="">` : '<span class="noimg"></span>'}
      <div class="grow"><div class="ht">${esc(c.title)}</div>
        <div class="row" style="gap:4px;margin-top:3px">${votesRow(vs)}<span class="muted small" style="margin-left:4px">${yes} de ${vs.length}</span></div></div>
      ${win.has(c.id) ? '<span class="pill" style="background:#E6F4EA;color:#2E7D4A">Pasa</span>' : ""}</div>`).join("")}</div>
      <p class="muted small">Pasan a la siguiente tanda las que tienen el sí de más de la mitad (la primera también${win.has(c.id) ? "" : " si lo tiene"}). Si ninguna lo tiene, pasan las 3 con más síes.</p></div>` : ""}
    ${isHost() ? sugBlock(r) : ""}
    <div class="stack"><label>Propuestas para la tanda ${r + 1}</label>
      <p class="muted small">Cualquiera puede añadir una peli. Se votará junto a las que pasan.</p>
      ${propList(r + 1, isHost())}
      ${searchBox(r + 1, "Busca una peli para proponer…")}</div>
    ${isHost()
      ? `<div class="stack"><button class="btn full" id="approve">Quedarnos con «${esc(c.title)}»</button>
         <button class="btn ghost full" id="next" ${S.busy || next.length < 2 ? "disabled" : ""}>Votar la tanda ${r + 1} (${next.length} pelis)</button></div>`
      : `<p class="muted" style="text-align:center">${esc(host()?.name ?? "El anfitrión")} decide si os quedáis con «${esc(c.title)}» o votáis otra tanda.</p>`}
  </section>`;
}

async function vote(g) {
  const c = roundCards()[myVotes().length];
  if (!c) return;
  S.votes.push({ participant_id: S.me.id, round: S.session.round, movie_id: c.id, gesture: g });
  const hist = store.get("history", {}); hist[c.id] = g; store.set("history", hist);
  route();
  const row = { session_id: S.session.id, participant_id: S.me.id, round: S.session.round, movie_id: c.id, gesture: g };
  S.pending = (S.pending ?? Promise.resolve()).then(() => sb.from("votes").upsert(row)).then(({ error } = {}) => { if (error) toast("No se guardó el voto, reintenta"); });
  await S.pending;
}
async function changeVote(movieId, g) {
  const r = S.session.round;
  const v = S.votes.find((x) => x.participant_id === S.me.id && x.round === r && x.movie_id === movieId);
  if (v) v.gesture = g;
  const hist = store.get("history", {}); hist[movieId] = g; store.set("history", hist);
  render();
  const row = { session_id: S.session.id, participant_id: S.me.id, round: r, movie_id: movieId, gesture: g };
  S.pending = (S.pending ?? Promise.resolve()).then(() => sb.from("votes").upsert(row)).then(({ error } = {}) => { if (error) toast("No se guardó el cambio"); });
  await S.pending;
}
async function undo() {
  const r = S.session.round, n = myVotes(r).length;
  const c = roundCards(r)[n - 1];
  if (!c) return;
  S.votes = S.votes.filter((v) => !(v.participant_id === S.me.id && v.round === r && v.movie_id === c.id));
  const hist = store.get("history", {}); delete hist[c.id]; store.set("history", hist);
  S.view = "swipe"; render();
  S.pending = (S.pending ?? Promise.resolve()).then(() => sb.from("votes").delete().match({ participant_id: S.me.id, round: r, movie_id: c.id }));
  const { error } = (await S.pending) ?? {};
  if (error) toast("No se pudo deshacer, reintenta");
  toast(`Deshecho: «${c.title}»`);
}
async function toggleLike(key) {
  const on = S.likes.has(key);
  on ? S.likes.delete(key) : S.likes.add(key);
  render();
  if (on) await sb.from("likes").delete().match({ participant_id: S.me.id, tag_key: key });
  else await sb.from("likes").insert({ session_id: S.session.id, participant_id: S.me.id, tag_key: key });
}
async function approve(card) {
  await sb.from("sessions").update({ status: "done", winner: card }).eq("id", S.session.id);
  await refresh(); route();
}
async function closeRound() {
  const rounds = { ...S.session.rounds, closed: [...(S.session.rounds.closed ?? []), S.session.round] };
  await sb.from("sessions").update({ rounds }).eq("id", S.session.id);
  await refresh(); route();
}

// ---------- Pantallas ----------
function render() {
  const v = S.view;
  const html = ({ home, create, join: joinV, lobby, tutIntro, tutorial, tutEnd, tutLikes, swipe, waiting, summary, result, ranking, done, notfound })[v]?.() ?? "";
  // No repintar si no ha cambiado nada, ni mientras alguien escribe en esta misma pantalla
  if (html === render.last && v === render.view) return;
  const ae = document.activeElement;
  if (v === render.view && ae && ae.tagName === "INPUT" && $app.contains(ae)) return;
  render.last = html; render.view = v;
  document.body.dataset.view = v;
  $app.innerHTML = html;
  bind[v]?.();
}

function home() {
  return `<section class="screen">
    <div class="grow"></div>
    <div class="stack" style="gap:14px">
      <div class="kicker">¿Qué peli vemos esta noche?</div>
      <h1>Pick a Flick</h1>
      <p class="muted">Cada uno desliza pelis desde su móvil y la app encuentra la que os apetece a todos.</p>
    </div>
    <div class="grow"></div>
    <button class="btn full" id="go-create">Crear sesión</button>
    <button class="btn link" id="go-practice" style="align-self:center">Practicar los gestos</button>
    <form class="row" id="go-join"><input type="text" id="joincode" placeholder="¿Tienes un código?" autocomplete="off" maxlength="6" style="text-transform:uppercase"><button class="btn ghost" style="flex:none">Entrar</button></form>
  </section>`;
}
function create() {
  const f = S.form;
  const prov = S.providers ?? [];
  return `<section class="screen">
    <div class="row between"><button class="btn link" id="back" style="padding:0">← Volver</button></div>
    <h2>Nueva sesión</h2>
    <div class="stack"><label>¿Cómo elegimos?</label>
      <div class="modes">
        <button type="button" class="mode" data-mode="auto" aria-pressed="${f.mode === "auto"}"><b>La app propone</b><span>5 pelis por tanda que se afinan con vuestros gustos</span></button>
        <button type="button" class="mode" data-mode="custom" aria-pressed="${f.mode === "custom"}"><b>Proponemos nosotros</b><span>El anfitrión busca las pelis y votáis entre ellas</span></button>
      </div></div>
    <div class="stack"><label for="f-name">Tu nombre</label><input type="text" id="f-name" value="${esc(f.name || store.get("name", ""))}" maxlength="40" autocomplete="given-name"></div>
    <div class="stack"><label for="f-session">Nombre de la sesión</label><input type="text" id="f-session" value="${esc(f.session)}" maxlength="60"></div>
    <div class="stack"><label>¿Qué plataformas tenéis?</label>
      <div class="chips">${prov.length ? prov.map((p) => `<button type="button" class="chip" data-prov="${p.id}" aria-pressed="${f.prov.has(p.id)}">${esc(p.name)}</button>`).join("") : `<span class="muted small">Cargando plataformas…</span>`}</div>
      <p class="muted small">${f.mode === "custom" ? "Las pelis que no estén en estas plataformas saldrán en gris al buscarlas." : "Solo saldrán pelis incluidas en estas plataformas en España."}</p></div>
    <div class="stack"><label>¿Quién va a verla?</label>
      <div class="seg"><button type="button" class="chip" data-kids="0" aria-pressed="${!f.kids}">Todos +13</button><button type="button" class="chip" data-kids="1" aria-pressed="${f.kids}">Hay menores de 13</button></div>
      ${f.mode === "custom" ? '<p class="muted small">Si buscas una peli que no cuadre, saldrá en gris.</p>' : ""}</div>
    <div class="grow"></div>
    <button class="btn full" id="do-create" ${S.busy ? "disabled" : ""}>${S.busy ? "Creando…" : "Crear sesión"}</button>
  </section>`;
}
function joinV() {
  const s = S.session;
  return `<section class="screen">
    <div class="grow"></div>
    <div class="kicker">Te han invitado</div>
    <h1>${esc(s.name)}</h1>
    <div class="panel stack">${S.people.map((p, i) => `<div class="person">${avatar(p.name, i)}<div class="grow">${esc(p.name)}</div><span class="muted small">${p.is_host ? "Anfitrión" : ""}</span></div>`).join("") || '<p class="muted">Aún no hay nadie</p>'}</div>
    <form class="stack" id="join-form"><label for="j-name">¿Cómo te llamas?</label><input type="text" id="j-name" value="${esc(store.get("name", ""))}" maxlength="40" autocomplete="given-name" required>
    <button class="btn full" ${S.busy ? "disabled" : ""}>Entrar en la sesión</button></form>
    <div class="grow"></div>
  </section>`;
}
function lobby() {
  const s = S.session, url = shareUrl(s.code);
  const h = host();
  const picking = isCustom() && isHost() && S.hostStep === "pick";
  const people = `<div class="stack"><label>Ya estáis dentro (${S.people.length})</label>
      ${S.people.map((p, i) => `<div class="person">${avatar(p.name, i)}<div class="grow">${esc(p.name)}${p.id === S.me.id ? " (tú)" : ""}</div><span class="muted small">${p.is_host ? "Anfitrión" : ""}</span></div>`).join("")}</div>`;
  if (picking) {
    const n = propsFor(1).length;
    return `<section class="screen">
    <div class="row between"><button class="btn link small" id="back-invite" style="padding:0;height:36px">← Invitar</button><span class="muted small">${S.people.length} dentro</span></div>
    <div class="stack" style="gap:6px"><div class="kicker">Paso 2 de 2</div><h2>Elige las pelis</h2>
      <p class="muted small">Los demás no las verán hasta que empiece la votación.</p></div>
    ${searchBox(1, "Busca una peli para añadir…")}
    <div class="stack"><label>Las pelis que vais a votar (${n})</label>${propList(1, true) || '<p class="muted small">Aún no has añadido ninguna.</p>'}</div>
    <div class="grow"></div>
    <div class="panel stack" style="gap:6px"><label>¿Estáis todos? Votaréis ${S.people.length}:</label><p class="small">${S.people.map((p) => esc(p.name)).join(", ")}</p><p class="muted small">Si falta alguien, vuelve a «← Invitar» y pásale el enlace. También puede entrar más tarde y votar la tanda en marcha.</p></div>
    <button class="btn full" id="start" ${S.busy || n < 2 ? "disabled" : ""}>${n < 2 ? "Añade al menos 2 pelis" : `Empezar a votar (${n} pelis)`}</button>
  </section>`;
  }
  return `<section class="screen">
    <div class="stack" style="gap:6px"><div class="kicker">${isCustom() && isHost() ? "Paso 1 de 2 · " : ""}Sala de espera · código ${esc(s.code)}</div><h2>${esc(s.name)}</h2></div>
    <div class="panel stack"><label>Invita a quien va a verla</label>
      <div class="linkbox"><code>${esc(url)}</code><button class="btn ghost" id="share" style="height:48px;flex:none">${ico("share", 18)} Compartir</button></div>
      <p class="muted small">Entran con el enlace y su nombre. Sin registrarse.</p></div>
    ${people}
    <div class="grow"></div>
    ${isHost() && isCustom()
      ? `<p class="muted small" style="text-align:center">Cuando estéis todos dentro, pasa a elegir las pelis.</p><button class="btn full" id="to-pick">Siguiente: elegir las pelis</button>`
      : isHost()
      ? `<p class="muted small" style="text-align:center">La primera tanda es igual para todos: 5 pelis de géneros distintos.</p><button class="btn full" id="start" ${S.busy ? "disabled" : ""}>${S.busy ? "Buscando pelis…" : "Empezar la tanda 1"}</button>`
      : `<div class="panel row"><div class="spinner" style="width:28px;height:28px;border-width:3px"></div><p class="small">${isCustom() ? `${esc(h?.name ?? "El anfitrión")} está eligiendo las películas.` : `Esperando a que ${esc(h?.name ?? "el anfitrión")} empiece.`} ${store.get("tutDone", false) ? "" : "Mientras, puedes practicar los gestos."}</p></div>
         ${store.get("tutDone", false) ? "" : '<button class="btn ghost full" id="practice">Hacer el tutorial</button>'}`}
  </section>`;
}

// ---------- Tutorial ----------
const TUT = [
  { dir: "down", prompt: "Esta ya la viste y no te gustó", sub: "Arrastra la carta hacia abajo", t: "Operación Croqueta", m: "Comedia · 98 min", bg: "linear-gradient(160deg,#F08A5D,#B83B5E)" },
  { dir: "right", prompt: "Esta te apetece verla esta noche", sub: "Arrastra la carta hacia la derecha", t: "Niebla en Cuenca", m: "Thriller · 112 min", bg: "linear-gradient(160deg,#4E7D8C,#1F3A4D)" },
  { dir: "left", prompt: "Esta hoy no te apetece nada", sub: "Arrastra la carta hacia la izquierda", t: "El último bocadillo", m: "Drama · 124 min", bg: "linear-gradient(160deg,#8C6FD8,#4A3B7A)" },
  { dir: "upright", prompt: "La viste, te encantó y la repetirías hoy", sub: "Arrastra hacia la esquina de arriba a la derecha", t: "Marea alta", m: "Aventura · 131 min", bg: "linear-gradient(160deg,#3FA7D6,#1F4E79)" },
  { dir: "upleft", prompt: "La viste y te gustó, pero hoy no toca", sub: "Arrastra hacia la esquina de arriba a la izquierda", t: "La tortilla imposible", m: "Romance · 105 min", bg: "linear-gradient(160deg,#E9B44C,#9B6A13)" },
];
const HINTPOS = { down: "left:0;right:0;bottom:0;justify-content:center", right: "top:0;bottom:0;right:0;align-items:center", left: "top:0;bottom:0;left:0;align-items:center", upright: "top:0;right:0", upleft: "top:0;left:0" };
function tutIntro() {
  return `<section class="screen intro">
    <div class="kicker" style="color:#CFC8E6">Antes de empezar</div>
    <div class="grow"></div>
    <h1 style="text-align:center">Ahora toca un minitutorial</h1>
    <p class="muted" style="text-align:center">Vas a practicar los 5 gestos con 5 pelis de prueba. Dura menos de un minuto y nada de lo que hagas se guarda.</p>
    <div class="grow"></div>
    <button class="btn full" id="tut-go" style="background:#fff;color:var(--ink)">Empezar el tutorial</button>
    <button class="btn link full" id="tut-skip" style="color:#fff">Ya sé jugar, saltar</button>
  </section>`;
}
function tutorial() {
  const st = TUT[S.tut.step], m = G[st.dir];
  return `<section class="screen">
    <div class="row between"><div class="kicker">Práctica · ${S.tut.step + 1} de 5</div><button class="btn link small" id="tut-skip" style="height:36px">Saltar</button></div>
    <div class="progress">${TUT.map((_, i) => `<i class="${i < S.tut.step ? "on" : i === S.tut.step ? "cur" : ""}"></i>`).join("")}</div>
    <p class="small muted">Son pelis de prueba: no se guardan.</p>
    <div class="prompt stack" style="gap:6px"><h2 style="font-size:31px;line-height:1.1">${esc(st.prompt)}</h2>
      <p style="font-size:16px;font-weight:700;color:${S.tut.wrong ? "var(--red)" : m.c}">${S.tut.wrong ? `Eso era «${G[S.tut.wrong].label}». ` : ""}${esc(st.sub)}</p></div>
    <div class="stage">
      <div class="hint" style="${HINTPOS[st.dir]};color:${m.c}"><div><span class="c">${ico(m.icon, 24, m.c)}</span>${esc(m.label)}</div></div>
      <div class="tcard" id="drag" style="background:${st.bg};${S.tut.wrong ? "animation:shake .4s 1" : `animation:n-${st.dir} 2.2s ease-in-out .6s infinite`}">
        <span class="tag-proof">De prueba</span>
        <div class="serif" style="font-size:17px;opacity:.9">${esc(st.t)}</div><div class="small" style="opacity:.75;font-size:12px">${esc(st.m)}</div>
        <div class="overlay" id="ov"></div>
      </div>
    </div>
    <p class="muted small" style="text-align:center">Al pasar el punto de no retorno, el móvil vibra (en Android) y ya puedes soltar.</p>
  </section>`;
}
function tutLikes() {
  const heart = ico("heart", 13, "#fff", "#fff");
  return `<section class="screen">
    <div class="kicker">Un truco más</div>
    <h1 style="font-size:32px">Dale corazón a lo que te apetezca</h1>
    <div class="demo" aria-hidden="true"><div class="dcard">
      <div class="dposter"><div class="serif">Marea alta</div></div>
      <div class="dtitle serif">Marea alta</div>
      <div class="dl" style="top:226px">Dirige</div><span class="dchip" style="top:220px;left:74px">${heart}Lucía Prado</span>
      <div class="dl" style="top:262px">Reparto</div><span class="dchip" style="top:256px;left:74px">Iván Sol</span><span class="dchip c2" style="top:256px;left:150px">${heart}Marta Ruiz</span>
      <div class="dl" style="top:298px">Va de</div><span class="dchip c3" style="top:292px;left:74px">${heart}Aventura</span><span class="dchip" style="top:292px;left:162px">Mar</span>
      <span class="dfinger"></span>
    </div></div>
    <p class="muted">Toca el director, un actor, un tema o la época para indicar qué te apetece ver hoy${isCustom() ? "." : ", aunque esa peli en concreto no te convenza. La app lo usa para afinar las siguientes."}</p>
    <div class="grow"></div>
    <button class="btn full" id="tut-done">${!S.session ? "Volver al inicio" : S.session.status === "round" ? "A por la tanda" : "Volver a la sala"}</button>
  </section>`;
}
function tutEnd() {
  return `<section class="screen">
    <h1>¡Ya lo tienes!</h1>
    <p class="muted">Los 5 gestos, por si se te olvidan. También tienes botones debajo de cada peli.</p>
    <div class="legend">${["right", "upright", "upleft", "left", "down"].map((k) => `<div class="row"><span class="ic">${ico(G[k].icon, 22, G[k].c)}</span><div class="grow"><div style="font-weight:600">${G[k].label}</div><div class="muted small">${G[k].desc}</div></div><span style="font-size:20px;color:${G[k].c}" aria-hidden="true">${G[k].arrow}</span></div>`).join("")}</div>
    <div class="grow"></div>
    <button class="btn full" id="tut-next">Siguiente</button>
  </section>`;
}

// ---------- Swipe ----------
function swipe() {
  const cards = roundCards(), i = myVotes().length, c = cards[i];
  if (!c) return "";
  const r = S.session.round;
  // Etiquetas ordenadas por secciones; todas se pueden marcar con corazón
  const dec = c.year ? Math.floor(Number(c.year) / 10) * 10 : null;
  const sections = [
    ["Género", c.genres.map((g) => ({ key: "g:" + g.id, label: g.name }))],
    ["Dirige", c.director ? [{ key: "p:" + c.director.id, label: c.director.name }] : []],
    ["Reparto", c.cast.map((a) => ({ key: "p:" + a.id, label: a.name }))],
    ["Va de", c.tags.map((t) => ({ key: t.key, label: t.label }))],
    ["Época", [...(dec ? [{ key: "d:" + dec, label: "Años " + (dec >= 2000 ? dec : String(dec).slice(2)) }] : []),
               ...(c.oscars ? [{ key: "o:oscar", label: `Ganó ${c.oscars} Óscar` }] : [])]],
  ].filter(([, list]) => list.length);
  const chip = (t) => `<button type="button" class="tag ${S.likes.has(t.key) ? "on" : ""}" data-like="${esc(t.key)}" aria-pressed="${S.likes.has(t.key)}">${S.likes.has(t.key) ? ico("heart", 13, "#fff", "#fff") : ""}${esc(t.label)}</button>`;
  const rating = c.imdb ? `<b>★ ${esc(c.imdb)}</b> IMDb` : c.tmdbRating ? `<b>★ ${esc(c.tmdbRating)}</b> TMDB` : "";
  const meta = [rating, c.year, c.runtime ? c.runtime + " min" : ""].filter(Boolean).join(" · ");
  return `<section class="screen swipe" style="gap:10px">
    <div class="row between"><div class="row" style="gap:6px">${i > 0 ? `<button class="undo" id="undo" aria-label="Deshacer el último gesto">↶ Deshacer</button>` : ""}<div class="kicker" style="color:var(--ink)">Tanda ${r}${r > 1 && !isCustom() ? " · afinada" : ""}</div></div>
      ${cards.length > 8 ? `<span class="small muted" style="font-weight:600">${i + 1} de ${cards.length}</span>` : `<div class="progress">${cards.map((_, k) => `<i class="${k < i ? "on" : k === i ? "cur" : ""}"></i>`).join("")}</div>`}</div>
    <div class="deck"><article class="card" id="drag">
      ${c.poster ? `<img class="glow" src="${IMG}w185${esc(c.poster)}" alt="">` : ""}
      <div class="poster">${c.poster ? `<img src="${IMG}w500${esc(c.poster)}" alt="Póster de ${esc(c.title)}" draggable="false">` : ""}
        ${c.oscars ? `<span class="badge" style="right:10px;bottom:10px">★ ${c.oscars} Óscar</span>` : ""}
        ${c.where?.length ? `<span class="badge" style="left:10px;top:10px;font-size:11px">${esc(c.where[0])}</span>` : ""}</div>
      <h2>${esc(c.title)}</h2>
      <div class="meta">${meta}</div>
      <p class="syn">${esc(c.overview)}</p>
      <div class="tagrows">${sections.map(([label, list]) => `<div class="tagrow"><span class="tl">${label}</span><div class="tags">${list.map(chip).join("")}</div></div>`).join("")}</div>
      <div class="overlay" id="ov"></div>
    </article></div>
    <div class="gestures">${BTN_ORDER.map((k) => `<button class="g ${k === "right" ? "big" : ""}" data-vote="${k}"><span class="c" style="box-shadow:0 8px 20px ${G[k].c}33">${ico(G[k].icon, k === "right" ? 26 : 22, G[k].c)}</span>${G[k].label === "Paso por ahora" ? "Paso" : G[k].label}</button>`).join("")}</div>
  </section>`;
}
function waiting() {
  const r = S.session.round, n = roundCards().length;
  return `<section class="screen">
    <div class="spinner" style="align-self:center"></div>
    <h2 style="text-align:center">Has terminado la tanda ${r}</h2>
    <p class="muted" style="text-align:center">Esperando a que terminen los demás…</p>
    <div class="panel stack" style="width:100%;text-align:left">${S.people.map((p, i) => { const k = votesOf(p.id, r).length; return `<div class="person">${avatar(p.name, i)}<div class="grow">${esc(p.name)}</div><span class="small" style="font-weight:600;color:${k >= n ? "var(--green)" : "var(--muted)"}">${k >= n ? "Terminado" : `Votando · ${k} de ${n}`}</span></div>`; }).join("")}</div>
    <div class="stack" style="width:100%;text-align:left"><label>Revisa tu votación</label>
      <p class="muted small">Puedes cambiar cualquier voto hasta que terminen todos.</p>
      <div class="panel stack" style="gap:10px">${roundCards().map((c) => { const mine = myVotes().find((v) => v.movie_id === c.id)?.gesture;
        return `<div class="rv"><div class="ht">${esc(c.title)}</div><div class="rvb">${BTN_ORDER.map((k) => `<button class="mini ${mine === k ? "on" : ""}" data-cv="${c.id}" data-g="${k}" aria-label="${G[k].label}" aria-pressed="${mine === k}" style="${mine === k ? `background:${G[k].soft};border-color:${G[k].c}` : ""}">${ico(G[k].icon, 18, G[k].c)}</button>`).join("")}</div></div>`; }).join("")}</div></div>
    ${isCustom() ? `<div class="stack" style="width:100%;text-align:left"><label>Propón una peli para la tanda ${r + 1}</label>
      <p class="muted small">Se votará en la siguiente tanda junto a las que pasen.</p>
      ${propList(r + 1, isHost())}
      ${searchBox(r + 1, "Busca una peli para proponer…")}</div>` : ""}
    ${isHost() ? '<button class="btn link" id="close-round">Seguir sin esperar a los que faltan</button>' : ""}
  </section>`;
}
function summary() {
  const r = S.session.round, st = roundState(r);
  const lines = [];
  const gscore = {};
  st.scored.forEach(({ c, yes, vs }) => c.genres.forEach((g) => { gscore[g.name] = gscore[g.name] ?? { yes: 0, n: 0 }; gscore[g.name].yes += yes; gscore[g.name].n += vs.length; }));
  Object.entries(gscore).forEach(([g, x]) => { if (x.yes === 0) lines.push(["#8C8799", `Fuera ${g.toLowerCase()}: nadie ha dicho que sí`]); else if (x.yes >= Math.max(2, Math.ceil(x.n / 2))) lines.push(["#3E9C5E", `Gusta ${g.toLowerCase()} (${x.yes} síes)`]); });
  lines.push(["#8A6FD8", "La siguiente tanda tira de ahí, de vuestros corazones y quita lo descartado"]);
  return `<section class="screen">
    <div class="kicker">Fin de la tanda ${r}</div>
    <h2>Sin acuerdo todavía</h2>
    <p class="muted">Nadie ha coincidido en las ${roundCards().length}. Afinamos la siguiente tanda.</p>
    <div class="panel stack">${lines.slice(0, 6).map(([c, t]) => `<div class="row" style="align-items:flex-start"><span style="width:8px;height:8px;border-radius:4px;background:${c};margin-top:8px;flex:none"></span><span>${esc(t)}</span></div>`).join("")}</div>
    <div class="grow"></div>
    ${isHost() ? `<button class="btn full" id="next" ${S.busy ? "disabled" : ""}>${S.busy ? "Buscando pelis…" : "Siguiente tanda"}</button>` : `<p class="muted" style="text-align:center">Esperando a que ${esc(host()?.name ?? "el anfitrión")} lance la siguiente tanda…</p>`}
  </section>`;
}
function resultCard(c) {
  return `<div style="position:relative;display:flex;justify-content:center;height:300px">
    ${c.poster ? `<img class="glow" src="${IMG}w185${esc(c.poster)}" alt="" style="top:0">` : ""}
    <div class="poster" style="width:190px">${c.poster ? `<img src="${IMG}w500${esc(c.poster)}" alt="Póster de ${esc(c.title)}">` : ""}</div></div>`;
}
function result() {
  const st = roundState(S.session.round), top = st.top, c = top.c;
  const rights = top.vs.filter((x) => x.g === "right").length, ups = top.vs.filter((x) => x.g === "upright").length;
  return `<section class="screen">
    <div style="text-align:center" class="stack"><div class="kicker">${st.match ? `¡Match! ${top.yes} de ${st.voters.length}` : `Coincidencia parcial · ${top.yes} de ${st.voters.length}`}</div><h2>La que más os encaja</h2></div>
    ${resultCard(c)}
    <div style="text-align:center"><h2>${esc(c.title)}</h2><p class="muted small">${[c.imdb ? "★ " + c.imdb + " IMDb" : "", c.year, c.runtime ? c.runtime + " min" : "", c.director?.name].filter(Boolean).map(esc).join(" · ")}</p></div>
    <div class="panel stack" style="gap:2px">${top.vs.map(({ p, g }) => { const m = G[g]; const i = S.people.indexOf(p); return `<div class="person">${avatar(p.name, i)}<div class="grow">${esc(p.name)}</div>${m ? `<span class="pill" style="background:${m.soft};color:${m.c}">${ico(m.icon, 14, m.c)}${m.label}</span>` : ""}</div>`; }).join("")}</div>
    <p class="muted small" style="text-align:center">${rights} con ganas de verla y ${ups} que la repetiría${ups === 1 ? "" : "n"}.</p>
    <div class="grow"></div>
    ${isHost() ? `<div class="btns"><button class="btn ghost" id="retry" ${S.busy ? "disabled" : ""}>${S.busy ? "Buscando…" : "Otra tanda"}</button><button class="btn" id="approve">Aprobar peli</button></div>`
      : `<p class="muted" style="text-align:center">${esc(host()?.name ?? "El anfitrión")} decide si la aprobáis o vamos a otra tanda.</p>`}
  </section>`;
}
async function linkWaitlist(email) {
  const row = { email, name: S.me?.name ?? null, session_id: S.session?.id ?? null, participant_id: S.me?.id ?? null, history: store.get("history", {}) };
  const { error } = await sb.from("waitlist").insert(row);
  if (error && !/duplicate|unique/i.test(error.message)) throw error;
  store.set("waitEmail", email); store.set("linked:" + S.me?.id, true);
}
function done() {
  const saved = store.get("waitEmail", null);
  if (!S.wait && saved) {
    S.wait = "done";
    if (!store.get("linked:" + S.me?.id, false)) linkWaitlist(saved).catch(() => {});
  }
  const c = S.session.winner;
  if (!c) return "";
  const hist = store.get("history", {});
  const mine = S.votes.filter((v) => v.participant_id === S.me.id);
  const wanted = mine.filter((v) => v.gesture === "right").length, seen = mine.filter((v) => ["upright", "upleft", "down"].includes(v.gesture)).length;
  return `<section class="screen">
    <div style="text-align:center" class="stack"><div class="kicker">Esta noche vemos</div></div>
    ${resultCard(c)}
    <div style="text-align:center"><h1 style="font-size:34px">${esc(c.title)}</h1><p class="muted small" style="margin-top:6px">${[c.year, c.runtime ? c.runtime + " min" : "", c.director?.name, c.where?.length ? "en " + c.where.join(", ") : ""].filter(Boolean).map(esc).join(" · ")}</p></div>
    <div class="panel stack">
      <div class="serif" style="font-size:20px">Guarda tus pelis en tu perfil</div>
      <p class="muted small">Hoy has marcado ${wanted} que te apetecen y ${seen} como vistas. Con un usuario las tendrás siempre, en cualquier móvil, y no te volverán a salir las que descartaste.</p>
      ${S.wait === "done" ? `<div class="row" style="background:#E6F4EA;color:#2E6B44;border-radius:14px;padding:12px 14px;font-weight:600">${ico("check", 18, "#2E6B44")}<span>Guardado para ${esc(store.get("waitEmail", "tu email"))}. Cuando crees tu usuario con ese email, tendrás estas pelis.</span></div><button class="btn link small" id="change-email" style="height:36px;align-self:flex-start;padding:0">Usar otro email</button>`
      : S.wait === "form" ? `<div class="stack" style="background:var(--chip);border-radius:16px;padding:14px">
          <p class="small"><b>Todavía no se pueden crear usuarios.</b> Déjanos tu email y te avisamos en cuanto esté listo.</p>
          <form id="wait-form" class="stack"><label for="w-email" class="small">Tu email</label><input type="email" id="w-email" required autocomplete="email" placeholder="tu@email.com" style="width:100%;height:52px;border-radius:16px;border:1.5px solid var(--line);background:#fff;padding:0 16px;font-size:16px">
          <button class="btn full" ${S.busy ? "disabled" : ""}>Avisadme</button>
          <p class="muted" style="font-size:12px">Solo lo usaremos para avisarte de Pick a Flick.</p></form></div>`
      : `<button class="btn full" id="want-user">Crear mi usuario</button>`}
    </div>
    <div class="grow"></div>
    <button class="btn ghost full" id="again">Nueva sesión</button>
  </section>`;
}
function notfound() {
  return `<section class="screen center"><h2>No encuentro esa sesión</h2><p class="muted">Revisa el enlace o crea una nueva.</p><button class="btn" id="home">Ir al inicio</button></section>`;
}

// ---------- Arrastrar ----------
let dragging = false;
function attachDrag(el, onRelease) {
  const ov = el.querySelector("#ov");
  let st = null;
  const setOv = (dir, prog, locked) => {
    if (!ov) return;
    if (!dir) { ov.innerHTML = ""; return; }
    const m = G[dir];
    ov.innerHTML = `<div class="ov" style="opacity:${locked ? 1 : 0.25 + prog * 0.75}"><div class="c" style="${locked ? `background:${m.c};transform:scale(1.08)` : `background:rgba(255,255,255,.92);border:2px solid ${m.c};transform:scale(${0.6 + prog * 0.4})`}">${ico(m.icon, 40, locked ? "#fff" : m.c)}</div><div class="l" style="color:${m.c}">${m.label}</div></div>`;
  };
  el.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) { st = { x: e.clientX, y: e.clientY, id: e.pointerId, cap: false, onBtn: true }; return; }
    st = { x: e.clientX, y: e.clientY, id: e.pointerId, cap: false };
  });
  el.addEventListener("pointermove", (e) => {
    if (!st) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.cap) { if (Math.abs(dx) + Math.abs(dy) < 12) return; try { el.setPointerCapture(st.id); } catch { /* nada */ } st.cap = true; dragging = true; el.style.animation = "none"; el.style.transition = "none"; }
    const proj = (d) => Math.max(0, dx * U[d][0] + dy * U[d][1]);
    if (!st.rail || proj(st.rail) < 30) st.rail = Math.hypot(dx, dy) > 30 ? dirOf(dx, dy) : null;
    let sx = 0, sy = 0, locked = null, pr = 0;
    if (st.rail) { pr = proj(st.rail); sx = pr * U[st.rail][0]; sy = pr * U[st.rail][1]; if (pr >= THRESH) locked = st.rail; }
    if (locked && locked !== st.locked) buzz(15);
    st.locked = locked;
    el.style.transform = `translate(${sx}px,${sy}px) rotate(${sx / 18}deg)`;
    setOv(st.rail, Math.min(pr / THRESH, 1), !!locked);
  });
  const end = () => {
    if (!st) return;
    const { cap, locked } = st; st = null; dragging = false;
    if (!cap) return;
    if (locked) {
      const [ux, uy] = U[locked];
      el.style.transition = "transform .3s ease-in, opacity .3s"; el.style.transform = `translate(${ux * 600}px,${uy * 600}px) rotate(${ux * 20}deg)`; el.style.opacity = "0";
      buzz([20, 40, 20]);
      setTimeout(() => onRelease(locked), 220);
    } else { el.style.transition = "transform .2s"; el.style.transform = ""; setOv(null); }
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
}

// ---------- Eventos por pantalla ----------
const on = (id, ev, f) => { const el = document.getElementById(id); el && el.addEventListener(ev, f); };
const bind = {
  home() {
    on("go-create", "click", async () => {
      S.view = "create"; render();
      if (!S.providers) {
        try { S.providers = (await fn({ action: "providers" })).providers; }
        catch { S.providers = [{ id: 8, name: "Netflix" }, { id: 119, name: "Prime Video" }, { id: 337, name: "Disney+" }, { id: 1899, name: "Max" }, { id: 149, name: "Movistar Plus+" }, { id: 63, name: "Filmin" }, { id: 1773, name: "SkyShowtime" }, { id: 350, name: "Apple TV+" }]; }
        if (S.view === "create") render();
      }
    });
    on("go-practice", "click", () => { S.tut = { step: 0, wrong: null }; S.view = "tutorial"; render(); });
    on("go-join", "submit", (e) => { e.preventDefault(); const c = document.getElementById("joincode").value.trim().toUpperCase(); if (c) location.hash = c; });
  },
  create() {
    on("back", "click", () => { S.view = "home"; render(); });
    on("f-name", "input", (e) => (S.form.name = e.target.value));
    on("f-session", "input", (e) => (S.form.session = e.target.value));
    if (!S.form.name) S.form.name = store.get("name", "");
    document.querySelectorAll("[data-prov]").forEach((b) => b.addEventListener("click", () => { const id = Number(b.dataset.prov); S.form.prov.has(id) ? S.form.prov.delete(id) : S.form.prov.add(id); b.setAttribute("aria-pressed", S.form.prov.has(id)); }));
    document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { S.form.mode = b.dataset.mode; render(); }));
    document.querySelectorAll("[data-kids]").forEach((b) => b.addEventListener("click", () => { S.form.kids = b.dataset.kids === "1"; document.querySelectorAll("[data-kids]").forEach((x) => x.setAttribute("aria-pressed", (x.dataset.kids === "1") === S.form.kids)); }));
    on("do-create", "click", createSession);
  },
  join() {
    on("join-form", "submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("j-name").value;
      if (!name.trim()) return;
      S.busy = true; render();
      try { await join(S.session, name); } catch (err) { toast("No se pudo entrar: " + err.message); }
      S.busy = false; route();
    });
  },
  lobby() {
    on("share", "click", async () => {
      const url = shareUrl(S.session.code);
      try { if (navigator.share) await navigator.share({ title: "Pick a Flick", text: `Elegimos peli: ${S.session.name}`, url }); else { await navigator.clipboard.writeText(url); toast("Enlace copiado"); } }
      catch { try { await navigator.clipboard.writeText(url); toast("Enlace copiado"); } catch { /* nada */ } }
    });
    on("start", "click", newRound);
    on("to-pick", "click", () => { S.hostStep = "pick"; render(); });
    on("back-invite", "click", () => { S.hostStep = "invite"; render(); });
    if (isCustom() && S.hostStep === "pick") bindSearch();
    on("practice", "click", () => { S.tut = { step: 0, wrong: null }; S.view = "tutorial"; render(); });
  },
  tutIntro() {
    on("tut-go", "click", () => { S.tut = { step: 0, wrong: null }; S.view = "tutorial"; render(); });
    on("tut-skip", "click", () => { store.set("tutDone", true); S.view = "x"; route(); });
  },
  tutorial() {
    on("tut-skip", "click", () => { store.set("tutDone", true); S.view = "x"; route(); });
    const el = document.getElementById("drag");
    attachDrag(el, (dir) => {
      const st = TUT[S.tut.step];
      if (dir === st.dir) { S.tut = { step: S.tut.step + 1, wrong: null }; if (S.tut.step >= TUT.length) { store.set("tutDone", true); S.view = "tutEnd"; } render(); }
      else { buzz(60); S.tut.wrong = dir; render(); }
    });
  },
  tutEnd() { on("tut-next", "click", () => { S.view = "tutLikes"; render(); }); },
  tutLikes() { on("tut-done", "click", () => { S.view = "x"; route(); }); },
  swipe() {
    attachDrag(document.getElementById("drag"), (g) => vote(g));
    on("undo", "click", undo);
    document.querySelectorAll("[data-vote]").forEach((b) => b.addEventListener("click", () => vote(b.dataset.vote)));
    document.querySelectorAll("[data-like]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); toggleLike(b.dataset.like); }));
  },
  waiting() { if (isCustom()) bindSearch(); on("close-round", "click", closeRound); document.querySelectorAll("[data-cv]").forEach((b) => b.addEventListener("click", () => changeVote(Number(b.dataset.cv), b.dataset.g))); },
  summary() { on("next", "click", newRound); },
  ranking() {
    document.querySelectorAll("[data-sug]").forEach((b) => b.addEventListener("click", () => { const v = S.sug[S.session.id + ":" + S.session.round]; const c = Array.isArray(v) ? v[Number(b.dataset.sug)] : null; if (c) { b.disabled = true; b.textContent = "…"; addCard(c, S.session.round + 1); } }));
    on("next", "click", newRound); on("approve", "click", () => approve(roundState(S.session.round).scored[0].c)); bindSearch(); },
  result() { on("retry", "click", newRound); on("approve", "click", () => approve(roundState(S.session.round).top.c)); },
  done() {
    on("change-email", "click", () => { S.wait = "form"; render(); });
    on("want-user", "click", () => { S.wait = "form"; render(); document.getElementById("w-email")?.focus(); });
    on("wait-form", "submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("w-email").value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast("Revisa el email");
      S.busy = true;
      try { await linkWaitlist(email); } catch { S.busy = false; return toast("No se pudo guardar, prueba otra vez"); }
      S.busy = false; S.wait = "done"; render();
    });
    on("again", "click", () => { S.wait = null; location.hash = ""; S.session = null; S.me = null; S.view = "home"; if (S.channel) sb.removeChannel(S.channel); clearInterval(S.poll); render(); }); },
  notfound() { on("home", "click", () => { location.hash = ""; S.view = "home"; render(); }); },
};

// ---------- Arranque ----------
async function boot() {
  const code = location.hash.replace("#", "").trim().toUpperCase();
  if (!code) { S.session = null; S.view = "home"; return render(); }
  if (S.session?.code === code) return route();
  const ok = await loadSession(code);
  if (!ok) { S.view = "notfound"; return render(); }
  if (S.me) { const { data } = await sb.from("likes").select("tag_key").eq("participant_id", S.me.id); S.likes = new Set((data ?? []).map((x) => x.tag_key)); }
  route();
}
addEventListener("hashchange", boot);
document.addEventListener("visibilitychange", async () => { if (document.visibilityState === "visible" && S.session) { await refresh(); route(); } });
boot();
