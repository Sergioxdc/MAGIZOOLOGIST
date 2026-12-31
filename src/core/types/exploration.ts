import type { EntityId, IsoTimestamp } from './common';

export type ClueType =
  | 'huellas'
  | 'pelos_plumas'
  | 'restos_comida'
  | 'marcas_arbol'
  | 'sonidos'
  | 'objetos_desplazados'
  | 'energia_magica'
  | 'nido'
  | 'refugio';

export type WildBehaviorType =
  | 'curiosa'
  | 'oculta'
  | 'esquiva'
  | 'observadora'
  | 'defensiva'
  | 'atraida';

export type CaptureMethodId =
  | 'aproximacion_suave'
  | 'cebo_atractivo'
  | 'preparacion_entorno'
  | 'tranquilizacion'
  | 'herramienta_captura';

export interface RegionUnlockRequirement {
  label: string;
  requiredZonesDiscovered?: number;
  requiredCluesInvestigated?: number;
  requiresFutureResearch?: boolean;
}

export interface WorldRegion {
  id: EntityId;
  name: string;
  subtitle: string;
  description: string;
  difficultyLabel: string;
  accentColor: string;
  gradientBg: string;
  illustrationSrc?: string;
  isImplemented: boolean;
  isUnlockedByDefault: boolean;
  unlockRequirement?: RegionUnlockRequirement;
  potentialSpeciesIds: EntityId[];
  resourceHints: string[];
  specialPlaceHint: string;
  nestHint: string;
  explorationCondition: string;
}

export interface TrackingClue {
  id: EntityId;
  zoneId: EntityId;
  type: ClueType;
  title: string;
  discoveryText: string;
  investigatedText: string;
  hintedSpeciesId: EntityId;
}

export interface ZoneSecretPlace {
  id: EntityId;
  name: string;
  description: string;
}

export interface ZoneEncounterPoolEntry {
  speciesId: EntityId;
  weight: number;
  defaultBehavior: WildBehaviorType;
  preferredToolIds: EntityId[];
  preferredMethods: CaptureMethodId[];
  baseCaptureDifficulty: number; // 0.15 (muy accesible) .. 0.85 (muy difícil)
  behaviorNote: string;
}

export interface ExplorationZone {
  id: EntityId;
  regionId: EntityId;
  name: string;
  subtitle: string;
  description: string;
  difficultyLabel: string;
  /** Coordenadas porcentuales (0..100) sobre el mapa ilustrado de la región. */
  mapX: number;
  mapY: number;
  accentColor: string;
  resourceNames: string[];
  nestNote?: string;
  clues: TrackingClue[];
  secretPlace: ZoneSecretPlace;
  encounterPool: ZoneEncounterPoolEntry[];
}

export interface CaptureToolDefinition {
  id: EntityId;
  name: string;
  category: 'cebo' | 'atraccion' | 'tranquilizacion' | 'herramienta';
  description: string;
  defaultQuantityDemo: number;
  compatibleMethod: CaptureMethodId;
  affinitySpeciesIds: EntityId[];
  baseBonus: number; // Bono de probabilidad base (0.08..0.28)
  alertDelta: number; // Cambio en el nivel de alerta (-25..+20)
}

export interface WildEncounter {
  id: EntityId;
  regionId: EntityId;
  zoneId: EntityId;
  speciesId: EntityId;
  isVariocolor: boolean;
  behavior: WildBehaviorType;
  behaviorNote: string;
  /** 0 (serena) .. 100 (a punto de huir). */
  alertLevel: number;
  captureDifficulty: number;
  preferredToolIds: EntityId[];
  preferredMethods: CaptureMethodId[];
  clueBonus: number;
  environmentPrepared: boolean;
  attemptCount: number;
  status: 'activo' | 'capturada' | 'huida';
  lastMessage: string;
  startedAt: IsoTimestamp;
  capturedCreatureId?: EntityId;
}

export interface ExplorationLogEntry {
  id: EntityId;
  timestamp: IsoTimestamp;
  zoneId: EntityId;
  kind: 'pista' | 'secreto' | 'recurso' | 'encuentro' | 'captura' | 'huida';
  title: string;
  detail: string;
}

export interface ExplorationModuleState {
  unlockedRegionIds: EntityId[];
  discoveredZoneIds: EntityId[];
  foundClueIds: EntityId[];
  investigatedClueIds: EntityId[];
  discoveredSecretIds: EntityId[];
  claimedEncounterIds: EntityId[];
  explorationsCount: number;
  demoToolsInventory: Record<EntityId, number>;
  activeEncounter: WildEncounter | null;
  recentLogs: ExplorationLogEntry[];
}
