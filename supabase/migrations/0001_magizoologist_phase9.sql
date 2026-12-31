-- MAGIZOOLOGIST — Fase 9: Esquema Backend, Seguridad RLS y RPCs Atómicas (Supabase / PostgreSQL)
-- Ejecutar en un proyecto Supabase nuevo con Auth habilitado.
--
-- Principios de seguridad aplicados:
-- 1. RLS habilitado en TODAS las tablas expuestas en `public`.
-- 2. Nunca se usa `auth.role()` (deprecado); siempre `TO authenticated` + predicados con `(select auth.uid())`.
-- 3. Nunca se usa `user_metadata` para decisiones de autorización.
-- 4. Todas las operaciones críticas (intercambios, migración, tiempo de servidor) corren en RPCs transaccionales.
-- 5. Sin columnas de equipamiento en `creatures` (las criaturas nunca equipan objetos).
-- 6. Sin elementos elementales ni roles fijos de combate.

create extension if not exists pgcrypto;

-- 1. PERFILES DE JUGADOR
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 24),
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_key text not null default 'default-ranger',
  sanctuary_name text not null default 'Claro de las Linternas',
  discovery_count integer not null default 0 check (discovery_count >= 0),
  allow_friend_requests boolean not null default true,
  allow_sanctuary_visits boolean not null default true,
  show_online_status boolean not null default true,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own_or_public"
  on public.profiles for select
  to authenticated
  using (
    (select auth.uid()) = id
    or allow_sanctuary_visits = true
  );

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 2. CRIATURAS (sin equipamiento; `base_characteristics` siempre sin multiplicar ×2)
create table if not exists public.creatures (
  id text primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  species_id text not null,
  nickname text,
  level integer not null default 1 check (level between 1 and 100),
  experience integer not null default 0 check (experience >= 0),
  rarity text not null check (rarity in ('comun', 'poco_comun', 'rara', 'epica', 'legendaria', 'secreta')),
  is_variocolor boolean not null default false,
  base_characteristics jsonb not null,
  individual_offsets jsonb not null,
  personality jsonb not null,
  affinity_with_keeper integer not null default 20 check (affinity_with_keeper between 0 and 100),
  assigned_habitat_id text,
  assignment_status text not null default 'disponible' check (assignment_status in ('disponible', 'en_actividad_idle', 'en_expedicion', 'en_descanso')),
  assignment_ref_id text,
  obtained_location text,
  obtained_at timestamptz not null default now(),
  schema_version integer not null default 1,
  updated_at timestamptz not null default now()
);

create index if not exists idx_creatures_owner on public.creatures(owner_id);
alter table public.creatures enable row level security;

create policy "creatures_select_own"
  on public.creatures for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "creatures_insert_own"
  on public.creatures for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "creatures_update_own"
  on public.creatures for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- 3. ESTADO DEL JUGADOR (santuario, inventario/equipamiento exclusivo del jugador, idle, incubación, expediciones)
create table if not exists public.player_module_states (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  module_key text not null check (module_key in ('sanctuary', 'inventory', 'exploration', 'idle', 'incubation', 'expeditions', 'bestiary')),
  payload jsonb not null default '{}'::jsonb,
  schema_version integer not null default 1,
  last_server_check_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, module_key)
);

alter table public.player_module_states enable row level security;

create policy "module_states_own_select"
  on public.player_module_states for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "module_states_own_insert"
  on public.player_module_states for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "module_states_own_update"
  on public.player_module_states for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- 4. AMISTADES (anti-spam con unicidad de par)
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pendiente' check (status in ('pendiente', 'aceptada', 'rechazada', 'cancelada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id),
  unique (requester_id, addressee_id)
);

alter table public.friendships enable row level security;

create policy "friendships_select_involved"
  on public.friendships for select
  to authenticated
  using ((select auth.uid()) = requester_id or (select auth.uid()) = addressee_id);

create policy "friendships_insert_requester"
  on public.friendships for insert
  to authenticated
  with check ((select auth.uid()) = requester_id);

