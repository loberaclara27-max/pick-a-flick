-- El Álbum de la Vergüenza: tablas cerradas (RLS sin políticas); todo pasa por las funciones de abajo o por la función "memes".
create table public.meme_albums(
  id uuid primary key default gen_random_uuid(), key text not null unique, name text not null, created_at timestamptz not null default now());
create table public.meme_photos(
  id uuid primary key default gen_random_uuid(), album_id uuid not null references public.meme_albums on delete cascade,
  path text not null, band boolean not null default false, created_at timestamptz not null default now());
create table public.meme_rooms(
  id uuid primary key default gen_random_uuid(), code text not null unique, album_id uuid not null references public.meme_albums on delete cascade,
  phase text not null default 'lobby' check (phase in ('lobby','write','vote','results','final')),
  game int not null default 1, round int not null default 0, rounds int not null default 3 check (rounds between 1 and 10),
  secs int not null default 60 check (secs between 30 and 180), current int not null default 0, deadline timestamptz,
  created_at timestamptz not null default now());
create table public.meme_room_photos(
  room_id uuid not null references public.meme_rooms on delete cascade, photo_id uuid not null, url text not null,
  band boolean not null, used int not null default 0, primary key(room_id, photo_id));
create table public.meme_players(
  id uuid primary key default gen_random_uuid(), room_id uuid not null references public.meme_rooms on delete cascade,
  token uuid not null unique default gen_random_uuid(), name text not null, is_host boolean not null default false,
  seen timestamptz not null default now(), joined_at timestamptz not null default now());
create table public.meme_entries(
  id uuid primary key default gen_random_uuid(), room_id uuid not null references public.meme_rooms on delete cascade,
  game int not null, round int not null, player_id uuid not null references public.meme_players on delete cascade,
  url text not null, band boolean not null, top text not null default '', bottom text not null default '',
  rerolls int not null default 2, done boolean not null default false, ord int, unique(player_id, game, round));
create table public.meme_votes(
  entry_id uuid not null references public.meme_entries on delete cascade,
  player_id uuid not null references public.meme_players on delete cascade,
  value int not null check (value in (0,100,200)), primary key(entry_id, player_id));
create index on public.meme_photos(album_id);
create index on public.meme_rooms(album_id);
create index on public.meme_players(room_id);
create index on public.meme_entries(room_id, game, round);
create index on public.meme_votes(player_id);

alter table public.meme_albums enable row level security;
alter table public.meme_photos enable row level security;
alter table public.meme_rooms enable row level security;
alter table public.meme_room_photos enable row level security;
alter table public.meme_players enable row level security;
alter table public.meme_entries enable row level security;
alter table public.meme_votes enable row level security;
revoke all on public.meme_albums, public.meme_photos, public.meme_rooms, public.meme_room_photos,
  public.meme_players, public.meme_entries, public.meme_votes from anon, authenticated;

