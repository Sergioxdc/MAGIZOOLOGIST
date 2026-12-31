-- MAGIZOOLOGIST — Fase 9.2 (Auditoría Final): Expediciones cooperativas y mazmorras reales autoritativas
-- Todas las validaciones de propiedad, disponibilidad, reservas, decisiones y recompensas se ejecutan en servidor.
-- Sin elementos elementales, sin roles fijos de combate y sin equipamiento para criaturas.

-- 1. PARTICIPANTES POR EXPEDICIÓN/MAZMORRA COOPERATIVA (con reservas explícitas)
create table if not exists public.coop_run_participants (
  run_id uuid not null references public.coop_expedition_runs(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade,
  creature_ids jsonb not null default '[]'::jsonb,
  is_confirmed boolean not null default false,
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (run_id, player_id)
);

create index if not exists idx_coop_run_participants_player on public.coop_run_participants(player_id);
alter table public.coop_run_participants enable row level security;

create policy "coop_run_participants_select_group_member"
  on public.coop_run_participants for select
  to authenticated
  using (
    exists (
      select 1
      from public.coop_expedition_runs r
      join public.coop_group_members m on m.group_id = r.group_id
      where r.id = coop_run_participants.run_id
        and m.player_id = (select auth.uid())
        and m.is_active = true
    )
  );

-- 2. DECISIONES/VOTOS POR ETAPA DE MAZMORRA COOPERATIVA
create table if not exists public.coop_run_votes (
  run_id uuid not null references public.coop_expedition_runs(id) on delete cascade,
  stage_index integer not null check (stage_index >= 0),
  player_id uuid not null references public.profiles(id) on delete cascade,
  option_id text not null,
  voted_at timestamptz not null default now(),
  primary key (run_id, stage_index, player_id)
);

create index if not exists idx_coop_run_votes_player on public.coop_run_votes(player_id);
alter table public.coop_run_votes enable row level security;

create policy "coop_run_votes_select_group_member"
  on public.coop_run_votes for select
  to authenticated
  using (
    exists (
      select 1
      from public.coop_expedition_runs r
      join public.coop_group_members m on m.group_id = r.group_id
      where r.id = coop_run_votes.run_id
        and m.player_id = (select auth.uid())
        and m.is_active = true
    )
  );

-- 3. RPC: CREAR EXPEDICIÓN O MAZMORRA COOPERATIVA
create or replace function public.create_coop_expedition_run(
  p_group_id uuid,
  p_expedition_id text,
  p_is_dungeon boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_group public.coop_groups%rowtype;
  v_existing uuid;
  v_run_id uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_group from public.coop_groups where id = p_group_id for update;
  if not found or v_group.status <> 'abierto' then
    raise exception 'El grupo no está abierto';
  end if;
  if v_group.leader_id <> v_uid then
    raise exception 'Solo el líder del grupo puede crear la expedición cooperativa';
  end if;

  if p_is_dungeon and p_expedition_id <> 'dung-boveda-musgo' then
    raise exception 'Mazmorra cooperativa no reconocida';
  end if;

  select id into v_existing
  from public.coop_expedition_runs
  where group_id = p_group_id and status in ('preparando', 'en_curso')
  limit 1;

  if v_existing is not null then
    raise exception 'El grupo ya tiene una expedición o mazmorra activa';
  end if;

  insert into public.coop_expedition_runs (
    group_id, expedition_id, is_dungeon, status, current_stage_index, stage_decisions, shared_results
  )
  values (
    p_group_id, p_expedition_id, p_is_dungeon, 'preparando', 0, '[]'::jsonb, '{}'::jsonb
  )
  returning id into v_run_id;

  insert into public.coop_run_participants (run_id, player_id, creature_ids, is_confirmed)
  select v_run_id, m.player_id, '[]'::jsonb, false
  from public.coop_group_members m
  where m.group_id = p_group_id and m.is_active = true
  on conflict (run_id, player_id) do nothing;

  insert into public.notifications (recipient_id, type, title, message)
  select m.player_id, 'expedicion_coop', 'Expedición cooperativa creada',
    case when p_is_dungeon
      then 'Tu grupo ha preparado la mazmorra «Bóveda del Musgo Profundo».'
      else 'Tu grupo ha preparado una nueva expedición cooperativa.'
    end
  from public.coop_group_members m
  where m.group_id = p_group_id and m.is_active = true and m.player_id <> v_uid;

  return jsonb_build_object('ok', true, 'run_id', v_run_id);
end;
$$;

revoke execute on function public.create_coop_expedition_run(uuid, text, boolean) from public;
revoke execute on function public.create_coop_expedition_run(uuid, text, boolean) from anon;
grant execute on function public.create_coop_expedition_run(uuid, text, boolean) to authenticated;

-- 4. RPC: SELECCIONAR Y RESERVAR ATÓMICAMENTE CRIATURAS PROPIAS (1–5)
create or replace function public.commit_coop_run_creatures(
  p_run_id uuid,
  p_creature_ids text[],
  p_confirm boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_run public.coop_expedition_runs%rowtype;
  v_ref text;
  v_count integer;
  v_distinct_count integer;
  v_locked_count integer;
  v_busy_name text;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  v_count := coalesce(array_length(p_creature_ids, 1), 0);
  if v_count < 1 or v_count > 5 then
    raise exception 'Debes seleccionar entre 1 y 5 criaturas';
  end if;

  select count(distinct x) into v_distinct_count from unnest(p_creature_ids) as x;
  if v_distinct_count <> v_count then
    raise exception 'No puedes aportar la misma criatura dos veces';
  end if;

  select * into v_run from public.coop_expedition_runs where id = p_run_id for update;
  if not found or v_run.status <> 'preparando' then
    raise exception 'La expedición no admite cambios de equipo en su estado actual';
  end if;

  if not exists (
    select 1 from public.coop_group_members m
    where m.group_id = v_run.group_id and m.player_id = v_uid and m.is_active = true
  ) then
    raise exception 'No perteneces a este grupo cooperativo';
  end if;

  v_ref := 'coop:' || p_run_id::text;

  -- Liberar primero reservas previas de este jugador para esta misma expedición
  update public.creatures
  set assignment_status = 'disponible',
      assignment_ref_id = null,
      updated_at = now()
  where owner_id = v_uid
    and assignment_ref_id = v_ref;

  -- Bloquear todas las criaturas solicitadas en orden determinista (evita interbloqueos)
  perform 1
  from public.creatures
  where id = any(p_creature_ids)
  order by id
  for update;

  select count(*) into v_locked_count
  from public.creatures
  where id = any(p_creature_ids)
    and owner_id = v_uid;

  if v_locked_count <> v_count then
    raise exception 'Solo puedes aportar criaturas de tu propiedad sincronizadas en el servidor';
  end if;

  select coalesce(nickname, species_id) into v_busy_name
  from public.creatures
  where id = any(p_creature_ids)
    and owner_id = v_uid
    and assignment_status <> 'disponible'
  limit 1;

  if v_busy_name is not null then
    raise exception 'La criatura «%» no está disponible para cooperativo', v_busy_name;
  end if;

  -- Reservar atómicamente
  update public.creatures
  set assignment_status = 'en_expedicion',
      assignment_ref_id = v_ref,
      updated_at = now()
  where id = any(p_creature_ids)
    and owner_id = v_uid;

  insert into public.coop_run_participants (run_id, player_id, creature_ids, is_confirmed, updated_at)
  values (p_run_id, v_uid, to_jsonb(p_creature_ids), p_confirm, now())
  on conflict (run_id, player_id)
  do update set
    creature_ids = excluded.creature_ids,
    is_confirmed = excluded.is_confirmed,
    updated_at = now();

  return jsonb_build_object(
    'ok', true,
    'run_id', p_run_id,
    'creature_ids', to_jsonb(p_creature_ids),
    'is_confirmed', p_confirm
  );
end;
$$;

revoke execute on function public.commit_coop_run_creatures(uuid, text[], boolean) from public;
revoke execute on function public.commit_coop_run_creatures(uuid, text[], boolean) from anon;
grant execute on function public.commit_coop_run_creatures(uuid, text[], boolean) to authenticated;

-- 5. RPC: INICIAR EXPEDICIÓN/MAZMORRA COOPERATIVA (2–4 participantes confirmados)
create or replace function public.start_coop_expedition_run(p_run_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_run public.coop_expedition_runs%rowtype;
  v_group public.coop_groups%rowtype;
  v_confirmed_count integer;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_run from public.coop_expedition_runs where id = p_run_id for update;
  if not found or v_run.status <> 'preparando' then
    raise exception 'La expedición no se puede iniciar en su estado actual';
  end if;

  select * into v_group from public.coop_groups where id = v_run.group_id;
  if not found or v_group.leader_id <> v_uid then
    raise exception 'Solo el líder del grupo puede iniciar la expedición';
  end if;

  select count(*) into v_confirmed_count
  from public.coop_run_participants p
  where p.run_id = p_run_id
    and p.is_confirmed = true
    and jsonb_array_length(p.creature_ids) between 1 and 5;

  if v_confirmed_count < 2 then
    raise exception 'Se necesitan al menos 2 jugadores confirmados con criaturas asignadas';
  end if;
  if v_confirmed_count > 4 then
    raise exception 'Máximo 4 jugadores por expedición cooperativa';
  end if;

  update public.coop_expedition_runs
  set status = 'en_curso',
      started_at = now(),
      current_stage_index = 0,
      updated_at = now()
  where id = p_run_id;

  insert into public.notifications (recipient_id, type, title, message)
  select p.player_id, 'expedicion_coop', 'Expedición en curso',
    case when v_run.is_dungeon
      then 'La mazmorra «Bóveda del Musgo Profundo» ha comenzado. ¡Elegid vuestra decisión!'
      else 'La expedición cooperativa ha comenzado.'
    end
  from public.coop_run_participants p
  where p.run_id = p_run_id and p.is_confirmed = true;

  return jsonb_build_object('ok', true, 'status', 'en_curso', 'participants', v_confirmed_count);
end;
$$;

revoke execute on function public.start_coop_expedition_run(uuid) from public;
revoke execute on function public.start_coop_expedition_run(uuid) from anon;
grant execute on function public.start_coop_expedition_run(uuid) to authenticated;

-- 6. RPC: DECISIÓN COOPERATIVA Y RESOLUCIÓN EN SERVIDOR DE MAZMORRA (3 ETAPAS)
create or replace function public.submit_coop_dungeon_decision(
  p_run_id uuid,
  p_stage_index integer,
  p_option_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_run public.coop_expedition_runs%rowtype;
  v_req_keys text[];
  v_difficulty numeric;
  v_reward_mult numeric;
  v_stage_name text;
  v_confirmed_count integer;
  v_votes_count integer;
  v_winning_option text;
  v_all_creature_ids text[];
  v_avg_stat numeric := 0;
  v_score integer;
  v_outcome text;
  v_stage_entry jsonb;
  v_next_decisions jsonb;
  v_ref text;
  v_full_count integer;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_run from public.coop_expedition_runs where id = p_run_id for update;
  if not found or v_run.status <> 'en_curso' or not v_run.is_dungeon then
    raise exception 'La mazmorra no está en curso';
  end if;
  if v_run.current_stage_index <> p_stage_index then
    raise exception 'La etapa enviada no coincide con la etapa actual del servidor';
  end if;

  if not exists (
    select 1 from public.coop_run_participants p
    where p.run_id = p_run_id and p.player_id = v_uid and p.is_confirmed = true
  ) then
    raise exception 'No eres un participante confirmado de esta mazmorra';
  end if;

  -- Validación estricta de opciones válidas por etapa (Bóveda del Musgo Profundo)
  if p_stage_index = 0 and p_option_id not in ('opt-fuerza', 'opt-mecanismo') then
    raise exception 'Opción no válida para la etapa 1';
  elsif p_stage_index = 1 and p_option_id not in ('opt-rastreo', 'opt-calma') then
    raise exception 'Opción no válida para la etapa 2';
  elsif p_stage_index = 2 and p_option_id not in ('opt-armonia', 'opt-recoleccion') then
    raise exception 'Opción no válida para la etapa 3';
  elsif p_stage_index < 0 or p_stage_index > 2 then
    raise exception 'Índice de etapa fuera de rango';
  end if;

  insert into public.coop_run_votes (run_id, stage_index, player_id, option_id, voted_at)
  values (p_run_id, p_stage_index, v_uid, p_option_id, now())
  on conflict (run_id, stage_index, player_id)
  do update set option_id = excluded.option_id, voted_at = now();

  select count(*) into v_confirmed_count
  from public.coop_run_participants
  where run_id = p_run_id and is_confirmed = true;

  select count(*) into v_votes_count
  from public.coop_run_votes
  where run_id = p_run_id and stage_index = p_stage_index;

  if v_votes_count < v_confirmed_count then
    return jsonb_build_object(
      'ok', true,
      'resolved', false,
      'votes_received', v_votes_count,
      'votes_required', v_confirmed_count
    );
  end if;

  -- Resolver opción mayoritaria (desempate determinista por primer voto)
  select option_id into v_winning_option
  from public.coop_run_votes
  where run_id = p_run_id and stage_index = p_stage_index
  group by option_id
  order by count(*) desc, min(voted_at) asc
  limit 1;

  if p_stage_index = 0 then
    v_stage_name := 'Umbral Sellado por Raíces';
    if v_winning_option = 'opt-fuerza' then
      v_req_keys := array['fuerza', 'resistencia']; v_difficulty := 45; v_reward_mult := 1.00;
    else
      v_req_keys := array['percepcion', 'inteligencia']; v_difficulty := 50; v_reward_mult := 1.15;
    end if;
  elsif p_stage_index = 1 then
    v_stage_name := 'Galería de los Ecos Silenciosos';
    if v_winning_option = 'opt-rastreo' then
      v_req_keys := array['percepcion', 'velocidad']; v_difficulty := 55; v_reward_mult := 1.10;
    else
      v_req_keys := array['inteligencia', 'resistencia']; v_difficulty := 50; v_reward_mult := 1.08;
    end if;
  else
    v_stage_name := 'Cámara del Espejo Antiguo';
    if v_winning_option = 'opt-armonia' then
      v_req_keys := array['afinidadMagica', 'inteligencia']; v_difficulty := 65; v_reward_mult := 1.25;
    else
      v_req_keys := array['percepcion', 'resistencia']; v_difficulty := 52; v_reward_mult := 1.05;
    end if;
  end if;

  -- Reunir criaturas reservadas del grupo y evaluar con variocolor ×2 una sola vez (sin mutar base)
  select coalesce(array_agg(cid), array[]::text[]) into v_all_creature_ids
  from public.coop_run_participants p,
       jsonb_array_elements_text(p.creature_ids) as cid
  where p.run_id = p_run_id and p.is_confirmed = true;

  select coalesce(avg(
    (
      (coalesce((c.base_characteristics ->> v_req_keys[1])::numeric, 10)
       + coalesce((c.base_characteristics ->> v_req_keys[2])::numeric, 10)) / 2.0
    ) * (case when c.is_variocolor then 2.0 else 1.0 end)
  ), 10)
  into v_avg_stat
  from public.creatures c
  where c.id = any(v_all_creature_ids);

  v_score := least(100, greatest(10, round((v_avg_stat / 35.0) * 100.0)::integer));
  v_outcome := case when v_score >= v_difficulty then 'exito_completo' else 'exito_parcial' end;

  v_stage_entry := jsonb_build_object(
    'stageIndex', p_stage_index,
    'stageName', v_stage_name,
    'selectedOptionId', v_winning_option,
    'score', v_score,
    'outcome', v_outcome,
    'rewardMultiplier', v_reward_mult,
    'creatureCount', coalesce(array_length(v_all_creature_ids, 1), 0),
    'resolvedAt', now()
  );

  v_next_decisions := coalesce(v_run.stage_decisions, '[]'::jsonb) || jsonb_build_array(v_stage_entry);

  if p_stage_index >= 2 then
    select count(*) into v_full_count
    from jsonb_array_elements(v_next_decisions) d
    where d ->> 'outcome' = 'exito_completo';

    v_ref := 'coop:' || p_run_id::text;

    -- Liberar atómicamente todas las criaturas del grupo
    update public.creatures
    set assignment_status = 'disponible',
        assignment_ref_id = null,
        updated_at = now()
    where assignment_ref_id = v_ref;

    update public.coop_expedition_runs
    set status = 'completada',
        current_stage_index = 2,
        stage_decisions = v_next_decisions,
        shared_results = jsonb_build_object(
          'stagesCompleted', 3,
          'fullSuccessStages', v_full_count,
          'totalCreatures', coalesce(array_length(v_all_creature_ids, 1), 0),
          'overallOutcome', case when v_full_count >= 2 then 'exito_completo' else 'exito_parcial' end
        ),
        completed_at = now(),
        updated_at = now()
    where id = p_run_id;

    insert into public.notifications (recipient_id, type, title, message)
    select p.player_id, 'recompensa', 'Mazmorra completada',
      '«Bóveda del Musgo Profundo» ha finalizado. Ya puedes reclamar tus recompensas individuales.'
    from public.coop_run_participants p
    where p.run_id = p_run_id and p.is_confirmed = true;

    return jsonb_build_object(
      'ok', true,
      'resolved', true,
      'completed', true,
      'stage', v_stage_entry
    );
  end if;

  update public.coop_expedition_runs
  set current_stage_index = p_stage_index + 1,
      stage_decisions = v_next_decisions,
      updated_at = now()
  where id = p_run_id;

  return jsonb_build_object(
    'ok', true,
    'resolved', true,
    'completed', false,
    'next_stage_index', p_stage_index + 1,
    'stage', v_stage_entry
  );
end;
$$;

revoke execute on function public.submit_coop_dungeon_decision(uuid, integer, text) from public;
revoke execute on function public.submit_coop_dungeon_decision(uuid, integer, text) from anon;
grant execute on function public.submit_coop_dungeon_decision(uuid, integer, text) to authenticated;

-- 7. RPC: RECLAMACIÓN INDIVIDUAL IDEMPOTENTE (protegida contra doble clic y peticiones simultáneas)
create or replace function public.claim_coop_expedition_reward(p_run_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_run public.coop_expedition_runs%rowtype;
  v_full_stages integer := 0;
  v_reward jsonb;
  v_inserted_run uuid;
  v_existing jsonb;
  v_reward_key text;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_run from public.coop_expedition_runs where id = p_run_id for update;
  if not found or v_run.status <> 'completada' then
    raise exception 'La expedición todavía no está completada';
  end if;

  if not exists (
    select 1 from public.coop_run_participants p
    where p.run_id = p_run_id and p.player_id = v_uid and p.is_confirmed = true
  ) then
    raise exception 'No participaste en esta expedición cooperativa';
  end if;

  v_reward_key := 'coop:' || p_run_id::text || ':' || v_uid::text;
  v_full_stages := coalesce((v_run.shared_results ->> 'fullSuccessStages')::integer, 0);

  v_reward := jsonb_build_object(
    'rewardKey', v_reward_key,
    'playerXp', 60 + (v_full_stages * 25),
    'knowledgePoints', 20 + (v_full_stages * 10),
    'materials', jsonb_build_object(
      'mat-musgo-antiguo', 2 + v_full_stages,
      'mat-cristal-bruma', 1 + least(2, v_full_stages)
    )
  );

  insert into public.coop_expedition_claims (run_id, player_id, reward_summary)
  values (p_run_id, v_uid, v_reward)
  on conflict (run_id, player_id) do nothing
  returning run_id into v_inserted_run;

  if v_inserted_run is null then
    select reward_summary into v_existing
    from public.coop_expedition_claims
    where run_id = p_run_id and player_id = v_uid;

    return jsonb_build_object(
      'ok', true,
      'already_claimed', true,
      'reward_summary', v_existing
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'already_claimed', false,
    'reward_summary', v_reward
  );
end;
$$;

revoke execute on function public.claim_coop_expedition_reward(uuid) from public;
revoke execute on function public.claim_coop_expedition_reward(uuid) from anon;
grant execute on function public.claim_coop_expedition_reward(uuid) to authenticated;

-- 8. RPC: CANCELAR EXPEDICIÓN COOPERATIVA Y LIBERAR CRIATURAS
create or replace function public.cancel_coop_expedition_run(p_run_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_run public.coop_expedition_runs%rowtype;
  v_group public.coop_groups%rowtype;
  v_ref text;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_run from public.coop_expedition_runs where id = p_run_id for update;
  if not found or v_run.status not in ('preparando', 'en_curso') then
    raise exception 'La expedición no se puede cancelar';
  end if;

  select * into v_group from public.coop_groups where id = v_run.group_id;
  if not found or v_group.leader_id <> v_uid then
    raise exception 'Solo el líder puede cancelar la expedición';
  end if;

  v_ref := 'coop:' || p_run_id::text;
  update public.creatures
  set assignment_status = 'disponible',
      assignment_ref_id = null,
      updated_at = now()
  where assignment_ref_id = v_ref;

  update public.coop_expedition_runs
  set status = 'cancelada',
      updated_at = now()
  where id = p_run_id;

  return jsonb_build_object('ok', true, 'status', 'cancelada');
end;
$$;

revoke execute on function public.cancel_coop_expedition_run(uuid) from public;
revoke execute on function public.cancel_coop_expedition_run(uuid) from anon;
grant execute on function public.cancel_coop_expedition_run(uuid) to authenticated;

-- 9. RPC: FINALIZAR EXPEDICIÓN COOPERATIVA NO-MAZMORRA
create or replace function public.complete_coop_expedition_run(p_run_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_run public.coop_expedition_runs%rowtype;
  v_group public.coop_groups%rowtype;
  v_ref text;
  v_all_creature_ids text[];
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_run from public.coop_expedition_runs where id = p_run_id for update;
  if not found or v_run.status <> 'en_curso' or v_run.is_dungeon then
    raise exception 'Solo aplica a expediciones cooperativas no-mazmorra en curso';
  end if;

  select * into v_group from public.coop_groups where id = v_run.group_id;
  if not found or v_group.leader_id <> v_uid then
    raise exception 'Solo el líder puede finalizar esta expedición';
  end if;

  select coalesce(array_agg(cid), array[]::text[]) into v_all_creature_ids
  from public.coop_run_participants p,
       jsonb_array_elements_text(p.creature_ids) as cid
  where p.run_id = p_run_id and p.is_confirmed = true;

  v_ref := 'coop:' || p_run_id::text;
  update public.creatures
  set assignment_status = 'disponible',
      assignment_ref_id = null,
      updated_at = now()
  where assignment_ref_id = v_ref;

  update public.coop_expedition_runs
  set status = 'completada',
      shared_results = jsonb_build_object(
        'stagesCompleted', 1,
        'fullSuccessStages', 1,
        'totalCreatures', coalesce(array_length(v_all_creature_ids, 1), 0),
        'overallOutcome', 'exito_completo'
      ),
      completed_at = now(),
      updated_at = now()
  where id = p_run_id;

  return jsonb_build_object('ok', true, 'status', 'completada');
end;
$$;

revoke execute on function public.complete_coop_expedition_run(uuid) from public;
revoke execute on function public.complete_coop_expedition_run(uuid) from anon;
grant execute on function public.complete_coop_expedition_run(uuid) to authenticated;

-- 10. RPC: CONSULTA AUTORITATIVA DEL ESTADO COMPARTIDO DE LA EXPEDICIÓN/MAZMORRA
create or replace function public.get_coop_run_state(p_run_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_run public.coop_expedition_runs%rowtype;
  v_participants jsonb;
  v_votes jsonb;
  v_claimed boolean;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_run from public.coop_expedition_runs where id = p_run_id;
  if not found then
    raise exception 'Expedición no encontrada';
  end if;

  if not exists (
    select 1 from public.coop_group_members m
    where m.group_id = v_run.group_id and m.player_id = v_uid and m.is_active = true
  ) then
    raise exception 'No autorizado para consultar esta expedición';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'player_id', p.player_id,
    'creature_ids', p.creature_ids,
    'is_confirmed', p.is_confirmed
  )), '[]'::jsonb)
  into v_participants
  from public.coop_run_participants p
  where p.run_id = p_run_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'stage_index', v.stage_index,
    'player_id', v.player_id,
    'option_id', v.option_id
  )), '[]'::jsonb)
  into v_votes
  from public.coop_run_votes v
  where v.run_id = p_run_id and v.stage_index = v_run.current_stage_index;

  select exists(
    select 1 from public.coop_expedition_claims c
    where c.run_id = p_run_id and c.player_id = v_uid
  ) into v_claimed;

  return jsonb_build_object(
    'run', jsonb_build_object(
      'id', v_run.id,
      'group_id', v_run.group_id,
      'expedition_id', v_run.expedition_id,
      'is_dungeon', v_run.is_dungeon,
      'status', v_run.status,
      'current_stage_index', v_run.current_stage_index,
      'stage_decisions', v_run.stage_decisions,
      'shared_results', v_run.shared_results,
      'started_at', v_run.started_at,
      'completed_at', v_run.completed_at
    ),
    'participants', v_participants,
    'current_stage_votes', v_votes,
    'caller_claimed', v_claimed
  );
end;
$$;

revoke execute on function public.get_coop_run_state(uuid) from public;
revoke execute on function public.get_coop_run_state(uuid) from anon;
grant execute on function public.get_coop_run_state(uuid) to authenticated;
