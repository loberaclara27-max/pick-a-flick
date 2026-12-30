// El Álbum de la Vergüenza — fotos y salas. Todo exige la clave secreta del álbum.
import { createClient } from "npm:@supabase/supabase-js@2.47.10";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const BUCKET = "memes";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const must = <T>(r: { data: T; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };
const code6 = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[b % 31]).join("");

async function photos(albumId: string, secs: number) {
  const rows = must(await db.from("meme_photos").select("id,path,band").eq("album_id", albumId).order("created_at", { ascending: false })) ?? [];
  if (!rows.length) return [];
  const signed = must(await db.storage.from(BUCKET).createSignedUrls(rows.map((r) => r.path), secs)) ?? [];
  const by = new Map(signed.map((s) => [s.path, s.signedUrl]));
  return rows.filter((r) => by.get(r.path)).map((r) => ({ id: r.id, band: r.band, url: by.get(r.path)! }));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    // deno-lint-ignore no-explicit-any
    let b: any, file: File | null = null;
    if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      const f = await req.formData();
      b = { action: "upload", key: f.get("key") }; file = f.get("file") as File;
    } else b = await req.json();
    if (typeof b.key !== "string" || b.key.length < 16) return json({ error: "Falta la clave del álbum." }, 403);
    const album = must(await db.from("meme_albums").select("id,name").eq("key", b.key).maybeSingle());
    if (!album) return json({ error: "Este enlace de álbum no es válido." }, 403);

    if (b.action === "album") return json({ name: album.name, photos: await photos(album.id, 6 * 3600) });

    if (b.action === "upload") {
      if (!(file instanceof File) || file.type !== "image/jpeg" || file.size > 4_000_000) return json({ error: "Esa foto no se puede subir." }, 400);
      const { count } = await db.from("meme_photos").select("id", { count: "exact", head: true }).eq("album_id", album.id);
      if ((count ?? 0) >= 400) return json({ error: "El álbum está lleno (400 fotos)." }, 400);
      const path = `${album.id}/${crypto.randomUUID()}.jpg`;
      must(await db.storage.from(BUCKET).upload(path, file, { contentType: "image/jpeg", cacheControl: "86400" }));
      const row = must(await db.from("meme_photos").insert({ album_id: album.id, path }).select("id,band").single())!;
      const s = must(await db.storage.from(BUCKET).createSignedUrl(path, 6 * 3600))!;
      return json({ id: row.id, band: row.band, url: s.signedUrl });
    }
    if (b.action === "band") {
      must(await db.from("meme_photos").update({ band: !!b.band }).eq("id", b.id).eq("album_id", album.id));
      return json({ ok: true });
    }
    if (b.action === "delete") {
      const row = must(await db.from("meme_photos").select("path").eq("id", b.id).eq("album_id", album.id).maybeSingle());
      if (row) {
        must(await db.storage.from(BUCKET).remove([row.path]));
        must(await db.from("meme_photos").delete().eq("id", b.id).eq("album_id", album.id));
      }
      return json({ ok: true });
    }
    if (b.action === "create") {
      const name = String(b.name ?? "").trim().slice(0, 16);
      if (!name) return json({ error: "Escribe tu nombre para crear la sala." }, 400);
      const ph = await photos(album.id, 24 * 3600);
      if (ph.length < 3) return json({ error: "Sube al menos 3 fotos antes de crear la sala." }, 400);
      await db.from("meme_rooms").delete().eq("album_id", album.id).lt("created_at", new Date(Date.now() - 2 * 864e5).toISOString());
      const rounds = [2, 3, 5].includes(b.rounds) ? b.rounds : 3, secs = [60, 90, 120].includes(b.secs) ? b.secs : 60;
      const room = must(await db.from("meme_rooms").insert({ code: code6(), album_id: album.id, rounds, secs }).select("id,code").single())!;
      must(await db.from("meme_room_photos").insert(ph.map((p) => ({ room_id: room.id, photo_id: p.id, url: p.url, band: p.band }))));
      const me = must(await db.from("meme_players").insert({ room_id: room.id, name, is_host: true }).select("token").single())!;
      return json({ code: room.code, token: me.token });
    }
    return json({ error: "Acción desconocida." }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "Algo ha fallado en el servidor. Prueba otra vez." }, 500);
  }
});
