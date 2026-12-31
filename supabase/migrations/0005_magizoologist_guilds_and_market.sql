-- MAGIZOOLOGIST — Documento Maestro v1.0 (§11 y §14.3): Gremios y Mercado Público
-- Gremios: máx. 30 jugadores, 4 rangos (lider, oficial, veterano, miembro), sin guerras competitivas.
-- Mercado: comisiones variables por categoría, importe neto visible, compras atómicas idempotentes.

-- 1. GREMIOS
create table if not exists public.guilds (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 3 and 40),
  description text not null default '',
  leader_id uuid not null references public.profiles(id) on delete restrict,
  max_members integer not null default 30 check (max_members = 30),
  level integer not null default 1 check (level >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_guilds_leader on public.guilds(leader_id);
alter table public.guilds enable row level security;

create policy "guilds_select_authenticated"
  on public.guilds for select
  to authenticated
  using (true);

-- 2. MIEMBROS DE GREMIO
create table if not exists public.guild_members (
  guild_id uuid not null references public.guilds(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'miembro' check (role in ('lider', 'oficial', 'veterano', 'miembro')),
  joined_at timestamptz not null default now(),
  primary key (guild_id, player_id),
  unique (player_id)
);

create index if not exists idx_guild_members_guild on public.guild_members(guild_id);
alter table public.guild_members enable row level security;

create policy "guild_members_select_authenticated"
  on public.guild_members for select
  to authenticated
  using (true);

-- 3. MERCADO PÚBLICO (objetos y materiales intercambiables; excluye huevos/eventos exclusivos)
create table if not exists public.market_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  item_id text not null,
  category text not null default 'material' check (category in ('material', 'consumible', 'equipable')),
  quality text not null default 'normal' check (quality in ('normal', 'buena', 'excelente')),
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price > 0),
  commission_rate numeric(5,4) not null default 0.0500 check (commission_rate between 0 and 0.30),
  status text not null default 'activa' check (status in ('activa', 'agotada', 'caducada', 'retirada')),
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_market_listings_status on public.market_listings(status, expires_at);
create index if not exists idx_market_listings_seller on public.market_listings(seller_id);
alter table public.market_listings enable row level security;

create policy "market_listings_select_authenticated"
  on public.market_listings for select
  to authenticated
  using (status = 'activa' or seller_id = (select auth.uid()));

-- 4. RPC: CREAR GREMIO (1 gremio por jugador)
create or replace function public.create_guild(p_name text, p_description text default '')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_name text := trim(coalesce(p_name, ''));
  v_guild_id uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;
  if char_length(v_clean_name) < 3 or char_length(v_clean_name) > 40 then
    raise exception 'El nombre del gremio debe tener entre 3 y 40 caracteres';
  end if;
  if exists (select 1 from public.guild_members where player_id = v_uid) then
    raise exception 'Ya perteneces a un gremio';
  end if;

  insert into public.guilds (name, description, leader_id, max_members, level)
  values (v_clean_name, trim(coalesce(p_description, '')), v_uid, 30, 1)
  returning id into v_guild_id;

  insert into public.guild_members (guild_id, player_id, role)
  values (v_guild_id, v_uid, 'lider');

  return jsonb_build_object('ok', true, 'guild_id', v_guild_id);
end;
$$;

revoke execute on function public.create_guild(text, text) from public;
revoke execute on function public.create_guild(text, text) from anon;
grant execute on function public.create_guild(text, text) to authenticated;

-- 5. RPC: UNIRSE A UN GREMIO (máx. 30 jugadores)
create or replace function public.join_guild(p_guild_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_guild public.guilds%rowtype;
  v_count integer;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;
  if exists (select 1 from public.guild_members where player_id = v_uid) then
    raise exception 'Ya perteneces a un gremio';
  end if;

  select * into v_guild from public.guilds where id = p_guild_id for update;
  if not found then
    raise exception 'Gremio no encontrado';
  end if;

  select count(*) into v_count from public.guild_members where guild_id = p_guild_id;
  if v_count >= v_guild.max_members then
    raise exception 'El gremio ha alcanzado el máximo de 30 jugadores';
  end if;

  insert into public.guild_members (guild_id, player_id, role)
  values (p_guild_id, v_uid, 'miembro');

  return jsonb_build_object('ok', true, 'guild_id', p_guild_id);
end;
$$;

revoke execute on function public.join_guild(uuid) from public;
revoke execute on function public.join_guild(uuid) from anon;
grant execute on function public.join_guild(uuid) to authenticated;

-- 6. RPC: SALIR DE UN GREMIO (si el líder sale y no hay más miembros, elimina el gremio)
create or replace function public.leave_guild(p_guild_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_member public.guild_members%rowtype;
  v_next_leader uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_member
  from public.guild_members
  where guild_id = p_guild_id and player_id = v_uid
  for update;

  if not found then
    raise exception 'No perteneces a este gremio';
  end if;

  delete from public.guild_members where guild_id = p_guild_id and player_id = v_uid;

  if v_member.role = 'lider' then
    select player_id into v_next_leader
    from public.guild_members
    where guild_id = p_guild_id
    order by
      case role when 'oficial' then 1 when 'veterano' then 2 else 3 end,
      joined_at asc
    limit 1;

    if v_next_leader is null then
      delete from public.guilds where id = p_guild_id;
      return jsonb_build_object('ok', true, 'action', 'disuelto');
    else
      update public.guild_members set role = 'lider' where guild_id = p_guild_id and player_id = v_next_leader;
      update public.guilds set leader_id = v_next_leader, updated_at = now() where id = p_guild_id;
      return jsonb_build_object('ok', true, 'action', 'transferido');
    end if;
  end if;

  return jsonb_build_object('ok', true, 'action', 'abandonado');
end;
$$;

revoke execute on function public.leave_guild(uuid) from public;
revoke execute on function public.leave_guild(uuid) from anon;
grant execute on function public.leave_guild(uuid) to authenticated;

-- 7. RPC: PUBLICAR OBJETO EN EL MERCADO (comisión por categoría, excluye exclusivos)
create or replace function public.create_market_listing(
  p_item_id text,
  p_category text,
  p_quality text,
  p_quantity integer,
  p_unit_price integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rate numeric(5,4);
  v_listing_id uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;
  if p_item_id like 'esp-%' or p_item_id like 'egg-%' then
    raise exception 'Los objetos exclusivos o de eventos no pueden comercializarse';
  end if;
  if p_quantity <= 0 or p_unit_price <= 0 then
    raise exception 'Cantidad y precio deben ser mayores que cero';
  end if;

  v_rate := case p_category
    when 'equipable' then 0.0800
    when 'consumible' then 0.0600
    else 0.0500
  end;

  insert into public.market_listings (
    seller_id, item_id, category, quality, quantity, unit_price, commission_rate, status
  )
  values (
    v_uid, p_item_id, p_category, p_quality, p_quantity, p_unit_price, v_rate, 'activa'
  )
  returning id into v_listing_id;

  return jsonb_build_object(
    'ok', true,
    'listing_id', v_listing_id,
    'commission_rate', v_rate,
    'net_unit_amount', floor(p_unit_price * (1 - v_rate))
  );
end;
$$;

revoke execute on function public.create_market_listing(text, text, text, integer, integer) from public;
revoke execute on function public.create_market_listing(text, text, text, integer, integer) from anon;
grant execute on function public.create_market_listing(text, text, text, integer, integer) to authenticated;

-- 8. RPC: RETIRAR PUBLICACIÓN PROPIA
create or replace function public.cancel_market_listing(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_listing public.market_listings%rowtype;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_listing from public.market_listings where id = p_listing_id for update;
  if not found or v_listing.seller_id <> v_uid then
    raise exception 'Publicación no encontrada o no autorizada';
  end if;
  if v_listing.status <> 'activa' then
    raise exception 'La publicación ya no está activa';
  end if;

  update public.market_listings set status = 'retirada', updated_at = now() where id = p_listing_id;
  return jsonb_build_object('ok', true, 'status', 'retirada');
end;
$$;

revoke execute on function public.cancel_market_listing(uuid) from public;
revoke execute on function public.cancel_market_listing(uuid) from anon;
grant execute on function public.cancel_market_listing(uuid) to authenticated;
