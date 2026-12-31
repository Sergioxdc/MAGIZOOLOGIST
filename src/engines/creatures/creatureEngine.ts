import { GAME_RULES } from '@/core/constants/gameRules';
import type {
  BestiaryDiscoveryMap,
  CreatureCharacteristics,
  CreatureInstance,
  CreaturePersonality,
  CreatureSpecies,
  DiscoveryRarity,
  EntityId,
} from '@/core/types';
import { RARITY_META } from '@/data/creatures/rarities';
import {
  calculateBaseCharacteristicsAtLevel,
  computeExperienceGain,
  PROGRESSION_CONFIG,
} from './progression';

export interface CreateCreatureParams {
  id?: EntityId;
  ownerId: EntityId;
  species: CreatureSpecies;
  nickname?: string;
  level?: number;
  experience?: number;
  isVariocolor?: boolean;
  individualOffsets?: Partial<CreatureCharacteristics>;
  personality?: CreaturePersonality;
  affinityWithKeeper?: number;
  obtainedAt?: string;
}

const ZERO_OFFSETS: CreatureCharacteristics = {
  fuerza: 0,
  resistencia: 0,
  velocidad: 0,
  inteligencia: 0,
  percepcion: 0,
  afinidadMagica: 0,
};

let idSequence = 1;

function createUniqueCreatureId(speciesId: string): string {
  const randomSuffix = Math.random().toString(36).slice(2, 7);
  const seq = idSequence++;
  return `cr-${speciesId}-${seq}-${randomSuffix}`;
}

/**
 * Crea una instancia individual de criatura perteneciente a una especie.
 * `baseCharacteristics` se almacena SIEMPRE en escala normal (sin ×2 variocolor).
 */
export function createCreatureInstance(params: CreateCreatureParams): CreatureInstance {
  const now = params.obtainedAt ?? new Date().toISOString();
  const level = Math.max(
    PROGRESSION_CONFIG.minLevel,
    Math.min(PROGRESSION_CONFIG.maxLevel, Math.floor(params.level ?? 1))
  );
  const offsets: CreatureCharacteristics = {
    ...ZERO_OFFSETS,
    ...params.individualOffsets,
  };
  const personality = params.personality ?? params.species.possiblePersonalities[0];
  const baseCharacteristics = calculateBaseCharacteristicsAtLevel(
    params.species,
    offsets,
    level
  );

  const id = params.id ?? createUniqueCreatureId(params.species.id);

  return {
    id,
    ownerId: params.ownerId,
    schemaVersion: GAME_RULES.SCHEMA_VERSION,
    updatedAt: now,
    speciesId: params.species.id,
    speciesName: params.species.name,
    nickname: params.nickname?.trim() || undefined,
    level,
    experience: Math.max(0, Math.floor(params.experience ?? 0)),
    rarity: params.species.rarity,
    isVariocolor: Boolean(params.isVariocolor),
    baseCharacteristics,
    individualOffsets: offsets,
    personality,
    naturalAbilities: [...params.species.naturalAbilities],
    specialties: [...params.species.specialties],
    affinityWithKeeper: Math.max(0, Math.min(100, Math.round(params.affinityWithKeeper ?? 20))),
    wellbeing: 100,
    obtainedAt: now,
    assignment: { status: 'disponible' },
    progressionHistory: [
      {
        id: `hist-${id}-init`,
        timestamp: now,
        event: 'obtencion',
        levelAfter: level,
        xpGained: 0,
        note: params.isVariocolor
          ? `Ejemplar variocolor de ${params.species.name} registrado en la colección.`
          : `Ejemplar de ${params.species.name} registrado en la colección.`,
      },
    ],
  };
}

/**
 * Concede experiencia a una criatura individual, actualiza su nivel y recalcula
 * sus características base SIN aplicar el multiplicador variocolor (se aplica al leer).
 */
