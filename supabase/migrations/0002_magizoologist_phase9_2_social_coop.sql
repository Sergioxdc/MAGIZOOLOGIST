-- MAGIZOOLOGIST — Fase 9.2: Tablas sociales, grupos cooperativos, mazmorras y RPCs seguras

-- 1. INVITACIONES A GRUPOS COOPERATIVOS
create table if not exists public.coop_invitations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.coop_groups(id) on delete cascade,
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  invitee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pendiente' check (status in ('pendiente', 'aceptada', 'rechazada', 'cancelada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (inviter_id <> invitee_id),
  unique (group_id, invitee_id)
);

create index if not exists idx_coop_invitations_invitee on public.coop_invitations(invitee_id, status);
create index if not exists idx_coop_invitations_inviter on public.coop_invitations(inviter_id);
alter table public.coop_invitations enable row level security;

create policy "coop_invites_select_involved"
  on public.coop_invitations for select
  to authenticated
  using ((select auth.uid()) = inviter_id or (select auth.uid()) = invitee_id);

-- 2. EXPEDICIONES COOPERATIVAS Y MAZMORRAS POR ETAPAS (estado compartido autoritativo)
create table if not exists public.coop_expedition_runs (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.coop_groups(id) on delete cascade,
  expedition_id text not null,
  is_dungeon boolean not null default false,
  status text not null default 'preparando' check (status in ('preparando', 'en_curso', 'completada', 'cancelada')),
  current_stage_index integer not null default 0 check (current_stage_index >= 0),
  stage_decisions jsonb not null default '[]'::jsonb,
  shared_results jsonb not null default '{}'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_coop_runs_group on public.coop_expedition_runs(group_id, status);
alter table public.coop_expedition_runs enable row level security;

create policy "coop_runs_select_group_member"
  on public.coop_expedition_runs for select
  to authenticated
  using (
    exists (
      select 1 from public.coop_group_members m
      where m.group_id = coop_expedition_runs.group_id
        and m.player_id = (select auth.uid())
        and m.is_active = true
    )
  );

-- 3. RECLAMACIONES IDEMPOTENTES POR JUGADOR EN EXPEDICIONES/MAZMORRAS COOPERATIVAS
create table if not exists public.coop_expedition_claims (
  run_id uuid not null references public.coop_expedition_runs(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  reward_summary jsonb not null default '{}'::jsonb,
  primary key (run_id, player_id)
);

create index if not exists idx_coop_claims_player on public.coop_expedition_claims(player_id);
alter table public.coop_expedition_claims enable row level security;

create policy "coop_claims_select_own"
  on public.coop_expedition_claims for select
  to authenticated
  using ((select auth.uid()) = player_id);

-- 4. RPC DE SOLO LECTURA: VISITA A SANTUARIO DE UN AMIGO
create or replace function public.get_friend_sanctuary_snapshot(p_owner_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_is_friend boolean := false;
  v_sanctuary jsonb := null;
  v_creatures jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_profile from public.profiles where id = p_owner_id;
  if not found then
    raise exception 'Jugador no encontrado';
  end if;

  if v_uid <> p_owner_id then
    if not v_profile.allow_sanctuary_visits then
      raise exception 'Este santuario es privado';
    end if;

    select exists(
      select 1 from public.friendships f
      where f.status = 'aceptada'
        and ((f.requester_id = v_uid and f.addressee_id = p_owner_id)
          or (f.requester_id = p_owner_id and f.addressee_id = v_uid))
    ) into v_is_friend;

    if not v_is_friend then
      raise exception 'Solo puedes visitar el santuario de tus amigos';
    end if;
  end if;

  select payload into v_sanctuary
  from public.player_module_states
  where owner_id = p_owner_id and module_key = 'sanctuary';

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'species_id', c.species_id,
    'nickname', c.nickname,
    'level', c.level,
    'rarity', c.rarity,
    'is_variocolor', c.is_variocolor,
    'assigned_habitat_id', c.assigned_habitat_id
  )), '[]'::jsonb)
  into v_creatures
  from public.creatures c
  where c.owner_id = p_owner_id;

  return jsonb_build_object(
    'readonly', true,
    'owner', jsonb_build_object(
      'id', v_profile.id,
      'username', v_profile.username,
      'display_name', v_profile.display_name,
      'sanctuary_name', v_profile.sanctuary_name,
      'discovery_count', v_profile.discovery_count
    ),
    'sanctuary', v_sanctuary,
    'creatures', v_creatures,
    'fetched_at', now()
  );
