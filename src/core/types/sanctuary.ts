import type { EntityId, IsoTimestamp, SyncMetadata } from './common';

export type HabitatTypeId =
  | 'claro_natural'
  | 'refugio_boscoso'
  | 'gruta_rocosa'
  | 'estanque_magico'
  | 'refugio_nocturno';

export type HabitatCompatibilityLevel = 'ideal' | 'compatible' | 'incomoda';

/** Configuración de alimentación automatizable por hábitat (Documento Maestro v1.0 §6.4). */
export interface HabitatFeedingConfig {
  autoFeedEnabled: boolean;
  foodId: FoodTypeId;
  /** Unidades consumidas por criatura en cada periodo. */
  unitsPerCreaturePerCycle: number;
  /** Duración del periodo de alimentación en segundos. */
  cycleSeconds: number;
  lastFedAt: IsoTimestamp;
  /** Si es false, las criaturas del hábitat dejan de ganar XP pero siguen trabajando. */
  isFed: boolean;
}

export interface SanctuaryHabitat {
  id: EntityId;
  type: HabitatTypeId;
  name: string;
  description: string;
  ambientConditions: string;
  gradientBg: string;
  accentColor: string;
  capacity: number;
  upgradeLevel: number;
  preferredSpeciesIds: EntityId[];
  compatibleSpeciesIds: EntityId[];
  residentCreatureIds: EntityId[];
  harmonyLevel: number; // 0..100
  /** Alimentación automatizable por hábitat (único cuidado básico según §6.4). */
  feedingConfig?: HabitatFeedingConfig;
}

export type FoodTypeId =
  | 'frutas'
  | 'bayas'
  | 'semillas'
  | 'hongos'
  | 'nectar'
  | 'especial';

export interface FoodDefinition {
  id: FoodTypeId;
  name: string;
  description: string;
  hungerRestore: number;
  happinessBonus: number;
  energyBonus: number;
  affinityBonus: number;
  preferredSpeciesIds: EntityId[];
  defaultDemoQuantity: number;
}

export type CareActionType =
  | 'alimentar'
  | 'acariciar'
  | 'jugar'
  | 'cepillar'
  | 'revisar'
  | 'descansar'
  | 'observar';

/**
 * Indicadores de bienestar individuales (separados de stats base y multiplicador variocolor ×2).
 * Nota: `affinityWithKeeper` vive directamente en `CreatureInstance` para no duplicar datos.
 */
export interface CreatureWellbeingState {
  creatureId: EntityId;
  /** 0 (hambrienta) .. 100 (saciada). */
  hunger: number;
  /** 0 (triste) .. 100 (radiante). */
  happiness: number;
  /** 0 (cansada) .. 100 (descansada). */
  energy: number;
  /** 0 (indispuesta) .. 100 (óptima). Nunca muere ni sufre daño irreversible. */
  health: number;
  isResting: boolean;
  lastUpdatedAt: IsoTimestamp;
}

export type FacilityId =
  | 'enfermeria'
  | 'incubadoras'
  | 'laboratorio'
  | 'herbolario'
  | 'almacen'
  | 'entrenamiento'
  | 'recintos_especiales';

export interface SanctuaryFacility {
  id: FacilityId;
  name: string;
  description: string;
  level: number;
  statusLabel: string;
  note: string;
}

export interface CareRecord {
  id: EntityId;
  creatureId: EntityId;
  actionType: CareActionType;
  foodId?: FoodTypeId;
  note: string;
  performedAt: IsoTimestamp;
}

export interface SanctuaryState extends SyncMetadata {
  id: EntityId;
  name: string;
  level: number;
  habitats: SanctuaryHabitat[];
  facilities: SanctuaryFacility[];
  wellbeingByCreature: Record<EntityId, CreatureWellbeingState>;
  demoFoodInventory: Record<FoodTypeId, number>;
  careHistory: CareRecord[];
  atmosphereLevel: number;
  lastVisitedAt: IsoTimestamp;
}
