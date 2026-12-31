-- MAGIZOOLOGIST — Fase 9.2 (Auditoría de idempotencia):
-- Corrige los IDs de materiales de claim_coop_expedition_reward para usar IDs reales de itemsCatalog.ts
-- (mat-musgo-runico y mat-fragmento-pizarra). Mantiene idempotencia total y recuperación del registro previo.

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
      'mat-musgo-runico', 2 + v_full_stages,
      'mat-fragmento-pizarra', 1 + least(2, v_full_stages)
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
