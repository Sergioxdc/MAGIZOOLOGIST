import type { EntityId, IsoTimestamp } from './common';
import type { CharacteristicKey } from './creature';

export type ExpeditionTypeId =
  | 'exploracion_territorio'
  | 'busqueda_criaturas'
  | 'investigacion_anomalias'
  | 'recuperacion_objetos'
  | 'reconocimiento_lugares'
  | 'investigacion_rastros'
  | 'especial';

export type ExpeditionStatus =
  | 'en_curso'
  | 'pendiente_reclamar'
  | 'completada';

export type ExpeditionOutcomeKind =
  | 'exito_completo'
  | 'exito_parcial'
  | 'descubrimiento_inesperado';

export interface ExpeditionRewardBundle {
  playerXp: number;
  creatureXp: number;
  knowledgePoints: number;
  items: { itemId: EntityId; label: string; quantity: number }[];
  possibleEggSpeciesId?: EntityId;
  eggChance?: number;
}

/** Contrato futuro para mazmorras con varias etapas (sin implementar aún). */
export interface DungeonStageDefinition {
  id: EntityId;
  order: number;
  name: string;
  recommendedCharacteristics: CharacteristicKey[];
  description: string;
}

/** Contrato futuro para cooperación multijugador (2–4 jugadores, sin implementar aún). */
export interface CooperativeExpeditionMeta {
  minPlayers: number;
  maxPlayers: number;
  maxCreaturesPerPlayer: number;
  supportsSharedDiscoveries: boolean;
}

export interface ExpeditionDefinition {
  id: EntityId;
  type: ExpeditionTypeId;
  name: string;
  description: string;
  regionId: EntityId;
  zoneId: EntityId;
  locationLabel: string;
  difficultyLabel: 'Accesible' | 'Moderada' | 'Exigente' | 'Especial';
  difficultyScore: number; // 0.25..0.85
  durationSeconds: number;
  minCreatures: number;
  maxCreatures: number;
  recommendedCharacteristics: CharacteristicKey[];
  preferredAbilityTags: string[];
  requirementNote: string;
  discoveryHints: string[];
  baseRewards: ExpeditionRewardBundle;
  /** Preparación para futuras mazmorras de varias etapas. */
  futureStages?: DungeonStageDefinition[];
  /** Preparación para futura cooperación (2–4 jugadores). */
  futureCoop?: CooperativeExpeditionMeta;
}

export interface TeamCompatibilityPair {
  creatureAId: EntityId;
  creatureBId: EntityId;
  speciesAName: string;
  speciesBName: string;
  affinity: 'armonia' | 'neutral' | 'cautela';
  reason: string;
}

export interface TeamSynergyReport {
  teamSize: number;
  uniqueSpeciesCount: number;
  totalEffectiveStats: number;
  recommendedStatCoverage: number; // 0..1
  abilityMatches: number;
  compatibilityPairs: TeamCompatibilityPair[];
  harmoniousPairs: number;
  cautionPairs: number;
  duplicatePenalty: number;
  synergyBonus: number; // acotado
  teamRating: number; // 0..100
  highlights: string[];
}

export interface ExpeditionDiscoveryEvent {
  id: EntityId;
  kind: 'zona' | 'rastro' | 'material' | 'huevo' | 'anomalia' | 'bestiario';
  title: string;
  detail: string;
}

export interface ActiveExpeditionRun {
  id: EntityId;
  expeditionId: EntityId;
  name: string;
  type: ExpeditionTypeId;
  regionId: EntityId;
  zoneId: EntityId;
  locationLabel: string;
  assignedCreatureIds: EntityId[];
  teamRating: number;
  synergyBonus: number;
  startedAt: IsoTimestamp;
  durationSeconds: number;
  elapsedSeconds: number;
  status: ExpeditionStatus;
  outcome?: ExpeditionOutcomeKind;
  discoveries: ExpeditionDiscoveryEvent[];
  rewards: ExpeditionRewardBundle;
  completedAt?: IsoTimestamp;
  claimedAt?: IsoTimestamp;
}

export interface ExpeditionHistoryEntry {
  id: EntityId;
  runId: EntityId;
  expeditionId: EntityId;
  name: string;
  locationLabel: string;
  assignedCreatureIds: EntityId[];
  outcome: ExpeditionOutcomeKind;
  teamRating: number;
  rewards: ExpeditionRewardBundle;
  discoveries: ExpeditionDiscoveryEvent[];
  completedAt: IsoTimestamp;
  claimedAt: IsoTimestamp;
}

/** Contrato futuro para equipos favoritos guardados. */
export interface SavedExpeditionTeamPreset {
  id: EntityId;
  name: string;
  creatureIds: EntityId[];
}

export interface ExpeditionsModuleState {
  activeRuns: ActiveExpeditionRun[];
  claimedRunIds: EntityId[];
  history: ExpeditionHistoryEntry[];
  savedTeamPresets: SavedExpeditionTeamPreset[];
  lastExpeditionCheckAt: IsoTimestamp;
  offlineCapHours: number;
}
