import type { EntityId, IsoTimestamp } from './common';
import type { CharacteristicKey, CreatureInstance, CreaturesModuleState } from './creature';
import type { ExpeditionsModuleState } from './expedition';
import type { ExplorationModuleState } from './exploration';
import type { IdleModuleState } from './idle';
import type { IncubationModuleState } from './incubation';
import type { InventoryModuleState } from './inventory';
import type { SanctuaryState } from './sanctuary';

/**
 * Contratos del sistema backend, social y multijugador (Fase 9).
 * Sin acoplamiento rígido a un proveedor; preparados para Supabase (Postgres + Auth + RLS + RPC).
 */
export type ConnectionMode = 'local_offline' | 'connecting' | 'online_synced';

export type OnlinePresenceStatus = 'offline' | 'online' | 'en_expedicion';

export interface AuthSession {
  userId: EntityId | null;
  mode: ConnectionMode;
  lastSyncedAt: IsoTimestamp | null;
}

export interface SyncEnvelope<TPayload> {
  entityType: string;
  entityId: EntityId;
  ownerId: EntityId;
  schemaVersion: number;
  clientTimestamp: IsoTimestamp;
  payload: TPayload;
}

export interface PrivacySettings {
  allowFriendRequests: boolean;
  allowSanctuaryVisits: boolean;
  showOnlineStatus: boolean;
}

export interface PublicPlayerProfile {
  id: EntityId;
  username: string;
  displayName: string;
  avatarKey: string;
  sanctuaryName: string;
  createdAt: IsoTimestamp;
  presence: OnlinePresenceStatus;
  discoveryCount: number;
  privacy: PrivacySettings;
}

export type FriendshipStatus = 'pendiente' | 'aceptada' | 'rechazada' | 'cancelada';

