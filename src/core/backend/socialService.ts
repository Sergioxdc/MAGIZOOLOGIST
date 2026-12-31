import type { DomainResult, InternalNotification } from '@/core/types';
import { getSupabaseClient } from './supabaseClient';

export interface PublicSearchPlayer {
  id: string;
  username: string;
  display_name: string;
  sanctuary_name: string;
  discovery_count: number;
  allow_friend_requests: boolean;
  allow_sanctuary_visits: boolean;
}

export interface FriendshipListRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pendiente' | 'aceptada' | 'rechazada' | 'cancelada';
  created_at: string;
}

export interface FriendSanctuarySnapshotDto {
  readonly: true;
  owner: {
    id: string;
    username: string;
    display_name: string;
    sanctuary_name: string;
    discovery_count: number;
  };
  sanctuary: {
    level?: number;
    habitats?: {
      id: string;
      name: string;
      upgradeLevel?: number;
      capacity?: number;
      residentCreatureIds?: string[];
    }[];
    facilities?: { id: string; name: string; statusLabel?: string }[];
  } | null;
  creatures: {
    id: string;
    species_id: string;
    nickname: string | null;
    level: number;
    rarity: string;
    is_variocolor: boolean;
    assigned_habitat_id: string | null;
  }[];
  fetched_at: string;
}

export interface CoopInvitationRow {
  id: string;
  group_id: string;
  inviter_id: string;
  invitee_id: string;
  status: 'pendiente' | 'aceptada' | 'rechazada' | 'cancelada';
  created_at: string;
}

export interface ActiveGroupInfo {
  id: string;
  name: string;
  leader_id: string;
  max_members: number;
  status: string;
  members: {
    player_id: string;
    role: 'lider' | 'integrante';
    is_ready: boolean;
    committed_creature_ids: string[];
  }[];
}

export async function searchPlayersByUsername(
  query: string
): Promise<DomainResult<PublicSearchPlayer[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const clean = query.trim();
  if (clean.length < 2) return { ok: true, data: [] };

  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, username, display_name, sanctuary_name, discovery_count, allow_friend_requests, allow_sanctuary_visits'
    )
    .ilike('username', `%${clean}%`)
    .limit(12);

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data ?? []) as PublicSearchPlayer[] };
}

export async function listMyFriendships(): Promise<DomainResult<FriendshipListRow[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase
    .from('friendships')
    .select('id, requester_id, addressee_id, status, created_at')
    .order('created_at', { ascending: false });

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data ?? []) as FriendshipListRow[] };
}

export async function sendFriendRequestRpc(addresseeId: string): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase.rpc('send_friend_request', {
    p_addressee_id: addresseeId,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export async function respondFriendRequest(
  friendshipId: string,
  status: 'aceptada' | 'rechazada' | 'cancelada'
): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase
    .from('friendships')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', friendshipId);

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export async function removeFriendship(friendshipId: string): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase.from('friendships').delete().eq('id', friendshipId);
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export async function fetchFriendSanctuarySnapshot(
  ownerId: string
): Promise<DomainResult<FriendSanctuarySnapshotDto>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase.rpc('get_friend_sanctuary_snapshot', {
    p_owner_id: ownerId,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'No se pudo cargar el santuario.' };
  }
  return { ok: true, data: data as FriendSanctuarySnapshotDto };
}

export async function createCoopGroupRpc(name: string): Promise<DomainResult<string>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase.rpc('create_coop_group', { p_name: name });
  if (error || !data) return { ok: false, error: error?.message ?? 'No se pudo crear el grupo.' };
  return { ok: true, data: (data as { group_id: string }).group_id };
}

export async function inviteFriendToGroupRpc(
  groupId: string,
  inviteeId: string
): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase.rpc('invite_friend_to_group', {
    p_group_id: groupId,
    p_invitee_id: inviteeId,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export async function respondCoopInvitationRpc(
  inviteId: string,
  accept: boolean
): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase.rpc('respond_coop_invitation', {
    p_invite_id: inviteId,
    p_accept: accept,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export async function leaveOrDissolveGroupRpc(groupId: string): Promise<DomainResult<string>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase.rpc('leave_or_dissolve_coop_group', {
    p_group_id: groupId,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data as { action?: string })?.action ?? 'ok' };
}

export async function fetchMyActiveGroup(userId: string): Promise<DomainResult<ActiveGroupInfo | null>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data: membership, error: memErr } = await supabase
    .from('coop_group_members')
    .select('group_id')
    .eq('player_id', userId)
    .eq('is_active', true)
    .maybeSingle();

  if (memErr) return { ok: false, error: memErr.message };
  if (!membership) return { ok: true, data: null };

  const [groupRes, membersRes] = await Promise.all([
    supabase
      .from('coop_groups')
      .select('id, name, leader_id, max_members, status')
      .eq('id', membership.group_id)
      .single(),
    supabase
      .from('coop_group_members')
      .select('player_id, role, is_ready, committed_creature_ids')
      .eq('group_id', membership.group_id)
      .eq('is_active', true),
  ]);

  if (groupRes.error) return { ok: false, error: groupRes.error.message };
  if (membersRes.error) return { ok: false, error: membersRes.error.message };

  return {
    ok: true,
    data: {
      ...(groupRes.data as Omit<ActiveGroupInfo, 'members'>),
      members: (membersRes.data ?? []) as ActiveGroupInfo['members'],
    },
  };
}

export async function fetchMyCoopInvitations(): Promise<DomainResult<CoopInvitationRow[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase
    .from('coop_invitations')
    .select('id, group_id, inviter_id, invitee_id, status, created_at')
    .eq('status', 'pendiente')
    .order('created_at', { ascending: false });

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data ?? []) as CoopInvitationRow[] };
}