end;
$$;

revoke execute on function public.get_friend_sanctuary_snapshot(uuid) from public;
revoke execute on function public.get_friend_sanctuary_snapshot(uuid) from anon;
grant execute on function public.get_friend_sanctuary_snapshot(uuid) to authenticated;

-- 5. RPC: CREAR GRUPO COOPERATIVO (verifica que el jugador no esté en otro grupo activo)
create or replace function public.create_coop_group(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_name text := trim(coalesce(p_name, ''));
  v_existing uuid;
  v_group public.coop_groups%rowtype;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;
  if char_length(v_clean_name) < 2 or char_length(v_clean_name) > 40 then
    raise exception 'El nombre del grupo debe tener entre 2 y 40 caracteres';
  end if;

  select group_id into v_existing
  from public.coop_group_members
  where player_id = v_uid and is_active = true;

  if v_existing is not null then
    raise exception 'Ya perteneces a un grupo cooperativo activo';
  end if;

  insert into public.coop_groups (name, leader_id, max_members, status)
  values (v_clean_name, v_uid, 4, 'abierto')
  returning * into v_group;

  insert into public.coop_group_members (group_id, player_id, role, is_active, is_ready)
  values (v_group.id, v_uid, 'lider', true, true);

  return jsonb_build_object('ok', true, 'group_id', v_group.id, 'name', v_group.name);
end;
$$;

revoke execute on function public.create_coop_group(text) from public;
revoke execute on function public.create_coop_group(text) from anon;
grant execute on function public.create_coop_group(text) to authenticated;

-- 6. RPC: INVITAR AMIGO A GRUPO COOPERATIVO
create or replace function public.invite_friend_to_group(p_group_id uuid, p_invitee_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_group public.coop_groups%rowtype;
  v_count integer;
  v_is_friend boolean;
  v_invite_id uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_group from public.coop_groups where id = p_group_id for update;
  if not found or v_group.status <> 'abierto' then
    raise exception 'El grupo no está abierto para invitaciones';
  end if;
  if v_group.leader_id <> v_uid then
    raise exception 'Solo el líder puede invitar integrantes';
  end if;

  select count(*) into v_count
  from public.coop_group_members
  where group_id = p_group_id and is_active = true;
  if v_count >= v_group.max_members then
    raise exception 'El grupo ya alcanzó el máximo de 4 jugadores';
  end if;

  select exists(
    select 1 from public.friendships f
    where f.status = 'aceptada'
      and ((f.requester_id = v_uid and f.addressee_id = p_invitee_id)
        or (f.requester_id = p_invitee_id and f.addressee_id = v_uid))
  ) into v_is_friend;

  if not v_is_friend then
    raise exception 'Solo puedes invitar a amigos aceptados';
  end if;

  insert into public.coop_invitations (group_id, inviter_id, invitee_id, status)
  values (p_group_id, v_uid, p_invitee_id, 'pendiente')
  on conflict (group_id, invitee_id)
  do update set status = 'pendiente', inviter_id = v_uid, updated_at = now()
  returning id into v_invite_id;

  insert into public.notifications (recipient_id, type, title, message)
  values (p_invitee_id, 'invitacion_grupo', 'Invitación a grupo', 'Te han invitado al grupo «' || v_group.name || '».');

  return jsonb_build_object('ok', true, 'invitation_id', v_invite_id);
end;
$$;

revoke execute on function public.invite_friend_to_group(uuid, uuid) from public;
revoke execute on function public.invite_friend_to_group(uuid, uuid) from anon;
grant execute on function public.invite_friend_to_group(uuid, uuid) to authenticated;

-- 7. RPC: RESPONDER INVITACIÓN A GRUPO
create or replace function public.respond_coop_invitation(p_invite_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.coop_invitations%rowtype;
  v_group public.coop_groups%rowtype;
  v_count integer;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_inv from public.coop_invitations where id = p_invite_id for update;
  if not found or v_inv.invitee_id <> v_uid then
    raise exception 'Invitación no encontrada o no autorizada';
  end if;
  if v_inv.status <> 'pendiente' then
    raise exception 'Esta invitación ya fue respondida';
  end if;

  if not p_accept then
    update public.coop_invitations set status = 'rechazada', updated_at = now() where id = p_invite_id;
    return jsonb_build_object('ok', true, 'status', 'rechazada');
  end if;

  select * into v_group from public.coop_groups where id = v_inv.group_id for update;
  if not found or v_group.status <> 'abierto' then
    raise exception 'El grupo ya no está disponible';
  end if;

  select count(*) into v_count
  from public.coop_group_members
  where group_id = v_group.id and is_active = true;
  if v_count >= v_group.max_members then
    raise exception 'El grupo ya está lleno (máximo 4 jugadores)';
  end if;

  if exists (select 1 from public.coop_group_members where player_id = v_uid and is_active = true) then
    raise exception 'Ya perteneces a otro grupo cooperativo activo';
  end if;

  insert into public.coop_group_members (group_id, player_id, role, is_active, is_ready)
  values (v_group.id, v_uid, 'integrante', true, false)
  on conflict (group_id, player_id)
  do update set is_active = true, role = 'integrante', joined_at = now();

  update public.coop_invitations set status = 'aceptada', updated_at = now() where id = p_invite_id;

  insert into public.notifications (recipient_id, type, title, message)
  values (v_group.leader_id, 'invitacion_grupo', 'Nuevo integrante', 'Se ha unido un jugador a «' || v_group.name || '».');

  return jsonb_build_object('ok', true, 'status', 'aceptada', 'group_id', v_group.id);
end;
$$;

revoke execute on function public.respond_coop_invitation(uuid, boolean) from public;
revoke execute on function public.respond_coop_invitation(uuid, boolean) from anon;
grant execute on function public.respond_coop_invitation(uuid, boolean) to authenticated;

-- 8. RPC: ABANDONAR O DISOLVER GRUPO COOPERATIVO
create or replace function public.leave_or_dissolve_coop_group(p_group_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_group public.coop_groups%rowtype;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_group from public.coop_groups where id = p_group_id for update;
  if not found then
    raise exception 'Grupo no encontrado';
  end if;

  if v_group.leader_id = v_uid then
    update public.coop_group_members set is_active = false where group_id = p_group_id;
    update public.coop_groups set status = 'cerrado', updated_at = now() where id = p_group_id;
    return jsonb_build_object('ok', true, 'action', 'disuelto');
  end if;

  update public.coop_group_members
  set is_active = false
  where group_id = p_group_id and player_id = v_uid;

  return jsonb_build_object('ok', true, 'action', 'abandonado');
end;
$$;

revoke execute on function public.leave_or_dissolve_coop_group(uuid) from public;
revoke execute on function public.leave_or_dissolve_coop_group(uuid) from anon;
grant execute on function public.leave_or_dissolve_coop_group(uuid) to authenticated;

-- 9. RPC: NOTIFICACIÓN SEGURA DE AMISTAD
create or replace function public.send_friend_request(p_addressee_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_target public.profiles%rowtype;
  v_existing uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;
  if v_uid = p_addressee_id then
    raise exception 'No puedes enviarte una solicitud a ti mismo';
  end if;

  select * into v_target from public.profiles where id = p_addressee_id;
  if not found or not v_target.allow_friend_requests then
    raise exception 'Este jugador no acepta solicitudes de amistad';
  end if;

  select id into v_existing
  from public.friendships
  where status in ('pendiente', 'aceptada')
    and ((requester_id = v_uid and addressee_id = p_addressee_id)
      or (requester_id = p_addressee_id and addressee_id = v_uid));

  if v_existing is not null then
    raise exception 'Ya existe una solicitud o amistad activa con este jugador';
  end if;

  insert into public.friendships (requester_id, addressee_id, status)
  values (v_uid, p_addressee_id, 'pendiente')
  on conflict (requester_id, addressee_id)
  do update set status = 'pendiente', updated_at = now();

  insert into public.notifications (recipient_id, type, title, message)
  values (p_addressee_id, 'solicitud_amistad', 'Nueva solicitud de amistad', 'Un magizoologista quiere añadirte como amigo.');

  return jsonb_build_object('ok', true);
end;
$$;

revoke execute on function public.send_friend_request(uuid) from public;
revoke execute on function public.send_friend_request(uuid) from anon;
grant execute on function public.send_friend_request(uuid) to authenticated;
