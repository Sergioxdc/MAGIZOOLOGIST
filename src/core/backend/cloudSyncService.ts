import { GAME_RULES } from '@/core/constants/gameRules';
import type {
  BestiaryDiscoveryMap,
  CreatureCharacteristics,
  CreatureInstance,
  CreaturePersonality,
  DiscoveryRarity,
  DomainResult,
  ExpeditionsModuleState,
  ExplorationModuleState,
  IdleModuleState,
  IncubationModuleState,
  InventoryModuleState,
  SanctuaryState,
} from '@/core/types';
import { getSpeciesById } from '@/data/creatures';
import { getSupabaseClient } from './supabaseClient';

export type CloudModuleKey =
  | 'sanctuary'
  | 'inventory'
  | 'exploration'
  | 'idle'
  | 'incubation'
  | 'expeditions'
  | 'bestiary';

export interface CloudProfileRow {
  id: string;
  username: string;
  display_name: string;
  avatar_key: string;
  sanctuary_name: string;
  discovery_count: number;
  allow_friend_requests: boolean;
  allow_sanctuary_visits: boolean;
  show_online_status: boolean;
  created_at: string;
  updated_at: string;
}

interface CloudCreatureRow {
  id: string;
  owner_id: string;
  species_id: string;
  nickname: string | null;
  level: number;
  experience: number;
  rarity: DiscoveryRarity;
  is_variocolor: boolean;
  base_characteristics: CreatureCharacteristics;
  individual_offsets: CreatureCharacteristics;
  personality: CreaturePersonality;
  affinity_with_keeper: number;
  assigned_habitat_id: string | null;
  assignment_status: CreatureInstance['assignment']['status'];
  assignment_ref_id: string | null;
  obtained_location: string | null;
  obtained_at: string;
  schema_version: number;
  updated_at: string;
}

export interface RemoteModuleSnapshot {
  module_key: CloudModuleKey;
  payload: unknown;
  updated_at: string;
  schema_version: number;
}

export interface FullCloudSavePayload {
  creatures: CreatureInstance[];
  bestiary: BestiaryDiscoveryMap | null;
  sanctuary: SanctuaryState | null;
  inventory: InventoryModuleState | null;
  exploration: ExplorationModuleState | null;
  idle: IdleModuleState | null;
  incubation: IncubationModuleState | null;
  expeditions: ExpeditionsModuleState | null;
  moduleKeysPresent: CloudModuleKey[];
  latestUpdatedAt: string | null;
}

function sanitizeUsername(raw: string, userId: string): string {
  const base = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 16);
  const prefix = base.length >= 3 ? base : 'mago';
  const suffix = userId.replace(/-/g, '').slice(0, 6);
  return `${prefix}_${suffix}`;
}

function toCloudCreatureId(userId: string, localId: string): string {
  const prefix = `${userId.slice(0, 8)}-`;
  return localId.startsWith(prefix) ? localId : `${prefix}${localId}`;
}

function fromCloudCreatureId(userId: string, cloudId: string): string {
  const prefix = `${userId.slice(0, 8)}-`;
  return cloudId.startsWith(prefix) ? cloudId.slice(prefix.length) : cloudId;
}

function mapDbCreatureToInstance(row: CloudCreatureRow, userId: string): CreatureInstance {
  const species = getSpeciesById(row.species_id);
  const restoredId = fromCloudCreatureId(userId, row.id);

  return {
    id: restoredId,
    ownerId: row.owner_id,
    schemaVersion: row.schema_version,
    updatedAt: row.updated_at,
    speciesId: row.species_id,
    speciesName: species?.name ?? row.species_id,
    nickname: row.nickname ?? undefined,
    level: row.level,
    experience: row.experience,
    rarity: row.rarity,
    isVariocolor: row.is_variocolor,
    baseCharacteristics: row.base_characteristics,
    individualOffsets: row.individual_offsets,
    personality: row.personality,
    naturalAbilities: species ? [...species.naturalAbilities] : [],
    specialties: species ? [...species.specialties] : [],
    affinityWithKeeper: row.affinity_with_keeper,
    wellbeing: 100,
    obtainedAt: row.obtained_at,
    obtainedLocationLabel: row.obtained_location ?? undefined,
    assignedHabitatId: row.assigned_habitat_id ?? undefined,
    assignment: {
      status: row.assignment_status,
      activityId:
        row.assignment_status === 'en_actividad_idle' ? row.assignment_ref_id ?? undefined : undefined,
      expeditionId:
        row.assignment_status === 'en_expedicion' ? row.assignment_ref_id ?? undefined : undefined,
    },
    progressionHistory: [],
  };
}