create policy "friendships_update_addressee_respond"
  on public.friendships for update
  to authenticated
  using ((select auth.uid()) = addressee_id and status = 'pendiente')
  with check ((select auth.uid()) = addressee_id and status in ('aceptada', 'rechazada'));

create policy "friendships_update_requester_cancel"
  on public.friendships for update
  to authenticated
  using ((select auth.uid()) = requester_id and status = 'pendiente')
  with check ((select auth.uid()) = requester_id and status = 'cancelada');

create policy "friendships_delete_involved"
  on public.friendships for delete
  to authenticated
  using ((select auth.uid()) = requester_id or (select auth.uid()) = addressee_id);

-- 5. GRUPOS COOPERATIVOS (2–4 jugadores; un jugador no puede pertenecer a dos grupos activos)
create table if not exists public.coop_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 40),
  leader_id uuid not null references public.profiles(id) on delete cascade,
  max_members integer not null default 4 check (max_members between 2 and 4),
  status text not null default 'abierto' check (status in ('abierto', 'en_actividad', 'cerrado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.coop_group_members (
  group_id uuid not null references public.coop_groups(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'integrante' check (role in ('lider', 'integrante')),
  is_active boolean not null default true,
  is_ready boolean not null default false,
  committed_creature_ids jsonb not null default '[]'::jsonb,
  joined_at timestamptz not null default now(),
  primary key (group_id, player_id)
);

-- Un jugador solo puede estar en un grupo cooperativo activo simultáneamente
create unique index if not exists idx_one_active_group_per_player
  on public.coop_group_members(player_id)
  where is_active = true;

alter table public.coop_groups enable row level security;
alter table public.coop_group_members enable row level security;

create policy "coop_groups_select_member"
  on public.coop_groups for select
  to authenticated
  using (
    exists (
      select 1 from public.coop_group_members m
      where m.group_id = id and m.player_id = (select auth.uid()) and m.is_active = true
    )
    or leader_id = (select auth.uid())
  );

create policy "coop_groups_insert_leader"
  on public.coop_groups for insert
  to authenticated
  with check ((select auth.uid()) = leader_id);

create policy "coop_groups_update_leader"
  on public.coop_groups for update
  to authenticated
  using ((select auth.uid()) = leader_id)
  with check ((select auth.uid()) = leader_id);

create policy "coop_members_select_own_or_group"
  on public.coop_group_members for select
  to authenticated
  using (
    player_id = (select auth.uid())
    or exists (
      select 1 from public.coop_group_members m
      where m.group_id = coop_group_members.group_id and m.player_id = (select auth.uid()) and m.is_active = true
    )
  );

-- 6. INTERCAMBIOS ATÓMICOS DE CRIATURAS
create table if not exists public.creature_trades (
  id uuid primary key default gen_random_uuid(),
  proposer_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  proposer_creature_id text not null references public.creatures(id),
  recipient_creature_id text not null references public.creatures(id),
  proposer_confirmed boolean not null default false,
  recipient_confirmed boolean not null default false,
  status text not null default 'propuesto' check (status in ('propuesto', 'aceptado_pendiente_confirmacion', 'completado', 'rechazado', 'cancelado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  check (proposer_id <> recipient_id),
  check (proposer_creature_id <> recipient_creature_id)
);

alter table public.creature_trades enable row level security;

create policy "trades_select_involved"
  on public.creature_trades for select
  to authenticated
  using ((select auth.uid()) = proposer_id or (select auth.uid()) = recipient_id);

-- 7. NOTIFICACIONES INTERNAS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient on public.notifications(recipient_id, is_read);
alter table public.notifications enable row level security;

create policy "notifications_own_select"
  on public.notifications for select
  to authenticated
  using ((select auth.uid()) = recipient_id);

create policy "notifications_own_update"
  on public.notifications for update
  to authenticated
  using ((select auth.uid()) = recipient_id)
  with check ((select auth.uid()) = recipient_id);

-- 8. RPC DE AUTORIDAD TEMPORAL DEL SERVIDOR
create or replace function public.get_server_time()
returns timestamptz
language sql
stable
security invoker
as $$
  select now();
$$;

-- 9. VISTA DE SOLO LECTURA PARA VISITAS A SANTUARIOS DE AMIGOS
create or replace view public.friend_sanctuary_overview
with (security_invoker = true) as
select
  p.id as owner_id,
  p.username,
  p.display_name,
  p.sanctuary_name,
  p.discovery_count,
  p.allow_sanctuary_visits
from public.profiles p
where p.allow_sanctuary_visits = true;

-- 10. RPC ATÓMICA DE INTERCAMBIO DE CRIATURAS (bloqueo ordenado FOR UPDATE + anti-duplicación)
create or replace function public.execute_creature_trade(p_trade_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_trade public.creature_trades%rowtype;
  v_first_id text;
  v_second_id text;
  v_c1 public.creatures%rowtype;
  v_c2 public.creatures%rowtype;
  v_conflict_count integer;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_trade
  from public.creature_trades
  where id = p_trade_id
  for update;

  if not found then
    raise exception 'Intercambio no encontrado';
  end if;

  if v_uid <> v_trade.proposer_id and v_uid <> v_trade.recipient_id then
    raise exception 'No autorizado para ejecutar este intercambio';
  end if;

  if v_trade.status = 'completado' then
    return jsonb_build_object('ok', true, 'already_completed', true);
  end if;

  if v_trade.status <> 'aceptado_pendiente_confirmacion' then
    raise exception 'Estado de intercambio inválido para ejecución';
  end if;

  if not (v_trade.proposer_confirmed and v_trade.recipient_confirmed) then
    raise exception 'Falta la confirmación de ambas partes';
  end if;

  -- Bloquear ambas criaturas SIEMPRE en orden lexicográfico determinístico para evitar deadlocks
  v_first_id := least(v_trade.proposer_creature_id, v_trade.recipient_creature_id);
  v_second_id := greatest(v_trade.proposer_creature_id, v_trade.recipient_creature_id);
  perform 1 from public.creatures where id = v_first_id for update;
  perform 1 from public.creatures where id = v_second_id for update;

  select * into v_c1 from public.creatures where id = v_trade.proposer_creature_id;
  select * into v_c2 from public.creatures where id = v_trade.recipient_creature_id;

  if v_c1.owner_id <> v_trade.proposer_id or v_c2.owner_id <> v_trade.recipient_id then
    raise exception 'La propiedad de alguna criatura cambió';
  end if;

  if v_c1.assignment_status <> 'disponible' or v_c2.assignment_status <> 'disponible' then
    raise exception 'No se pueden intercambiar criaturas ocupadas o reservadas';
  end if;

  -- Impedir que alguna de las criaturas participe en otro intercambio activo pendiente
  select count(*) into v_conflict_count
  from public.creature_trades t
  where t.id <> v_trade.id
    and t.status in ('propuesto', 'aceptado_pendiente_confirmacion')
    and (
      t.proposer_creature_id in (v_c1.id, v_c2.id)
      or t.recipient_creature_id in (v_c1.id, v_c2.id)
    );

  if v_conflict_count > 0 then
    raise exception 'Una de las criaturas ya está comprometida en otro intercambio pendiente';
  end if;

  -- Intercambio atómico de propietarios
  update public.creatures
  set owner_id = v_trade.recipient_id, assigned_habitat_id = null, updated_at = now()
  where id = v_c1.id;

  update public.creatures
  set owner_id = v_trade.proposer_id, assigned_habitat_id = null, updated_at = now()
  where id = v_c2.id;

  update public.creature_trades
  set status = 'completado', completed_at = now(), updated_at = now()
  where id = v_trade.id;

  return jsonb_build_object('ok', true, 'trade_id', v_trade.id);
end;
$$;

revoke execute on function public.execute_creature_trade(uuid) from public;
revoke execute on function public.execute_creature_trade(uuid) from anon;
grant execute on function public.execute_creature_trade(uuid) to authenticated;

-- Restringir la vista de visitas y el tiempo de servidor explícitamente
revoke all on public.friend_sanctuary_overview from anon;
grant select on public.friend_sanctuary_overview to authenticated;
revoke execute on function public.get_server_time() from public;
revoke execute on function public.get_server_time() from anon;
grant execute on function public.get_server_time() to authenticated;