export async function fetchMyNotifications(): Promise<DomainResult<InternalNotification[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase
    .from('notifications')
    .select('id, recipient_id, type, title, message, is_read, created_at')
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) return { ok: false, error: error.message };
  const mapped: InternalNotification[] = (data ?? []).map((row) => ({
    id: row.id as string,
    recipientId: row.recipient_id as string,
    type: row.type as InternalNotification['type'],
    title: row.title as string,
    message: row.message as string,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at as string,
  }));
  return { ok: true, data: mapped };
}

export async function markNotificationRead(notificationId: string): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export interface CoopRunSummary {
  id: string;
  group_id: string;
  expedition_id: string;
  is_dungeon: boolean;
  status: 'preparando' | 'en_curso' | 'completada' | 'cancelada';
  current_stage_index: number;
  stage_decisions: {
    stageIndex: number;
    stageName: string;
    selectedOptionId: string;
    score: number;
    outcome: 'exito_completo' | 'exito_parcial';
    rewardMultiplier: number;
    creatureCount: number;
    resolvedAt: string;
  }[];
  shared_results: {
    stagesCompleted?: number;
    fullSuccessStages?: number;
    totalCreatures?: number;
    overallOutcome?: 'exito_completo' | 'exito_parcial';
  };
  started_at: string | null;
  completed_at: string | null;
}

export interface CoopRunParticipantDto {
  player_id: string;
  creature_ids: string[];
  is_confirmed: boolean;
}

export interface CoopRunVoteDto {
  stage_index: number;
  player_id: string;
  option_id: string;
}

export interface CoopRunStateDto {
  run: CoopRunSummary;
  participants: CoopRunParticipantDto[];
  current_stage_votes: CoopRunVoteDto[];
  caller_claimed: boolean;
}

export interface CoopRewardSummaryDto {
  rewardKey: string;
  playerXp: number;
  knowledgePoints: number;
  materials: Record<string, number>;
}

export async function fetchLatestGroupCoopRun(
  groupId: string
): Promise<DomainResult<CoopRunStateDto | null>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data: runRow, error } = await supabase
    .from('coop_expedition_runs')
    .select('id')
    .eq('group_id', groupId)
    .in('status', ['preparando', 'en_curso', 'completada'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  if (!runRow) return { ok: true, data: null };

  return fetchCoopRunStateRpc(runRow.id as string);
}

export async function fetchCoopRunStateRpc(runId: string): Promise<DomainResult<CoopRunStateDto>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase.rpc('get_coop_run_state', { p_run_id: runId });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'No se pudo cargar el estado cooperativo.' };
  }
  return { ok: true, data: data as CoopRunStateDto };
}

export async function createCoopExpeditionRunRpc(
  groupId: string,
  expeditionId: string,
  isDungeon: boolean
): Promise<DomainResult<string>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase.rpc('create_coop_expedition_run', {
    p_group_id: groupId,
    p_expedition_id: expeditionId,
    p_is_dungeon: isDungeon,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'No se pudo crear la expedición cooperativa.' };
  }
  return { ok: true, data: (data as { run_id: string }).run_id };
}

export async function commitCoopRunCreaturesRpc(
  runId: string,
  creatureIds: readonly string[],
  confirm: boolean
): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase.rpc('commit_coop_run_creatures', {
    p_run_id: runId,
    p_creature_ids: [...creatureIds],
    p_confirm: confirm,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export async function startCoopExpeditionRunRpc(runId: string): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase.rpc('start_coop_expedition_run', { p_run_id: runId });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export async function submitCoopDungeonDecisionRpc(
  runId: string,
  stageIndex: number,
  optionId: string
): Promise<DomainResult<{ resolved: boolean; completed?: boolean }>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase.rpc('submit_coop_dungeon_decision', {
    p_run_id: runId,
    p_stage_index: stageIndex,
    p_option_id: optionId,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'No se pudo registrar la decisión.' };
  }
  return {
    ok: true,
    data: data as { resolved: boolean; completed?: boolean },
  };
}

export async function claimCoopExpeditionRewardRpc(
  runId: string
): Promise<DomainResult<{ alreadyClaimed: boolean; rewardSummary: CoopRewardSummaryDto }>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase.rpc('claim_coop_expedition_reward', {
    p_run_id: runId,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'No se pudo reclamar la recompensa.' };
  }
  const parsed = data as {
    already_claimed: boolean;
    reward_summary: CoopRewardSummaryDto;
  };
  return {
    ok: true,
    data: {
      alreadyClaimed: Boolean(parsed.already_claimed),
      rewardSummary: parsed.reward_summary,
    },
  };
}