/** Consulta la hora autoritativa del servidor mediante la RPC `get_server_time()`. */
export async function fetchServerTimeIso(): Promise<DomainResult<string>> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase no está configurado.' };
  }

  const { data, error } = await supabase.rpc('get_server_time');
  if (error || typeof data !== 'string') {
    return { ok: false, error: error?.message ?? 'No se pudo consultar la hora del servidor.' };
  }
  return { ok: true, data };
}

/**
 * Obtiene o crea automáticamente el perfil en `public.profiles` para el usuario autenticado.
 */
export async function ensurePlayerProfile(
  userId: string,
  preferredDisplayName: string,
  preferredSanctuaryName: string
): Promise<DomainResult<CloudProfileRow>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data: existing, error: selectErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (selectErr) return { ok: false, error: selectErr.message };
  if (existing) return { ok: true, data: existing as CloudProfileRow };

  const safeDisplay = preferredDisplayName.trim().slice(0, 40) || 'Guardabosques';
  const safeSanctuary = preferredSanctuaryName.trim().slice(0, 48) || 'Claro de las Linternas';
  const uniqueUsername = sanitizeUsername(safeDisplay, userId);

  const { data: inserted, error: insertErr } = await supabase
    .from('profiles')
    .insert({
      id: userId,
      username: uniqueUsername,
      display_name: safeDisplay,
      sanctuary_name: safeSanctuary,
    })
    .select('*')
    .single();

  if (insertErr) return { ok: false, error: insertErr.message };
  return { ok: true, data: inserted as CloudProfileRow };
}

export async function updateCloudProfileNames(
  userId: string,
  displayName: string,
  sanctuaryName: string
): Promise<DomainResult<CloudProfileRow>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { data, error } = await supabase
    .from('profiles')
    .update({
      display_name: displayName.trim().slice(0, 40) || 'Guardabosques',
      sanctuary_name: sanctuaryName.trim().slice(0, 48) || 'Claro de las Linternas',
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: data as CloudProfileRow };
}

/** Guarda un módulo individual en `player_module_states` con `server_now`. */
export async function upsertCloudModuleState(
  userId: string,
  moduleKey: CloudModuleKey,
  payload: unknown,
  serverNowIso: string
): Promise<DomainResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const { error } = await supabase.from('player_module_states').upsert(
    {
      owner_id: userId,
      module_key: moduleKey,
      payload,
      schema_version: GAME_RULES.SCHEMA_VERSION,
      last_server_check_at: serverNowIso,
      updated_at: serverNowIso,
    },
    { onConflict: 'owner_id,module_key' }
  );

  if (error) return { ok: false, error: error.message };
  return { ok: true, data: true };
}