export function grantCreatureExperience(
  creature: CreatureInstance,
  species: CreatureSpecies,
  amount: number
): CreatureInstance {
  if (amount <= 0) return creature;

  const now = new Date().toISOString();
  const { newLevel, newExperience, levelsGained } = computeExperienceGain(
    creature.level,
    creature.experience,
    amount
  );

  const nextBaseCharacteristics = calculateBaseCharacteristicsAtLevel(
    species,
    creature.individualOffsets,
    newLevel
  );

  const historyEntry = {
    id: `hist-${creature.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: now,
    event: levelsGained > 0 ? ('subida_nivel' as const) : ('experiencia' as const),
    levelAfter: newLevel,
    xpGained: Math.floor(amount),
    note:
      levelsGained > 0
        ? `+${Math.floor(amount)} XP · ¡Ascendió al nivel ${newLevel}!`
        : `+${Math.floor(amount)} XP de entrenamiento de prueba.`,
  };

  return {
    ...creature,
    level: newLevel,
    experience: newExperience,
    baseCharacteristics: nextBaseCharacteristics,
    updatedAt: now,
    progressionHistory: [historyEntry, ...creature.progressionHistory].slice(0, 12),
  };
}

/** Registra un ejemplar en el mapa de descubrimientos del bestiario. */
export function registerDiscoveryInBestiary(
  bestiary: BestiaryDiscoveryMap,
  creature: Pick<CreatureInstance, 'speciesId' | 'isVariocolor' | 'obtainedAt' | 'obtainedLocationLabel'>,
  options?: { markCaptured?: boolean }
): BestiaryDiscoveryMap {
  const existing = bestiary[creature.speciesId];
  const now = creature.obtainedAt ?? new Date().toISOString();
  const markCaptured = options?.markCaptured ?? false;
  const locations = new Set(existing?.discoveredLocations ?? []);
  if (creature.obtainedLocationLabel) {
    locations.add(creature.obtainedLocationLabel);
  }

  return {
    ...bestiary,
    [creature.speciesId]: {
      ...existing,
      speciesId: creature.speciesId,
      speciesDiscovered: true,
      normalDiscovered: existing?.normalDiscovered || !creature.isVariocolor,
      variocolorDiscovered: existing?.variocolorDiscovered || creature.isVariocolor,
      normalCaptured: existing?.normalCaptured || (markCaptured && !creature.isVariocolor),
      variocolorCaptured: existing?.variocolorCaptured || (markCaptured && creature.isVariocolor),
      discoveredLocations: Array.from(locations),
      firstDiscoveredAt: existing?.firstDiscoveredAt ?? now,
      variocolorDiscoveredAt: creature.isVariocolor
        ? existing?.variocolorDiscoveredAt ?? now
        : existing?.variocolorDiscoveredAt,
    },
  };
}

/** Registra una pista relevante en el bestiario sin exigir captura previa. */
export function registerClueInBestiary(
  bestiary: BestiaryDiscoveryMap,
  speciesId: string,
  clueId: string,
  locationLabel: string
): BestiaryDiscoveryMap {
  const existing = bestiary[speciesId];
  const clueIds = new Set(existing?.cluesFoundIds ?? []);
  clueIds.add(clueId);
  const locations = new Set(existing?.discoveredLocations ?? []);
  locations.add(locationLabel);

  return {
    ...bestiary,
    [speciesId]: {
      ...existing,
      speciesId,
      speciesDiscovered: existing?.speciesDiscovered ?? false,
      normalDiscovered: existing?.normalDiscovered ?? false,
      variocolorDiscovered: existing?.variocolorDiscovered ?? false,
      cluesFoundIds: Array.from(clueIds),
      discoveredLocations: Array.from(locations),
    },
  };
}

export interface BestiarySummary {
  totalSpecies: number;
  speciesDiscovered: number;
  normalDiscovered: number;
  variocolorDiscovered: number;
  discoveryPercent: number;
}

export function getBestiarySummary(
  allSpecies: readonly CreatureSpecies[],
  bestiary: BestiaryDiscoveryMap
): BestiarySummary {
  const totalSpecies = allSpecies.length;
  let speciesDiscovered = 0;
  let normalDiscovered = 0;
  let variocolorDiscovered = 0;

  for (const species of allSpecies) {
    const entry = bestiary[species.id];
    if (!entry) continue;
    if (entry.speciesDiscovered) speciesDiscovered += 1;
    if (entry.normalDiscovered) normalDiscovered += 1;
    if (entry.variocolorDiscovered) variocolorDiscovered += 1;
  }

  return {
    totalSpecies,
    speciesDiscovered,
    normalDiscovered,
    variocolorDiscovered,
    discoveryPercent:
      totalSpecies > 0 ? Math.round((speciesDiscovered / totalSpecies) * 100) : 0,
  };
}

export type CollectionSortKey = 'nivel' | 'rareza' | 'nombre';
export type ConditionFilter = 'todas' | 'normal' | 'variocolor';

export interface CollectionFilterOptions {
  speciesId: string;
  rarity: DiscoveryRarity | 'todas';
  condition: ConditionFilter;
  minLevel: number;
  sortBy: CollectionSortKey;
}

export function filterAndSortCollection(
  collection: readonly CreatureInstance[],
  filters: CollectionFilterOptions
): CreatureInstance[] {
  const filtered = collection.filter((creature) => {
    if (filters.speciesId !== 'todas' && creature.speciesId !== filters.speciesId) {
      return false;
    }
    if (filters.rarity !== 'todas' && creature.rarity !== filters.rarity) {
      return false;
    }
    if (filters.condition === 'normal' && creature.isVariocolor) {
      return false;
    }
    if (filters.condition === 'variocolor' && !creature.isVariocolor) {
      return false;
    }
    if (creature.level < filters.minLevel) {
      return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'nivel') {
      if (b.level !== a.level) return b.level - a.level;
      return b.experience - a.experience;
    }
    if (filters.sortBy === 'rareza') {
      const orderDiff = RARITY_META[b.rarity].order - RARITY_META[a.rarity].order;
      if (orderDiff !== 0) return orderDiff;
      return b.level - a.level;
    }
    const nameA = a.nickname ?? a.speciesName;
    const nameB = b.nickname ?? b.speciesName;
    return nameA.localeCompare(nameB, 'es');
  });
}

/** Evita duplicados por ID al insertar un ejemplar en la colección. */
export function addCreatureWithoutDuplicates(
  collection: readonly CreatureInstance[],
  creature: CreatureInstance
): CreatureInstance[] {
  if (collection.some((item) => item.id === creature.id)) {
    return [...collection];
  }
  return [...collection, creature];
}
