import type { DiscoveryRarity, EntityId, IsoTimestamp } from './common';
import type { CreatureCharacteristics } from './creature';

export type EggDiscoveryStatus = 'sin_identificar' | 'descubierto';

export type EggIncubationStatus =
  | 'disponible_incubar'
  | 'en_incubacion'
  | 'listo_eclosionar'
  | 'eclosionado';

/** Condiciones ambientales configurables de incubación (1..5). */
export interface IncubationConditions {
  temperature: number;
  humidity: number;
  light: number;
  calm: number;
  vegetation: number;
  magicEnergy: number;
}

/**
 * Entidad propia de huevo mágico, diferenciada de las criaturas adultas.
 * Totalmente independiente de las colas de actividades Idle convencionales.
 */
export interface EggInstance {
  id: EntityId;
  speciesId: EntityId;
  /** Posibles especies que puede contener el huevo antes de incubarse (Documento Maestro §9.2). */
  possibleSpeciesIds?: EntityId[];
  /** Las criaturas de huevos especiales son exclusivas y no intercambiables (§9.2). */
  isTradeable?: false;
  isIdentified: boolean;
  rarity: DiscoveryRarity;
  isVariocolor: boolean;
  discoveryStatus: EggDiscoveryStatus;
  incubationStatus: EggIncubationStatus;
  originRegionId: EntityId;
  originZoneId?: EntityId;
  originLabel: string;
  hintDescription: string;
  discoveredAt: IsoTimestamp;
  requiredIncubationSeconds: number;
  effectiveIncubationSeconds: number;
  elapsedIncubationSeconds: number;
  inheritedOffsets: CreatureCharacteristics;
  hatchedCreatureId?: EntityId;
  hatchedAt?: IsoTimestamp;
}

export interface IncubatorSlot {
  id: EntityId;
  name: string;
  description: string;
  level: number;
  isUnlocked: boolean;
  conditions: IncubationConditions;
  eggId: EntityId | null;
  caretakerCreatureId: EntityId | null;
  startedAt: IsoTimestamp | null;
  completedAt: IsoTimestamp | null;
}

export interface IncubationOfflineSummary {
  elapsedSeconds: number;
  effectiveSeconds: number;
  capHours: number;
  wasCappedAtEightHours: boolean;
  progressedEggs: number;
  readyEggs: number;
  calculatedAt: IsoTimestamp;
}

export interface IncubationModuleState {
  eggs: EggInstance[];
  incubators: IncubatorSlot[];
  hatchedEggIds: EntityId[];
  lastIncubationCheckAt: IsoTimestamp;
  lastOfflineSummary: IncubationOfflineSummary | null;
  offlineCapHours: number;
}
