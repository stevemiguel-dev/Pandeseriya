create table player_profiles (id uuid primary key default gen_random_uuid(), revision int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table auth_identities (auth_user_id uuid primary key references auth.users on delete cascade,
  player_id uuid not null references player_profiles on delete cascade);
create index on auth_identities (player_id);
create table user_roles (player_id uuid references player_profiles on delete cascade, role text check (role in ('admin')), primary key (player_id, role));
create table player_settings (player_id uuid primary key references player_profiles on delete cascade, settings jsonb not null);
create table bakeries (player_id uuid primary key references player_profiles on delete cascade, stage int not null check (stage between 0 and 2), paint text not null);
create table bakery_furniture (player_id uuid references player_profiles on delete cascade, place text check (place in ('kubo','furniture')), uid text,
  item_id text not null, x numeric not null, z numeric not null, r int not null, placed boolean not null, primary key (player_id, place, uid));
create table player_inventory (player_id uuid references player_profiles on delete cascade, kind text check (kind in ('pantry','bread')), item_id text,
  qty int not null check (qty >= 0), primary key (player_id, kind, item_id));
create table player_currency (player_id uuid primary key references player_profiles on delete cascade, money numeric not null check (money >= 0));
create table player_progression (player_id uuid primary key references player_profiles on delete cascade, xp numeric not null, served int not null, day int not null,
  state jsonb not null); -- smaller, evolving things: ovens, look, friends, chapters...
create table player_masteries (player_id uuid references player_profiles on delete cascade, discipline text, xp numeric not null, primary key (player_id, discipline));

create function current_player() returns uuid language sql stable security definer set search_path = public, pg_temp as
$$ select player_id from auth_identities where auth_user_id = auth.uid() $$;

-- Players may READ their own rows. There are no write policies: writes go through save_game().
do $$ declare t text; begin
  foreach t in array array['player_profiles','auth_identities','user_roles','player_settings','bakeries','bakery_furniture','player_inventory','player_currency','player_progression','player_masteries'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select on %I to authenticated', t);
    execute format('create policy own_read on %I for select to authenticated using (%I = current_player())', t, case t when 'player_profiles' then 'id' else 'player_id' end);
  end loop;
end $$;

create function load_game() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare p uuid; rev int; s jsonb;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  p := current_player();
  if p is null then
    insert into player_profiles default values returning id into p;
    insert into auth_identities values (auth.uid(), p);
  end if;
  select revision into rev from player_profiles where id = p;
  select g.state || jsonb_build_object('money', c.money, 'xp', g.xp, 'served', g.served, 'day', g.day, 'stage', b.stage, 'paint', b.paint,
    'settings', t.settings,
    'pantry', coalesce((select jsonb_object_agg(item_id, qty) from player_inventory where player_id = p and kind = 'pantry'), '{}'),
    'bread', coalesce((select jsonb_object_agg(item_id, qty) from player_inventory where player_id = p and kind = 'bread'), '{}'),
    'kubo', coalesce((select jsonb_agg(jsonb_build_object('uid', uid, 'id', item_id, 'x', x, 'z', z, 'r', r, 'placed', placed)) from bakery_furniture where player_id = p and place = 'kubo'), '[]'),
    'furniture', coalesce((select jsonb_agg(jsonb_build_object('uid', uid::int, 'id', item_id, 'x', x, 'z', z, 'r', r, 'placed', placed) order by uid::int) from bakery_furniture where player_id = p and place = 'furniture'), '[]'))
    || jsonb_build_object('mastery', coalesce(g.state->'mastery', '{}') || jsonb_build_object('xp', coalesce((select jsonb_object_agg(discipline, xp) from player_masteries where player_id = p), '{}')))
  into s from player_progression g join player_currency c using (player_id) join bakeries b using (player_id) join player_settings t using (player_id)
  where g.player_id = p;
  return jsonb_build_object('player', p, 'revision', rev, 'save', s);
end $$;

create function save_game(s jsonb, expected int) returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare p uuid := current_player(); rev int; place_name text;
begin
  if p is null then raise exception 'not signed in'; end if;
  if pg_column_size(s) > 100000 then raise exception 'save too large'; end if;
  update player_profiles set revision = revision + 1, updated_at = now() where id = p and revision = expected returning revision into rev;
  if rev is null then raise exception 'save_conflict'; end if;
  insert into player_currency values (p, (s->>'money')::numeric) on conflict (player_id) do update set money = excluded.money;
  insert into bakeries values (p, (s->>'stage')::int, s->>'paint') on conflict (player_id) do update set stage = excluded.stage, paint = excluded.paint;
  insert into player_settings values (p, s->'settings') on conflict (player_id) do update set settings = excluded.settings;
  insert into player_progression values (p, (s->>'xp')::numeric, (s->>'served')::int, (s->>'day')::int,
    s - array['money','stage','paint','settings','xp','served','day','pantry','bread','kubo','furniture'])
    on conflict (player_id) do update set xp = excluded.xp, served = excluded.served, day = excluded.day, state = excluded.state;
  delete from player_inventory where player_id = p;
  insert into player_inventory select p, k, key, value::int from unnest(array['pantry','bread']) k, jsonb_each_text(s->k);
  delete from player_masteries where player_id = p;
  insert into player_masteries select p, key, value::numeric from jsonb_each_text(s->'mastery'->'xp');
  delete from bakery_furniture where player_id = p;
  foreach place_name in array array['kubo','furniture'] loop
    insert into bakery_furniture select p, place_name, i->>'uid', i->>'id', (i->>'x')::numeric, (i->>'z')::numeric, (i->>'r')::int, (i->>'placed')::boolean
      from jsonb_array_elements(s->place_name) i;
  end loop;
  return rev;
end $$;
revoke execute on function load_game(), save_game(jsonb, int), current_player() from public, anon;
grant execute on function load_game(), save_game(jsonb, int), current_player() to authenticated;
