import type {
  CreatureInstance,
  CreatureSpecies,
  ExplorationModuleState,
  ExplorationZone,
  TrackingClue,
  WildEncounter,
  WorldRegion,
} from '@/core/types';
import { createCreatureInstance } from '@/engines/creatures';
import { EXPLORATION_CONFIG } from './captureEngine';

export interface ZoneExplorationResult {
  kind: 'pista' | 'secreto' | 'recurso' | 'encuentro';
  clue?: TrackingClue;
  resourceName?: string;
  encounter?: WildEncounter;
  title: string;
  detail: string;
}

function pickWeightedEntry<T extends { weight: number }>(items: readonly T[]): T {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let cursor = Math.random() * totalWeight;
  for (const item of items) {
    cursor -= item.weight;
    if (cursor <= 0) return item;
  }
  return items[items.length - 1];
}

export function createWildEncounterForZone(
  zone: ExplorationZone,
  state: Pick<ExplorationModuleState, 'investigatedClueIds'>,
  forceSpeciesId?: string,
  forceVariocolor?: boolean,
  variocolorFindBonus: number = 0
): WildEncounter {
  const poolEntry =
    (forceSpeciesId
      ? zone.encounterPool.find((entry) => entry.speciesId === forceSpeciesId)
      : undefined) ?? pickWeightedEntry(zone.encounterPool);

  const safeVariocolorChance = Math.min(
    0.35,
    EXPLORATION_CONFIG.VARIOCOLOR_BASE_CHANCE + Math.max(0, variocolorFindBonus)
  );
  const isVariocolor =
    forceVariocolor !== undefined
      ? forceVariocolor
      : Math.random() < safeVariocolorChance;

  const investigatedInZone = zone.clues.filter((clue) =>
    state.investigatedClueIds.includes(clue.id)
  ).length;
  const clueBonus = Math.min(0.22, investigatedInZone * 0.08);

  const initialAlert =
    poolEntry.defaultBehavior === 'curiosa' || poolEntry.defaultBehavior === 'atraida'
      ? 22
      : poolEntry.defaultBehavior === 'defensiva'
        ? 48
        : 36;

  return {
    id: `enc-${zone.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    regionId: zone.regionId,
    zoneId: zone.id,
    speciesId: poolEntry.speciesId,
    isVariocolor,
    behavior: poolEntry.defaultBehavior,
    behaviorNote: poolEntry.behaviorNote,
    alertLevel: initialAlert,
    captureDifficulty: poolEntry.baseCaptureDifficulty,
    preferredToolIds: [...poolEntry.preferredToolIds],
    preferredMethods: [...poolEntry.preferredMethods],
    clueBonus,
    environmentPrepared: false,
    attemptCount: 0,
    status: 'activo',
    lastMessage: poolEntry.behaviorNote,
    startedAt: new Date().toISOString(),
  };
}

/**
 * Resuelve una exploración dentro de una zona, priorizando pistas nuevas,
 * lugares secretos, encuentros salvajes y recursos del bioma.
 */
export function rollZoneExploration(
  zone: ExplorationZone,
  state: Pick<
    ExplorationModuleState,
    'foundClueIds' | 'investigatedClueIds' | 'discoveredSecretIds'
  >,
  variocolorFindBonus: number = 0
): ZoneExplorationResult {
  const undiscoveredClues = zone.clues.filter(
    (clue) => !state.foundClueIds.includes(clue.id)
  );
  const secretFound = state.discoveredSecretIds.includes(zone.secretPlace.id);
  const roll = Math.random();

  if (undiscoveredClues.length > 0 && roll < 0.42) {
    const clue = undiscoveredClues[0];
    return {
      kind: 'pista',
      clue,
      title: `Pista encontrada: ${clue.title}`,
      detail: clue.discoveryText,
    };
  }

  if (!secretFound && roll >= 0.42 && roll < 0.58) {
    return {
      kind: 'secreto',
      title: `Lugar secreto descubierto: ${zone.secretPlace.name}`,
      detail: zone.secretPlace.description,
    };
  }

  if (roll < 0.88) {
    const encounter = createWildEncounterForZone(zone, state, undefined, undefined, variocolorFindBonus);
    return {
      kind: 'encuentro',
      encounter,
      title: encounter.isVariocolor
        ? '¡Avistamiento variocolor en la zona!'
        : '¡Encuentro con criatura salvaje!',
      detail: encounter.behaviorNote,
    };
  }

  const resourceName =
    zone.resourceNames[Math.floor(Math.random() * zone.resourceNames.length)];
  return {
    kind: 'recurso',
    resourceName,
    title: `Material observado: ${resourceName}`,
    detail: `Has localizado ${resourceName} en ${zone.name} (se integrará al inventario definitivo en una próxima fase).`,
  };
}

/**
 * Reclamación idempotente de una captura exitosa.
 * REUTILIZA `createCreatureInstance()` del motor de criaturas de la Fase 2.
 * Evita duplicar la misma captura si se invoca varias veces para el mismo `encounter.id`.
 */
export function claimCapturedCreature(
  encounter: WildEncounter,
  species: CreatureSpecies,
  zone: ExplorationZone,
  region: WorldRegion,
  ownerId: string,
  claimedEncounterIds: readonly string[]
): CreatureInstance | null {
  if (encounter.status !== 'capturada') return null;
  if (claimedEncounterIds.includes(encounter.id)) return null;

  const randomPersonality =
    species.possiblePersonalities[
      Math.floor(Math.random() * species.possiblePersonalities.length)
    ];

  const specimen = createCreatureInstance({
    id: `cap-${encounter.id}`,
    ownerId,
    species,
    level: 1,
    isVariocolor: encounter.isVariocolor,
    personality: randomPersonality,
    individualOffsets: {
      fuerza: Math.floor(Math.random() * 3),
      resistencia: Math.floor(Math.random() * 3),
      velocidad: Math.floor(Math.random() * 3),
      inteligencia: Math.floor(Math.random() * 3),
      percepcion: Math.floor(Math.random() * 3),
      afinidadMagica: Math.floor(Math.random() * 3),
    },
    obtainedAt: new Date().toISOString(),
  });

  return {
    ...specimen,
    obtainedRegionId: region.id,
    obtainedZoneId: zone.id,
    obtainedLocationLabel: `${zone.name} · ${region.name}`,
  };
}

/** Evalúa si una región cumple sus requisitos de desbloqueo (preparado para futura Investigación). */
export function evaluateRegionUnlock(
  region: WorldRegion,
  state: Pick<ExplorationModuleState, 'discoveredZoneIds' | 'investigatedClueIds'>
): boolean {
  if (region.isUnlockedByDefault) return true;
  if (!region.isImplemented) return false;
  const req = region.unlockRequirement;
  if (!req) return false;
  if (req.requiresFutureResearch) return false;
  if (
    req.requiredZonesDiscovered &&
    state.discoveredZoneIds.length < req.requiredZonesDiscovered
  ) {
    return false;
  }
  if (
    req.requiredCluesInvestigated &&
    state.investigatedClueIds.length < req.requiredCluesInvestigated
  ) {
    return false;
  }
  return true;
}
