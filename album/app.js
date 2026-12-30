// El Álbum de la Vergüenza — v1
const URL_SB = window.SB_URL || "https://xdmyejgbbtdcwuxwbiua.supabase.co";
const KEY_SB = "sb_publishable_XhpxKFX-i3DHXyNrD940MQ_Tsgc3cOy";
const HEAD = { apikey: KEY_SB, "Content-Type": "application/json" };

const $app = document.getElementById("app");
const $ = (s, r = $app) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k) { try { return localStorage.getItem("album:" + k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem("album:" + k) : localStorage.setItem("album:" + k, v); } catch { /* sin almacenamiento */ } },
};
function toast(m) { const t = document.getElementById("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 3200); }
async function rpc(name, body) {
  const r = await fetch(`${URL_SB}/rest/v1/rpc/${name}`, { method: "POST", headers: HEAD, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("No hay conexión con la sala.");
  const t = await r.text(); const d = t ? JSON.parse(t) : null;
  if (d?.error && d.error !== "gone") throw new Error(d.error);
  return d;
}
async function fn(body) {
  const form = body instanceof FormData;
  const r = await fetch(`${URL_SB}/functions/v1/memes`, { method: "POST", headers: form ? { apikey: KEY_SB } : HEAD, body: form ? body : JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw new Error(d.error || "No se ha podido conectar.");
  return d;
}
const TITLE = "<h1><span>El álbum de</span><span>la vergüenza</span></h1>";

// ---------- Dibujar memes (lo que ves es lo que se descarga) ----------
const imgs = new Map();
function loadImg(url) {
  if (!imgs.has(url)) imgs.set(url, new Promise((ok, ko) => {
    const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i);
    i.onerror = () => { imgs.delete(url); ko(new Error("No se ha podido cargar la foto.")); }; i.src = url;
  }));
  return imgs.get(url);
}
const fontReady = document.fonts?.load ? Promise.race([document.fonts.load("40px Anton"), new Promise((r) => setTimeout(r, 3000))]).catch(() => {}) : Promise.resolve();
function wrap(ctx, text, max) {
  const out = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (let w of para.split(/\s+/).filter(Boolean)) {
      if (line && ctx.measureText(line + " " + w).width <= max) { line += " " + w; continue; }
      if (line) out.push(line);
      while (ctx.measureText(w).width > max && w.length > 1) { // palabras larguísimas (jajajaja)
        let n = w.length - 1; while (n > 1 && ctx.measureText(w.slice(0, n)).width > max) n--;
        out.push(w.slice(0, n)); w = w.slice(n);
      }
      line = w;
    }
    if (line) out.push(line);
  }
  return out;
}
function fit(ctx, text, W, maxH, start, font, lh) {
  let size = start, lines;
  for (;;) {
    ctx.font = font(size); lines = wrap(ctx, text, W * 0.92);
    if (lines.length * size * lh <= maxH || size < 12) return { size, lines };
    size *= 0.95;
  }
}
// Zona fija para el texto: si escriben más, encoge la letra, nunca crece la zona
const ZONE = 0.22, BAND = 0.25;
function guide(ctx, x, y, w, h, label, dark) {
  ctx.save();
  if (label && !dark) { ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(x, y, w, h); }
  ctx.setLineDash([18, 12]); ctx.lineWidth = 4;
  if (!dark) { ctx.strokeStyle = "rgba(0,0,0,.55)"; ctx.strokeRect(x, y, w, h); ctx.lineDashOffset = 15; }
  ctx.strokeStyle = dark ? "#8a8378" : "#fff"; ctx.strokeRect(x, y, w, h);
  if (label) {
    ctx.fillStyle = dark ? "#6b655b" : "#fff"; ctx.font = `700 ${Math.min(52, h * 0.45)}px Archivo, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, x + w / 2, y + h / 2);
  }
  ctx.restore();
}
async function draw(cv, m) {
  const tag = (cv._n = (cv._n || 0) + 1);
  const [img] = await Promise.all([loadImg(m.url), fontReady]);
  if (tag !== cv._n) return;
  const W = 900, H = Math.round(W * img.naturalHeight / img.naturalWidth), ctx = cv.getContext("2d");
  if (m.band) {
    const text = [m.top, m.bottom].filter(Boolean).join("\n"), f = (s) => `700 ${s}px Archivo, sans-serif`;
    const bh = Math.round(W * BAND), t = fit(ctx, text, W, bh - 40, 62, f, 1.2), y0 = (bh - t.lines.length * t.size * 1.2) / 2;
    cv.width = W; cv.height = H + bh;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, cv.height); ctx.drawImage(img, 0, bh, W, H);
    ctx.fillStyle = "#111"; ctx.font = f(t.size); ctx.textBaseline = "middle"; ctx.textAlign = "left";
    t.lines.forEach((l, i) => ctx.fillText(l, W * 0.04, y0 + t.size * 1.2 * (i + 0.5)));
    if (m.edit) guide(ctx, 12, 12, W - 24, bh - 24, text ? "" : "Tu texto sale aquí", true);
    return;
  }
  cv.width = W; cv.height = H; ctx.drawImage(img, 0, 0, W, H);
  const f = (s) => `${s}px Anton, Impact, sans-serif`;
  const zh = Math.round(Math.min(H * ZONE, W * 0.2)); // en fotos verticales la zona no crece con el alto
  const put = (text, bottom) => {
    const zy = bottom ? H - zh - 14 : 14;
    if (m.edit) guide(ctx, 14, zy, W - 28, zh, text ? "" : bottom ? "Texto 2" : "Texto 1");
    if (!text) return;
    const t = fit(ctx, text.toUpperCase(), W, zh * 0.94, 84, f, 1.18), h = t.size * 1.18;
    ctx.font = f(t.size); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = t.size * 0.17; ctx.strokeStyle = "#000"; ctx.fillStyle = "#fff";
    const y0 = bottom ? zy + zh - t.lines.length * h : zy + t.size * 0.1;
    t.lines.forEach((l, i) => { const y = y0 + h * (i + 0.5); ctx.strokeText(l, W / 2, y); ctx.fillText(l, W / 2, y); });
  };
  put(m.top, false); put(m.bottom, true);
}
const paint = (cv, m) => draw(cv, m).catch((e) => toast(e.message));
const alt = (m) => esc(["Meme", m.top, m.bottom].filter(Boolean).join(": "));
async function save(cv, name) {
  const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.92));
  const file = new File([blob], name, { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== "AbortError") toast("No se ha podido compartir."); }
    return;
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- Portada y entrar ----------
let S = null, token = null, view = "", timer = 0, endAt = 0, busy = false, sent = "", draft = { id: "", top: "", bottom: "" };
function stop() { clearTimeout(timer); token = null; S = null; view = ""; }
function home() {
  stop();
  const mine = store.get("key");
  $app.innerHTML = `${TITLE}<p>Las fotos de casa, los textos que os merecéis y votos para ver quién tiene más gracia.</p>
    <form class="stack"><div><label for="c">Código de la sala</label><input id="c" class="code" type="text" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="ABC234"></div>
    <button class="btn">Entrar en la sala</button></form>
    ${mine ? '<button class="btn blue" id="al">Abrir mi álbum</button>' : ""}`;
  $("form").onsubmit = (e) => { e.preventDefault(); const c = $("#c").value.trim().toUpperCase(); if (c.length === 6) location.hash = c; else toast("El código tiene 6 letras o números."); };
  if (mine) $("#al").onclick = () => { location.hash = "album=" + mine; };
}
function joinView(code) {
  stop();
  const t = store.get("t:" + code);
  if (t) return play(t);
  $app.innerHTML = `${TITLE}<h2>¿Quién eres?</h2><form class="stack"><div><label for="n">Tu nombre o tu mote</label>
    <input id="n" type="text" maxlength="16" autocomplete="off" value="${esc(store.get("name"))}"></div><button class="btn">Entrar en la sala</button></form><p class="tape black" style="align-self:flex-start">Sala ${esc(code)}</p>`;
  $("form").onsubmit = async (e) => {
    e.preventDefault(); const b = $(".btn"), name = $("#n").value; b.disabled = true;
    try { const r = await rpc("meme_join", { p_code: code, p_name: name }); store.set("name", name.trim()); store.set("t:" + code, r.token); play(r.token); }
    catch (err) { toast(err.message); b.disabled = false; }
  };
}

// ---------- Partida ----------
function play(t) { token = t; view = ""; $app.innerHTML = '<p class="wait">Entrando en la sala…</p>'; poll(); }
async function poll() {
  clearTimeout(timer); const t = token; if (!t) return;
  try {
    const s = await rpc("meme_state", { p_token: t });
    if (t !== token) return;
    if (s.error === "gone") { store.set("t:" + location.hash.slice(1).toUpperCase(), null); toast("Esa sala ya no existe."); location.hash = ""; return home(); }
    S = s; endAt = Date.now() + s.left; render();
  } catch (e) { if (t === token) toast("Sin conexión. Reintentando…"); }
  if (t === token) { clearTimeout(timer); timer = setTimeout(poll, 1600); }
}
async function act(name, body) {
  if (busy) return; busy = true;
  try { await rpc(name, { p_token: token, ...body }); } catch (e) { toast(e.message); }
  busy = false; await poll();
}
const next = () => act("meme_next", { p_phase: S.phase, p_round: S.round });
const head = (label) => `<div class="bar"><span class="tape">${label}</span><span class="time" id="time" role="timer"></span></div>`;
const names = (ok) => S.players.map((p) => `<li class="${p.on ? "" : "off"} ${ok && p.done ? "ok" : ""}">${esc(p.name)}${ok && p.done ? " ✓" : ""}</li>`).join("");
const leadBtn = (txt) => S.lead ? `<button class="btn push" id="next">${txt}</button>` : `<p class="push">Seguimos cuando le dé ${esc(S.players.find((p) => p.host)?.name || "quien ha creado la sala")}.</p>`;
const ranking = () => [...S.players].sort((a, b) => b.score - a.score);
function show(key, html, wire) { if (view === key) return false; view = key; $app.innerHTML = html; scrollTo(0, 0); const n = $("#next"); if (n) n.onclick = next; wire?.(); return true; }
const put = (sel, html) => { const el = $(sel); if (el && el._h !== html) { el._h = html; el.innerHTML = html; } };

function render() {
  const g = `${S.game}.${S.round}.${S.lead}`;
  if (S.phase === "lobby") {
    show("lobby" + g, `${TITLE}<h2>Sala abierta. Que vaya entrando la familia.</h2>
      <div class="bar"><span class="tape black" style="font-size:22px;letter-spacing:.12em">${S.code}</span><button class="plain" id="share">Pasar el enlace</button></div>
      <ul class="names" id="ps"></ul><p class="note">${S.rounds} rondas, ${S.secs} segundos para escribir cada meme. Podéis cambiar de foto dos veces por ronda.</p>${leadBtn("Empezar la partida")}`,
      () => { $("#share").onclick = share; });
    put("#ps", names());
  } else if (S.phase === "write") write(g);
  else if (S.phase === "vote") vote();
  else if (S.phase === "results") {
    const ms = S.memes, best = ms.filter((m) => m.points === ms[0].points), pos = (list, k, v) => 1 + list.filter((x) => x[k] > v).length;
    show("res" + g, `<div class="bar"><span class="tape">Ronda ${S.round} de ${S.rounds}</span></div>
      <h2>${!ms.length ? "Nadie ha escrito nada. Qué vergüenza de verdad." : best.length > 1 ? "Empate en el mejor meme de la ronda" : `El meme de la ronda es de ${esc(ms[0].author)}`}</h2>
      ${ms.length ? `<p class="note">Toca un meme para verlo en grande.</p><ol class="round">${ms.map((m) => `<li><button class="photo" aria-expanded="false"><canvas role="img" aria-label="${alt(m)}"></canvas></button>
        <div><span class="tape ${pos(ms, "points", m.points) === 1 ? "" : "blue"}">${pos(ms, "points", m.points)}.º</span><b>${esc(m.author)}</b><span>${m.points} puntos</span></div></li>`).join("")}</ol>` : ""}
      <h2>Clasificación general</h2><ol class="rank" id="rk"></ol>${leadBtn(S.round < S.rounds ? "Siguiente ronda" : "Ver el podio")}`,
      () => document.querySelectorAll(".round li").forEach((li, n) => {
        paint($("canvas", li), ms[n]);
        const b = $("button", li); b.onclick = () => b.setAttribute("aria-expanded", String(li.classList.toggle("big")));
      }));
    const rk = ranking();
    put("#rk", rk.map((p) => `<li><span>${pos(rk, "score", p.score)}</span><span>${esc(p.name)}</span><span class="p">${p.score}</span></li>`).join(""));
  } else if (S.phase === "final") {
    const r = ranking(), win = r.filter((p) => p.score === r[0].score).map((p) => p.name), pod = [[r[1], 2], [r[0], 1], [r[2], 3]];
    show("fin" + g, `${TITLE}<h2>${win.length > 1 ? `Empate entre ${esc(win.slice(0, -1).join(", "))} y ${esc(win.at(-1))}` : `Gana ${esc(win[0])}`}</h2>
      <div class="podium">${pod.map(([p, n]) => p ? `<div class="p${n}">${esc(p.name)}<small>${p.score} puntos</small><div>${n}</div></div>` : "<span></span>").join("")}</div>
      ${r.length > 3 ? `<ol class="rank" start="4">${r.slice(3).map((p, i) => `<li><span>${i + 4}</span><span>${esc(p.name)}</span><span class="p">${p.score}</span></li>`).join("")}</ol>` : ""}
      <h2>Los memes, del mejor al peor</h2><div class="gal">${S.memes.map((m) => `<figure><div class="photo"><canvas role="img" aria-label="${alt(m)}"></canvas></div>
        <figcaption><span><b>${esc(m.author)}</b>, ${m.points} puntos</span><button class="plain">Guardar meme</button></figcaption></figure>`).join("")}</div>
      <p class="note">Guardad los que queráis antes de empezar otra: la galería se cierra.</p>${leadBtn("Jugar otra partida")}`,
      () => document.querySelectorAll(".gal figure").forEach((f, i) => {
        const m = S.memes[i]; paint($("canvas", f), m); $("button", f).onclick = () => save($("canvas", f), `meme-${i + 1}.jpg`);
      }));
  }
}
function write(g) {
  const m = S.mine, label = `Ronda ${S.round} de ${S.rounds}`;
  if (!m || m.done || sent === m?.id) {
    show("w8" + g + !!m, `${head(label)}<h2>${m ? "Hecho. Faltan los que no tienen el tic." : "Entras en la próxima ronda. Mientras, prepárate para votar."}</h2><ul class="names" id="ps"></ul>`);
    return put("#ps", names(true));
  }
  if (draft.id !== m.id) draft = { id: m.id, top: "", bottom: "" };
  const cur = () => ({ edit: true, url: m.url, band: m.band, top: draft.top, bottom: draft.bottom });
  show("wr" + S.game + "." + S.round + m.url, `${head(label)}<div class="photo"><canvas role="img" aria-label="Tu foto con el texto que escribes"></canvas></div>
    <form class="stack">${m.band
      ? '<div><label for="top">Tu texto, en la franja blanca<span class="cnt" id="c-top"></span></label><textarea id="top" rows="1" maxlength="120"></textarea></div>'
      : '<div><label for="top">Texto 1, arriba<span class="cnt" id="c-top"></span></label><textarea id="top" rows="1" maxlength="120"></textarea></div><div><label for="bottom">Texto 2, abajo<span class="cnt" id="c-bottom"></span></label><textarea id="bottom" rows="1" maxlength="120"></textarea></div>'}
    <button class="btn">Enviar mi meme</button></form><button class="plain" id="rr" ${m.rerolls ? "" : "disabled"}>${m.rerolls ? `Cambiar de foto (${m.rerolls === 1 ? "queda 1" : "quedan 2"})` : "Ya no te quedan cambios de foto"}</button>`,
    () => {
      const cv = $("canvas"); paint(cv, cur());
      for (const k of ["top", "bottom"]) { const i = $("#" + k); if (i) { const n = () => { $("#c-" + k).textContent = `${i.value.length}/120`; i.style.height = "auto"; i.style.height = i.scrollHeight + 4 + "px"; }; i.value = draft[k]; n(); i.oninput = () => { draft[k] = i.value; n(); paint(cv, cur()); }; } }
      if (m.band) draft.bottom = "";
      $("form").onsubmit = (e) => { e.preventDefault(); if (!(draft.top + draft.bottom).trim()) return toast("Escribe algo antes de enviarlo."); send(); };
      $("#rr").onclick = () => act("meme_reroll", {});
    });
}
async function send() {
  const id = draft.id; if (sent === id) return; sent = id;
  try { await rpc("meme_save", { p_token: token, p_entry: id, p_top: draft.top.trim(), p_bottom: draft.bottom.trim() }); }
  catch (e) { sent = ""; toast(e.message); }
  poll();
}
function vote() {
  const v = S.vote;
  show("v" + v.id, `${head(`Meme ${v.n} de ${v.total}`)}<div class="photo"><canvas role="img" aria-label="${alt(v)}"></canvas></div>
    ${v.own ? "<h2>Este es tuyo. Pon cara de póker.</h2>" : `<div class="votes">${[[0, "😐", "Ni fu ni fa"], [100, "🙂", "Tiene gracia"], [200, "😂", "Me meo"]].map(([n, e, t]) => `<button data-v="${n}" aria-pressed="false"><b>${e}</b>${t}</button>`).join("")}</div>`}
    <p class="note" id="vc"></p>`,
    () => {
      paint($("canvas"), v);
      document.querySelectorAll("[data-v]").forEach((b) => b.onclick = () => { mark(b.dataset.v); act("meme_vote", { p_entry: v.id, p_value: +b.dataset.v }); });
    });
  if (v.my != null) mark(v.my);
  put("#vc", v.votes === 1 ? "1 voto" : `${v.votes} votos`);
}
const mark = (n) => document.querySelectorAll("[data-v]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.v === +n)));
setInterval(() => {
  const el = $("#time"); if (!el || !S || !token) return;
  const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  el.textContent = left; el.classList.toggle("low", left <= 10);
  // Se acaba el tiempo: se envía lo que haya escrito
  if (!left && S.phase === "write" && S.mine && !S.mine.done && sent !== S.mine.id && draft.id === S.mine.id) send();
}, 250);
document.addEventListener("visibilitychange", () => { if (!document.hidden && token) poll(); });
async function share() {
  const url = location.origin + location.pathname + "#" + S.code;
  if (navigator.share) { try { await navigator.share({ title: "El Álbum de la Vergüenza", text: "Entra a la partida:", url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url); toast("Enlace copiado."); } catch { toast(url); }
}

// ---------- Álbum: subir fotos y crear sala ----------
let A = null;
const opt = { rounds: 3, secs: 60 };
async function albumView(key) {
  stop(); $app.innerHTML = '<p class="wait">Abriendo el álbum…</p>';
  try { A = { key, ...(await fn({ action: "album", key })) }; } catch (e) { toast(e.message); return home(); }
  if (location.hash !== "#album=" + key) return;
  store.set("key", key);
  const seg = (k, vals, txt) => `<div class="seg" data-k="${k}">${vals.map((v) => `<button type="button" data-o="${v}" aria-pressed="${opt[k] === v}">${v}${txt}</button>`).join("")}</div>`;
  $app.innerHTML = `${TITLE}<h2>${esc(A.name)}</h2><p class="note" id="cnt"></p>
    <button class="btn blue" id="up">Subir fotos</button><input id="f" type="file" accept="image/*" multiple hidden>
    <form class="stack"><div><label for="n">Tu nombre en la partida</label><input id="n" type="text" maxlength="16" autocomplete="off" value="${esc(store.get("name"))}"></div>
    <div><span class="lab">Rondas</span>${seg("rounds", [2, 3, 5], "")}</div><div><span class="lab">Tiempo para escribir</span>${seg("secs", [60, 90, 120], " s")}</div>
    <button class="btn" id="go">Crear sala</button></form>
    <p class="note"><b>Franja:</b> actívala en los memes que ya llevan texto. Lo nuevo irá en una franja blanca encima, sin tapar nada.</p>
    <div class="grid" id="grid"></div><p class="note">No pases el enlace de esta página: quien lo tenga puede ver, subir y borrar fotos. Para jugar, comparte el de la sala.</p>`;
  $("#up").onclick = () => $("#f").click();
  $("#f").onchange = (e) => { const fs = [...e.target.files]; e.target.value = ""; upload(fs); };
  document.querySelectorAll(".seg button").forEach((b) => b.onclick = () => {
    const s = b.parentNode; opt[s.dataset.k] = +b.dataset.o; s.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  });
  $("form").onsubmit = async (e) => {
    e.preventDefault(); const b = $("#go"), name = $("#n").value.trim(); b.disabled = true;
    try { const r = await fn({ action: "create", key, name, ...opt }); store.set("name", name); store.set("t:" + r.code, r.token); location.hash = r.code; }
    catch (err) { toast(err.message); b.disabled = false; }
  };
  $("#grid").onclick = async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const p = A.photos.find((x) => x.id === b.closest(".cell").dataset.id);
    if (b.dataset.a === "band") {
      p.band = !p.band; grid();
      try { await fn({ action: "band", key, id: p.id, band: p.band }); } catch (err) { p.band = !p.band; grid(); toast(err.message); }
    } else if (confirm("¿Quitar esta foto del álbum? No se puede deshacer.")) {
      try { await fn({ action: "delete", key, id: p.id }); A.photos = A.photos.filter((x) => x !== p); grid(); } catch (err) { toast(err.message); }
    }
  };
  grid();
}
function grid() {
  const n = A.photos.length;
  put("#cnt", n ? `${n} ${n === 1 ? "foto" : "fotos"} en el álbum. Con unas 30 no se repiten.` : "Todavía no hay fotos. Sube unas 30: caras raras, siestas y momentos míticos.");
  put("#grid", A.photos.map((p) => `<div class="cell" data-id="${p.id}"><img src="${esc(p.url)}" alt="Foto del álbum" loading="lazy"><div class="acts"><button data-a="band" aria-pressed="${p.band}">Franja</button><button data-a="del">Quitar</button></div></div>`).join(""));
}
async function shrink(file) { // reduce la foto y, de paso, borra la ubicación que guarda el móvil
  const u = URL.createObjectURL(file);
  try {
    const i = new Image(); i.src = u; await i.decode();
    const k = Math.min(1, 1280 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    return await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
  } finally { URL.revokeObjectURL(u); }
}
async function upload(files) {
  const b = $("#up"), al = A; let ok = 0, bad = 0, why = "";
  if (!files.length) return;
  b.disabled = true;
  for (const f of files) {
    b.textContent = `Subiendo ${ok + bad + 1} de ${files.length}`;
    let j; try { j = await shrink(f); } catch { bad++; why = "Este navegador no sabe abrir alguna foto; prueba desde el móvil."; continue; }
    try {
      const d = new FormData(); d.append("key", al.key); d.append("file", j, "foto.jpg");
      al.photos.unshift(await fn(d)); ok++; if (A === al) grid();
    } catch (e) { bad++; why = e.message; }
  }
  b.disabled = false; b.textContent = "Subir fotos";
  toast(bad ? `${ok} subidas, ${bad} no. ${why}` : `${ok} ${ok === 1 ? "foto subida" : "fotos subidas"}.`);
}

function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith("album=")) albumView(h.slice(6));
  else if (/^[a-z0-9]{6}$/i.test(h)) joinView(h.toUpperCase());
  else home();
}
addEventListener("hashchange", route);
route();