/** Guarda la colección de criaturas en `public.creatures` asignadas a `userId`. */
export async function syncCreaturesToCloud(
  userId: string,
  creatures: readonly CreatureInstance[],
  serverNowIso: string
): Promise<DomainResult<number>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };
  if (creatures.length === 0) return { ok: true, data: 0 };

  const rows = creatures.map((c) => ({
    id: toCloudCreatureId(userId, c.id),
    owner_id: userId,
    species_id: c.speciesId,
    nickname: c.nickname ?? null,
    level: c.level,
    experience: c.experience,
    rarity: c.rarity,
    is_variocolor: c.isVariocolor,
    base_characteristics: c.baseCharacteristics,
    individual_offsets: c.individualOffsets,
    personality: c.personality,
    affinity_with_keeper: c.affinityWithKeeper,
    assigned_habitat_id: c.assignedHabitatId ?? null,
    assignment_status: c.assignment.status,
    assignment_ref_id: c.assignment.activityId ?? c.assignment.expeditionId ?? null,
    obtained_location: c.obtainedLocationLabel ?? null,
    obtained_at: c.obtainedAt,
    schema_version: GAME_RULES.SCHEMA_VERSION,
    updated_at: serverNowIso,
  }));

  const { error } = await supabase.from('creatures').upsert(rows, { onConflict: 'id' });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: rows.length };
}

/** Consulta y mapea el estado remoto completo del usuario autenticado (protegido por RLS). */
export async function fetchFullCloudSave(
  userId: string
): Promise<DomainResult<FullCloudSavePayload>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const [modulesRes, creaturesRes] = await Promise.all([
    supabase
      .from('player_module_states')
      .select('module_key, payload, updated_at, schema_version')
      .eq('owner_id', userId),
    supabase.from('creatures').select('*').eq('owner_id', userId),
  ]);

  if (modulesRes.error) return { ok: false, error: modulesRes.error.message };
  if (creaturesRes.error) return { ok: false, error: creaturesRes.error.message };

  const byKey = new Map<CloudModuleKey, RemoteModuleSnapshot>();
  let latestUpdatedAt: string | null = null;
  for (const row of (modulesRes.data ?? []) as RemoteModuleSnapshot[]) {
    byKey.set(row.module_key, row);
    if (!latestUpdatedAt || row.updated_at > latestUpdatedAt) {
      latestUpdatedAt = row.updated_at;
    }
  }

  const creatures = ((creaturesRes.data ?? []) as CloudCreatureRow[]).map((row) =>
    mapDbCreatureToInstance(row, userId)
  );

  return {
    ok: true,
    data: {
      creatures,
      bestiary: (byKey.get('bestiary')?.payload as BestiaryDiscoveryMap) ?? null,
      sanctuary: (byKey.get('sanctuary')?.payload as SanctuaryState) ?? null,
      inventory: (byKey.get('inventory')?.payload as InventoryModuleState) ?? null,
      exploration: (byKey.get('exploration')?.payload as ExplorationModuleState) ?? null,
      idle: (byKey.get('idle')?.payload as IdleModuleState) ?? null,
      incubation: (byKey.get('incubation')?.payload as IncubationModuleState) ?? null,
      expeditions: (byKey.get('expeditions')?.payload as ExpeditionsModuleState) ?? null,
      moduleKeysPresent: Array.from(byKey.keys()),
      latestUpdatedAt,
    },
  };
}

/** Comprueba si el servidor ya tiene una partida guardada para este usuario. */
export async function checkCloudSaveExists(
  userId: string
): Promise<DomainResult<{ hasSave: boolean; moduleCount: number; creatureCount: number; latestUpdatedAt: string | null }>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };

  const [modulesRes, creaturesRes] = await Promise.all([
    supabase
      .from('player_module_states')
      .select('module_key, updated_at')
      .eq('owner_id', userId),
    supabase
      .from('creatures')
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', userId),
  ]);

  if (modulesRes.error) return { ok: false, error: modulesRes.error.message };
  if (creaturesRes.error) return { ok: false, error: creaturesRes.error.message };

  const rows = modulesRes.data ?? [];
  let latestUpdatedAt: string | null = null;
  for (const r of rows) {
    if (!latestUpdatedAt || r.updated_at > latestUpdatedAt) {
      latestUpdatedAt = r.updated_at;
    }
  }

  const creatureCount = creaturesRes.count ?? 0;
  return {
    ok: true,
    data: {
      hasSave: rows.length > 0 || creatureCount > 0,
      moduleCount: rows.length,
      creatureCount,
      latestUpdatedAt,
    },
  };
}
