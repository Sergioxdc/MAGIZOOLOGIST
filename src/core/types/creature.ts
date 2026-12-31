import type { DiscoveryRarity, EntityId, IsoTimestamp, SyncMetadata } from './common';
import type { DepartmentId } from './idle';

/**
 * Las 6 características individuales definitivas de una criatura.
 * Deliberadamente libres de elementos y roles/clases fijas de combate.
 */
export interface CreatureCharacteristics {
  fuerza: number;
  resistencia: number;
  velocidad: number;
  inteligencia: number;
  percepcion: number;
  afinidadMagica: number;
}

export type CharacteristicKey = keyof CreatureCharacteristics;

export interface NaturalAbility {
  id: EntityId;
  name: string;
  description: string;
  /** Etiqueta funcional para futuros motores (ej. "deteccion", "escalada", "materiales"). */
  utilityTag: string;
  /** Rareza genética de la habilidad, independiente de su potencia (Documento Maestro §3.7). */
  geneticRarity?: DiscoveryRarity;
  /** Potencial individual visible para el jugador (0..100). */
  potential?: number;
}

export interface CreatureSpecialty {
  id: EntityId;
  name: string;
  description: string;
}

export interface CreaturePersonality {
  id: EntityId;
  name: string;
  temperament: string;
  behavioralNote: string;
}

/** Compatibilidad entre especies/comportamientos para el futuro cálculo de sinergias. */
export interface SynergyTag {
  id: EntityId;
  category: 'comportamiento' | 'especialidad' | 'caracteristica' | 'especie';
  label: string;
}

/** Relación de compatibilidad directa entre dos especies. */
export interface SpeciesCompatibility {
  speciesId: EntityId;
  affinity: 'armonia' | 'neutral' | 'cautela';
  reason: string;
}

/** Estado de disponibilidad de una criatura para evitar asignaciones duplicadas. */
export type CreatureAvailabilityStatus =
  | 'disponible'
  | 'en_actividad_idle'
  | 'en_expedicion'
  | 'en_descanso';

export interface CreatureAssignment {
  status: CreatureAvailabilityStatus;
  departmentId?: DepartmentId;
  activityId?: EntityId;
  expeditionId?: EntityId;
}

/** Registro histórico básico de la progresión individual de un ejemplar. */
export interface ProgressionHistoryEntry {
  id: EntityId;
  timestamp: IsoTimestamp;
  event: 'obtencion' | 'experiencia' | 'subida_nivel';
  levelAfter: number;
  xpGained: number;
  note: string;
}

/** Definición estática de una especie en el bestiario. */
export interface CreatureSpecies {
  id: EntityId;
  codexNumber: number;
  name: string;
  title: string;
  rarity: DiscoveryRarity;
  habitatLabel: string;
  description: string;
  variocolorNote: string;
  baseCharacteristics: CreatureCharacteristics;
  /** Crecimiento base por nivel adicional (antes de aplicar multiplicador variocolor). */
  growthPerLevel: CreatureCharacteristics;
  naturalAbilities: NaturalAbility[];
  specialties: CreatureSpecialty[];
  possiblePersonalities: CreaturePersonality[];
  synergyTags: SynergyTag[];
  compatibilities: SpeciesCompatibility[];
  illustrationSrc: string;
  /** Desplazamiento de tono visual CSS para distinguir la variante variocolor. */
  variocolorFilter: string;
  variocolorAccent: string;
}

/**
 * Instancia individual de una criatura perteneciente a un jugador.
 * NOTA DE DISEÑO:
 * - No posee campos de equipamiento; las criaturas nunca equipan objetos.
 * - `baseCharacteristics` guarda SIEMPRE los valores SIN multiplicar por variocolor.
 *   Las características efectivas (con ×2 si `isVariocolor`) se calculan
 *   exclusivamente desde `src/engines/creatures/variocolor.ts` para evitar duplicar el multiplicador.
 */
export interface CreatureInstance extends SyncMetadata {
  id: EntityId;
  speciesId: EntityId;
  speciesName: string;
  nickname?: string;
  level: number;
  experience: number;
  rarity: DiscoveryRarity;
  /** Si es variocolor, sus características y rendimiento en trabajos se multiplican x2 al calcularse. */
  isVariocolor: boolean;
  /** Valores base individuales (escala normal, sin multiplicador variocolor aplicado). */
  baseCharacteristics: CreatureCharacteristics;
  /** Variación genética individual respecto a la especie (-1..+2). */
  individualOffsets: CreatureCharacteristics;
  /** @deprecated Eliminado por Documento Maestro v1.0 §3.10 y §20.3 (solo lectura legacy). */
  personality: CreaturePersonality;
  naturalAbilities: NaturalAbility[];
  /** Número fijo de espacios de habilidades (GAME_RULES.MAX_CREATURE_ABILITY_SLOTS). */
  maxAbilitySlots?: number;
  specialties: CreatureSpecialty[];
  /** Especialidad principal permanente determinada al nacer (§3.9). */
  primarySpecialtyId?: EntityId;
  /** @deprecated Eliminado por Documento Maestro v1.0 §3.10 (solo lectura legacy). */
  affinityWithKeeper: number;
  /** @deprecated Eliminado por Documento Maestro v1.0 §6.4 y §20.8 (solo lectura legacy). */
  wellbeing: number;
  obtainedAt: IsoTimestamp;
  obtainedRegionId?: EntityId;
  obtainedZoneId?: EntityId;
  obtainedLocationLabel?: string;
  assignedHabitatId?: EntityId;
  assignment: CreatureAssignment;
  progressionHistory: ProgressionHistoryEntry[];
}

/** Equipo formado por hasta 5 criaturas (validado por GAME_RULES.MAX_TEAM_SIZE). */
export interface CreatureTeam {
  id: EntityId;
  name: string;
  creatureIds: EntityId[];
}

/** Estado de descubrimiento en el bestiario por especie (normal y variocolor independientes). */
export interface BestiaryDiscoveryEntry {
  speciesId: EntityId;
  speciesDiscovered: boolean;
  normalDiscovered: boolean;
  variocolorDiscovered: boolean;
  normalCaptured?: boolean;
  variocolorCaptured?: boolean;
  discoveredLocations?: string[];
  cluesFoundIds?: EntityId[];
  firstDiscoveredAt?: IsoTimestamp;
  variocolorDiscoveredAt?: IsoTimestamp;
}

export type BestiaryDiscoveryMap = Record<EntityId, BestiaryDiscoveryEntry>;

/** Estado persistible completo del motor de criaturas para un jugador. */
export interface CreaturesModuleState {
  collection: CreatureInstance[];
  bestiary: BestiaryDiscoveryMap;
}