-- Reparte una foto a cada jugador conectado, primero las que menos han salido
create function public.meme_deal(rid uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.meme_rooms; p record; f record;
begin
  select * into r from public.meme_rooms where id = rid;
  for p in select id from public.meme_players where room_id = rid and seen > now() - interval '60 seconds' loop
    select * into f from public.meme_room_photos where room_id = rid order by used, random() limit 1;
    insert into public.meme_entries(room_id, game, round, player_id, url, band) values (rid, r.game, r.round, p.id, f.url, f.band);
    update public.meme_room_photos set used = used + 1 where room_id = rid and photo_id = f.photo_id;
  end loop;
end $$;

-- Avanza la partida cuando toca (todos han acabado o se ha agotado el tiempo)
create function public.meme_tick(rid uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.meme_rooms; e public.meme_entries; n int;
begin
  select * into r from public.meme_rooms where id = rid for update;
  if r.phase = 'write' then
    if now() > r.deadline + interval '4 seconds' or not exists (
      select 1 from public.meme_entries x join public.meme_players p on p.id = x.player_id
      where x.room_id = rid and x.game = r.game and x.round = r.round and not x.done and p.seen > now() - interval '25 seconds') then
      update public.meme_entries t set ord = s.rn from (
        select id, row_number() over (order by random()) rn from public.meme_entries
        where room_id = rid and game = r.game and round = r.round and (top <> '' or bottom <> '')) s where t.id = s.id;
      get diagnostics n = row_count;
      if n = 0 then update public.meme_rooms set phase = 'results', deadline = null where id = rid;
      else update public.meme_rooms set phase = 'vote', current = 1, deadline = now() + interval '20 seconds' where id = rid; end if;
    end if;
  elsif r.phase = 'vote' then
    select * into e from public.meme_entries where room_id = rid and game = r.game and round = r.round and ord = r.current;
    if e.id is null or now() > r.deadline or (exists (select 1 from public.meme_votes where entry_id = e.id) and not exists (
      select 1 from public.meme_players p where p.room_id = rid and p.id <> e.player_id and p.seen > now() - interval '25 seconds'
      and not exists (select 1 from public.meme_votes v where v.entry_id = e.id and v.player_id = p.id))) then
      select count(*) into n from public.meme_entries where room_id = rid and game = r.game and round = r.round and ord is not null;
      if r.current >= n then update public.meme_rooms set phase = 'results', deadline = null where id = rid;
      else update public.meme_rooms set current = r.current + 1, deadline = now() + interval '20 seconds' where id = rid; end if;
    end if;
  end if;
end $$;

create function public.meme_join(p_code text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.meme_rooms; p public.meme_players; nm text := left(btrim(coalesce(p_name,'')), 16);
begin
  select * into r from public.meme_rooms where code = upper(btrim(p_code)) and created_at > now() - interval '20 hours' for update;
  if r.id is null then return jsonb_build_object('error', 'Esa sala no existe o ya ha caducado.'); end if;
  if nm = '' then return jsonb_build_object('error', 'Escribe tu nombre para entrar.'); end if;
  if (select count(*) from public.meme_players where room_id = r.id) >= 20 then return jsonb_build_object('error', 'La sala está llena: caben 20.'); end if;
  if exists (select 1 from public.meme_players where room_id = r.id and lower(name) = lower(nm)) then
    return jsonb_build_object('error', 'Ya hay alguien con ese nombre. Prueba con un mote.'); end if;
  insert into public.meme_players(room_id, name) values (r.id, nm) returning * into p;
  return jsonb_build_object('token', p.token, 'code', r.code);
end $$;

create function public.meme_state(p_token uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.meme_players; r public.meme_rooms; e public.meme_entries; lead boolean; out jsonb;
begin
  update public.meme_players set seen = now() where token = p_token returning * into me;
  if me.id is null then return jsonb_build_object('error', 'gone'); end if;
  perform public.meme_tick(me.room_id);
  select * into r from public.meme_rooms where id = me.room_id;
  lead := me.is_host or not exists (select 1 from public.meme_players where room_id = r.id and is_host and seen > now() - interval '25 seconds');
  out := jsonb_build_object('phase', r.phase, 'code', r.code, 'game', r.game, 'round', r.round, 'rounds', r.rounds, 'secs', r.secs,
    'left', greatest(0, extract(epoch from (r.deadline - now())) * 1000)::int, 'me', me.id, 'lead', lead,
    'players', (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'host', p.is_host, 'on', p.seen > now() - interval '25 seconds',
        'done', coalesce((select x.done from public.meme_entries x where x.player_id = p.id and x.game = r.game and x.round = r.round), false),
        'score', case when r.phase in ('results','final') then coalesce((select sum(v.value) from public.meme_votes v join public.meme_entries x on x.id = v.entry_id
            where x.player_id = p.id and x.game = r.game), 0) else 0 end) order by p.joined_at)
      from public.meme_players p where p.room_id = r.id));
  if r.phase = 'write' then
    select * into e from public.meme_entries where player_id = me.id and game = r.game and round = r.round;
    if e.id is not null then out := out || jsonb_build_object('mine', jsonb_build_object('id', e.id, 'url', e.url, 'band', e.band,
      'top', e.top, 'bottom', e.bottom, 'rerolls', e.rerolls, 'done', e.done)); end if;
  elsif r.phase = 'vote' then
    select * into e from public.meme_entries where room_id = r.id and game = r.game and round = r.round and ord = r.current;
    out := out || jsonb_build_object('vote', jsonb_build_object('id', e.id, 'url', e.url, 'band', e.band, 'top', e.top, 'bottom', e.bottom,
      'n', r.current, 'total', (select count(*) from public.meme_entries where room_id = r.id and game = r.game and round = r.round and ord is not null),
      'own', e.player_id = me.id, 'my', (select value from public.meme_votes where entry_id = e.id and player_id = me.id),
      'votes', (select count(*) from public.meme_votes where entry_id = e.id)));
  elsif r.phase in ('results','final') then
    out := out || jsonb_build_object('memes', coalesce((select jsonb_agg(to_jsonb(m) order by m.points desc, m.id) from (
      select x.id, x.url, x.band, x.top, x.bottom, x.round, p.name as author,
        coalesce((select sum(value) from public.meme_votes where entry_id = x.id), 0) as points
      from public.meme_entries x join public.meme_players p on p.id = x.player_id
      where x.room_id = r.id and x.game = r.game and x.ord is not null and (r.phase = 'final' or x.round = r.round)) m), '[]'::jsonb));
  end if;
  return out;
end $$;

create function public.meme_save(p_token uuid, p_entry uuid, p_top text, p_bottom text) returns void language plpgsql security definer set search_path = '' as $$
declare me public.meme_players;
begin
  select * into me from public.meme_players where token = p_token;
  update public.meme_entries e set top = left(btrim(coalesce(p_top,'')), 120), bottom = left(btrim(coalesce(p_bottom,'')), 120), done = true
  from public.meme_rooms r where e.id = p_entry and e.player_id = me.id and not e.done and r.id = e.room_id
    and r.phase = 'write' and r.round = e.round and r.game = e.game;
end $$;

create function public.meme_reroll(p_token uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me public.meme_players; r public.meme_rooms; e public.meme_entries; f record;
begin
  select * into me from public.meme_players where token = p_token;
  select * into r from public.meme_rooms where id = me.room_id for update;
  if r.phase is distinct from 'write' then return; end if;
  select * into e from public.meme_entries where player_id = me.id and game = r.game and round = r.round;
  if e.id is null or e.done or e.rerolls < 1 then return; end if;
  select * into f from public.meme_room_photos where room_id = r.id and url <> e.url order by used, random() limit 1;
  if f.photo_id is null then return; end if;
  update public.meme_room_photos set used = used + 1 where room_id = r.id and photo_id = f.photo_id;
  update public.meme_entries set url = f.url, band = f.band, rerolls = rerolls - 1 where id = e.id;
end $$;

create function public.meme_vote(p_token uuid, p_entry uuid, p_value int) returns void language plpgsql security definer set search_path = '' as $$
declare me public.meme_players;
begin
  if p_value is null or p_value not in (0,100,200) then return; end if;
  select * into me from public.meme_players where token = p_token;
  insert into public.meme_votes(entry_id, player_id, value)
  select e.id, me.id, p_value from public.meme_entries e join public.meme_rooms r on r.id = e.room_id
  where e.id = p_entry and r.id = me.room_id and r.phase = 'vote' and r.game = e.game and r.round = e.round and r.current = e.ord and e.player_id <> me.id
  on conflict (entry_id, player_id) do update set value = excluded.value;
end $$;

-- Empezar, siguiente ronda y otra partida. p_phase/p_round evitan dobles toques.
create function public.meme_next(p_token uuid, p_phase text, p_round int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.meme_players; r public.meme_rooms;
begin
  select * into me from public.meme_players where token = p_token;
  select * into r from public.meme_rooms where id = me.room_id for update;
  if r.id is null or r.phase <> p_phase or r.round <> p_round then return '{}'::jsonb; end if;
  if not me.is_host and exists (select 1 from public.meme_players where room_id = r.id and is_host and seen > now() - interval '25 seconds') then
    return jsonb_build_object('error', 'Eso lo decide quien ha creado la sala.'); end if;
  if r.phase = 'lobby' or (r.phase = 'results' and r.round < r.rounds) then
    if (select count(*) from public.meme_players where room_id = r.id and seen > now() - interval '60 seconds') < 2 then
      return jsonb_build_object('error', 'Hacen falta al menos 2 jugadores conectados.'); end if;
    update public.meme_rooms set phase = 'write', round = r.round + 1, current = 0, deadline = now() + make_interval(secs => r.secs) where id = r.id;
    perform public.meme_deal(r.id);
  elsif r.phase = 'results' then update public.meme_rooms set phase = 'final' where id = r.id;
  elsif r.phase = 'final' then update public.meme_rooms set phase = 'lobby', game = r.game + 1, round = 0 where id = r.id;
  end if;
  return '{}'::jsonb;
end $$;

revoke execute on function public.meme_deal(uuid), public.meme_tick(uuid) from public, anon, authenticated;
revoke execute on function public.meme_join(text,text), public.meme_state(uuid), public.meme_save(uuid,uuid,text,text),
  public.meme_reroll(uuid), public.meme_vote(uuid,uuid,int), public.meme_next(uuid,text,int) from public, authenticated;
grant execute on function public.meme_join(text,text), public.meme_state(uuid), public.meme_save(uuid,uuid,text,text),
  public.meme_reroll(uuid), public.meme_vote(uuid,uuid,int), public.meme_next(uuid,text,int) to anon;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memes', 'memes', false, 4000000, array['image/jpeg']);