export async function cancelCoopExpeditionRunRpc(runId: string): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase.rpc('cancel_coop_expedition_run', { p_run_id: runId });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export interface GuildRowDto {
  id: string;
  name: string;
  description: string;
  leader_id: string;
  max_members: number;
  level: number;
}

export interface MarketListingRowDto {
  id: string;
  seller_id: string;
  item_id: string;
  category: 'material' | 'consumible' | 'equipable';
  quality: 'normal' | 'buena' | 'excelente';
  quantity: number;
  unit_price: number;
  commission_rate: number;
  status: 'activa' | 'agotada' | 'caducada' | 'retirada';
  expires_at: string;
}

export async function listGuilds(): Promise<DomainResult<GuildRowDto[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase
    .from('guilds')
    .select('id, name, description, leader_id, max_members, level')
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data ?? []) as GuildRowDto[] };
}

export async function createGuildRpc(name: string, description: string): Promise<DomainResult<string>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase.rpc('create_guild', {
    p_name: name,
    p_description: description,
  });
  if (error || !data) return { ok: false, error: error?.message ?? 'No se pudo crear el gremio.' };
  return { ok: true, data: (data as { guild_id: string }).guild_id };
}

export async function joinGuildRpc(guildId: string): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase.rpc('join_guild', { p_guild_id: guildId });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export async function listActiveMarketListings(): Promise<DomainResult<MarketListingRowDto[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase
    .from('market_listings')
    .select('id, seller_id, item_id, category, quality, quantity, unit_price, commission_rate, status, expires_at')
    .eq('status', 'activa')
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data ?? []) as MarketListingRowDto[] };
}

export async function createMarketListingRpc(params: {
  itemId: string;
  category: 'material' | 'consumible' | 'equipable';
  quality: 'normal' | 'buena' | 'excelente';
  quantity: number;
  unitPrice: number;
}): Promise<DomainResult<string>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase.rpc('create_market_listing', {
    p_item_id: params.itemId,
    p_category: params.category,
    p_quality: params.quality,
    p_quantity: params.quantity,
    p_unit_price: params.unitPrice,
  });
  if (error || !data) return { ok: false, error: error?.message ?? 'No se pudo publicar el objeto.' };
  return { ok: true, data: (data as { listing_id: string }).listing_id };
}

export async function cancelMarketListingRpc(listingId: string): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase.rpc('cancel_market_listing', {
    p_listing_id: listingId,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export interface MarketPurchaseReceiptDto {
  purchase_id: string;
  item_id: string;
  quality: string;
  quantity: number;
  total_price: number;
  net_seller_amount: number;
  remaining_quantity: number;
}

export async function buyMarketListingRpc(
  listingId: string,
  quantity: number
): Promise<DomainResult<MarketPurchaseReceiptDto>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase.rpc('buy_market_listing', {
    p_listing_id: listingId,
    p_quantity: quantity,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'No se pudo completar la compra.' };
  }
  return { ok: true, data: data as MarketPurchaseReceiptDto };
}

export interface ChatMessageDto {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export async function fetchGuildMessages(guildId: string): Promise<DomainResult<ChatMessageDto[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase
    .from('guild_messages')
    .select('id, sender_id, body, created_at')
    .eq('guild_id', guildId)
    .order('created_at', { ascending: false })
    .limit(40);

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: ((data ?? []) as ChatMessageDto[]).reverse() };
}

export async function sendGuildMessage(
  guildId: string,
  senderId: string,
  body: string
): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const clean = body.trim();
  if (!clean) return { ok: false, error: 'Escribe un mensaje.' };
  const { error } = await supabase
    .from('guild_messages')
    .insert({ guild_id: guildId, sender_id: senderId, body: clean });

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

export async function fetchCoopRunMessages(runId: string): Promise<DomainResult<ChatMessageDto[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase
    .from('coop_run_messages')
    .select('id, sender_id, body, created_at')
    .eq('run_id', runId)
    .order('created_at', { ascending: false })
    .limit(40);

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: ((data ?? []) as ChatMessageDto[]).reverse() };
}

export async function sendCoopRunMessage(
  runId: string,
  senderId: string,
  body: string
): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const clean = body.trim();
  if (!clean) return { ok: false, error: 'Escribe un mensaje.' };
  const { error } = await supabase
    .from('coop_run_messages')
    .insert({ run_id: runId, sender_id: senderId, body: clean });

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}