export interface FriendshipRecord {
  id: EntityId;
  requesterId: EntityId;
  addresseeId: EntityId;
  status: FriendshipStatus;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

/** Instantánea de solo lectura para visitar el santuario de un amigo. */
export interface SanctuaryVisitSnapshot {
  ownerProfile: PublicPlayerProfile;
  sanctuaryLevel: number;
  habitats: {
    id: EntityId;
    name: string;
    upgradeLevel: number;
    capacity: number;
    residentSummaries: {
      id: EntityId;
      speciesId: string;
      speciesName: string;
      nickname?: string;
      level: number;
      isVariocolor: boolean;
    }[];
  }[];
  facilitiesCount: number;
  fetchedAt: IsoTimestamp;
  readonly: true;
}

/** Grupos cooperativos de 2–4 jugadores. */
export interface CoopGroupMember {
  playerId: EntityId;
  username: string;
  role: 'lider' | 'integrante';
  joinedAt: IsoTimestamp;
  committedCreatureIds: EntityId[];
  isReady: boolean;
}

export interface CoopGroup {
  id: EntityId;
  name: string;
  leaderId: EntityId;
  maxMembers: 4;
  status: 'abierto' | 'en_actividad' | 'cerrado';
  members: CoopGroupMember[];
  createdAt: IsoTimestamp;
}

/** Mazmorras cooperativas por etapas (sin elementos ni roles fijos). */
export interface DungeonStageOption {
  id: EntityId;
  label: string;
  description: string;
  requiredCharacteristics: CharacteristicKey[];
  preferredAbilityTags: string[];
  difficultyScore: number;
  rewardMultiplier: number;
}

export interface CooperativeDungeonStage {
  id: EntityId;
  order: number;
  name: string;
  narrative: string;
  options: DungeonStageOption[];
}

export interface CooperativeDungeonDefinition {
  id: EntityId;
  name: string;
  regionId: EntityId;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  maxCreaturesPerPlayer: number;
  stages: CooperativeDungeonStage[];
}

export interface DungeonStageOutcome {
  stageId: EntityId;
  selectedOptionId: EntityId;
  outcome: 'exito_completo' | 'exito_parcial';
  score: number;
  summary: string;
}

/** Intercambios atómicos de criaturas entre dos jugadores. */
export type TradeStatus =
  | 'propuesto'
  | 'aceptado_pendiente_confirmacion'
  | 'completado'
  | 'rechazado'
  | 'cancelado';

export interface CreatureTradeProposal {
  id: EntityId;
  proposerId: EntityId;
  recipientId: EntityId;
  proposerCreatureId: EntityId;
  recipientCreatureId: EntityId;
  proposerConfirmed: boolean;
  recipientConfirmed: boolean;
  status: TradeStatus;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
  completedAt?: IsoTimestamp;
}

/** Notificaciones internas de la aplicación (no push). */
export type InternalNotificationType =
  | 'solicitud_amistad'
  | 'invitacion_grupo'
  | 'resultado_cooperativo'
  | 'propuesta_intercambio'
  | 'confirmacion_intercambio';

export interface InternalNotification {
  id: EntityId;
  recipientId: EntityId;
  type: InternalNotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: IsoTimestamp;
}

/** Instantánea segura para migración local → cuenta remota. */
export interface LocalMigrationSnapshot {
  schemaVersion: number;
  exportedAt: IsoTimestamp;
  sourceOwnerId: EntityId;
  isDemoData: boolean;
  creatures: CreaturesModuleState;
  sanctuary: SanctuaryState | null;
  inventory: InventoryModuleState | null;
  exploration: ExplorationModuleState | null;
  idle: IdleModuleState | null;
  incubation: IncubationModuleState | null;
  expeditions: ExpeditionsModuleState | null;
}

export interface MigrationSummary {
  totalCreatures: number;
  variocolorCount: number;
  eggsCount: number;
  equipmentCount: number;
  materialStacksCount: number;
  discoveredZonesCount: number;
  hasActiveIdleTasks: boolean;
  hasActiveExpeditions: boolean;
  containsDemoIds: boolean;
}

export interface MigrationResult {
  ok: boolean;
  status: 'requiere_backend' | 'migrado' | 'conflicto_servidor' | 'error';
  message: string;
}

export interface TradeValidationResult {
  ok: boolean;
  error?: string;
}

export interface ServerAuthorityAdapter {
  getServerTimeIso: () => Promise<IsoTimestamp>;
  migrateLocalSnapshot: (
    snapshot: LocalMigrationSnapshot,
    confirmOverwrite: boolean
  ) => Promise<MigrationResult>;
  validateCreatureTrade: (
    proposerCreature: CreatureInstance,
    recipientCreature: CreatureInstance
  ) => TradeValidationResult;
}

/**
 * Gremios (Documento Maestro v1.0 §14.3):
 * - Máximo 30 jugadores.
 * - 4 rangos: líder, oficial, veterano, miembro.
 * - Sin guerras entre gremios ni clasificaciones competitivas obligatorias.
 */
export type GuildRole = 'lider' | 'oficial' | 'veterano' | 'miembro';

export interface GuildMemberInfo {
  playerId: EntityId;
  username: string;
  role: GuildRole;
  joinedAt: IsoTimestamp;
}

export interface GuildSummary {
  id: EntityId;
  name: string;
  description: string;
  leaderId: EntityId;
  maxMembers: 30;
  memberCount: number;
  level: number;
  createdAt: IsoTimestamp;
}

/**
 * Mercado público y comercio de objetos + moneda (§11).
 * - Los objetos exclusivos de eventos o huevos especiales (`isTradeable: false`) quedan excluidos.
 * - Comisiones variables por categoría con importe neto visible.
 */
export interface MarketListing {
  id: EntityId;
  sellerId: EntityId;
  sellerUsername: string;
  itemId: EntityId;
  quantity: number;
  unitPrice: number;
  commissionRate: number;
  netSellerUnitAmount: number;
  rarity: string;
  quality: 'normal' | 'buena' | 'excelente';
  status: 'activa' | 'agotada' | 'caducada' | 'retirada';
  expiresAt: IsoTimestamp;
  createdAt: IsoTimestamp;
}

export interface DirectItemCurrencyTradeProposal {
  id: EntityId;
  proposerId: EntityId;
  recipientId: EntityId;
  proposerItems: { itemId: EntityId; quantity: number }[];
  proposerCurrency: number;
  recipientItems: { itemId: EntityId; quantity: number }[];
  recipientCurrency: number;
  proposerConfirmed: boolean;
  recipientConfirmed: boolean;
  status: TradeStatus;
  createdAt: IsoTimestamp;
}
