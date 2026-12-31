-- MAGIZOOLOGIST — Documento Maestro v1.0 (§11 y §14.4):
-- 1. Compra atómica parcial/total en el Mercado Público (market_purchases + buy_market_listing).
-- 2. Chat contextual únicamente en gremio y expediciones cooperativas (SIN mensajes privados generales).

-- 1. RECIBOS DE COMPRA EN MERCADO PÚBLICO (integridad y trazabilidad técnica mínima)
create table if not exists public.market_purchases (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.market_listings(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  item_id text not null,
  quality text not null default 'normal',
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price > 0),
  total_price integer not null check (total_price > 0),
  net_seller_amount integer not null check (net_seller_amount >= 0),
  purchased_at timestamptz not null default now()
);

create index if not exists idx_market_purchases_buyer on public.market_purchases(buyer_id);
create index if not exists idx_market_purchases_seller on public.market_purchases(seller_id);
create index if not exists idx_market_purchases_listing on public.market_purchases(listing_id);
alter table public.market_purchases enable row level security;

create policy "market_purchases_select_involved"
  on public.market_purchases for select
  to authenticated
  using ((select auth.uid()) = buyer_id or (select auth.uid()) = seller_id);

-- 2. RPC: COMPRA PARCIAL/TOTAL ATÓMICA EN EL MERCADO PÚBLICO
create or replace function public.buy_market_listing(
  p_listing_id uuid,
  p_quantity integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_listing public.market_listings%rowtype;
  v_total integer;
  v_net integer;
  v_remaining integer;
  v_purchase_id uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'La cantidad debe ser mayor que cero';
  end if;

  select * into v_listing from public.market_listings where id = p_listing_id for update;
  if not found or v_listing.status <> 'activa' then
    raise exception 'Esta publicación ya no está disponible';
  end if;
  if v_listing.expires_at < now() then
    update public.market_listings set status = 'caducada', updated_at = now() where id = p_listing_id;
    raise exception 'Esta publicación ha caducado';
  end if;
  if v_listing.seller_id = v_uid then
    raise exception 'No puedes comprar tu propia publicación';
  end if;
  if v_listing.quantity < p_quantity then
    raise exception 'No hay suficiente cantidad disponible (% restantes)', v_listing.quantity;
  end if;

  v_total := p_quantity * v_listing.unit_price;
  v_net := floor(v_total * (1 - v_listing.commission_rate))::integer;
  v_remaining := v_listing.quantity - p_quantity;

  update public.market_listings
  set quantity = v_remaining,
      status = case when v_remaining = 0 then 'agotada' else 'activa' end,
      updated_at = now()
  where id = p_listing_id;

  insert into public.market_purchases (
    listing_id, buyer_id, seller_id, item_id, quality, quantity, unit_price, total_price, net_seller_amount
  )
  values (
    p_listing_id, v_uid, v_listing.seller_id, v_listing.item_id, v_listing.quality,
    p_quantity, v_listing.unit_price, v_total, v_net
  )
  returning id into v_purchase_id;

  insert into public.notifications (recipient_id, type, title, message)
  values (
    v_listing.seller_id,
    'recompensa',
    'Venta en el Mercado',
    'Has vendido ' || p_quantity || '× ' || v_listing.item_id || ' por ' || v_net || ' monedas netas.'
  );

  return jsonb_build_object(
    'ok', true,
    'purchase_id', v_purchase_id,
    'item_id', v_listing.item_id,
    'quality', v_listing.quality,
    'quantity', p_quantity,
    'total_price', v_total,
    'net_seller_amount', v_net,
    'remaining_quantity', v_remaining
  );
end;
$$;

revoke execute on function public.buy_market_listing(uuid, integer) from public;
revoke execute on function public.buy_market_listing(uuid, integer) from anon;
grant execute on function public.buy_market_listing(uuid, integer) to authenticated;

-- 3. CHAT CONTEXTUAL DE GREMIO (sin mensajes privados generales)
create table if not exists public.guild_messages (
  id uuid primary key default gen_random_uuid(),
  guild_id uuid not null references public.guilds(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 400),
  created_at timestamptz not null default now()
);

create index if not exists idx_guild_messages_guild on public.guild_messages(guild_id, created_at desc);
create index if not exists idx_guild_messages_sender on public.guild_messages(sender_id);
alter table public.guild_messages enable row level security;

create policy "guild_messages_select_member"
  on public.guild_messages for select
  to authenticated
  using (
    exists (
      select 1 from public.guild_members gm
      where gm.guild_id = guild_messages.guild_id
        and gm.player_id = (select auth.uid())
    )
  );

create policy "guild_messages_insert_member"
  on public.guild_messages for insert
  to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.guild_members gm
      where gm.guild_id = guild_messages.guild_id
        and gm.player_id = (select auth.uid())
    )
  );

-- 4. CHAT CONTEXTUAL DE EXPEDICIONES/MAZMORRAS COOPERATIVAS
create table if not exists public.coop_run_messages (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.coop_expedition_runs(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 400),
  created_at timestamptz not null default now()
);

create index if not exists idx_coop_run_messages_run on public.coop_run_messages(run_id, created_at desc);
create index if not exists idx_coop_run_messages_sender on public.coop_run_messages(sender_id);
alter table public.coop_run_messages enable row level security;

create policy "coop_run_messages_select_member"
  on public.coop_run_messages for select
  to authenticated
  using (
    exists (
      select 1
      from public.coop_expedition_runs r
      join public.coop_group_members m on m.group_id = r.group_id
      where r.id = coop_run_messages.run_id
        and m.player_id = (select auth.uid())
        and m.is_active = true
    )
  );

create policy "coop_run_messages_insert_member"
  on public.coop_run_messages for insert
  to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1
      from public.coop_expedition_runs r
      join public.coop_group_members m on m.group_id = r.group_id
      where r.id = coop_run_messages.run_id
        and m.player_id = (select auth.uid())
        and m.is_active = true
    )
  );
