import type {
  CreatureCharacteristics,
  CreatureInstance,
  CreatureSpecies,
  DomainResult,
  EggInstance,
  IncubationModuleState,
  IncubationOfflineSummary,
  IncubatorSlot,
} from '@/core/types';
import { createCreatureInstance, getEffectiveCharacteristics } from '@/engines/creatures';
import {
  INCUBATION_CONFIG,
  createInitialIncubators,
} from '@/data/incubation/incubationConfig';

export function createInitialIncubationState(
  nowIso: string = new Date().toISOString()
): IncubationModuleState {
  return {
    eggs: [],
    incubators: createInitialIncubators(),
    hatchedEggIds: [],
    lastIncubationCheckAt: nowIso,
    lastOfflineSummary: null,
    offlineCapHours: INCUBATION_CONFIG.OFFLINE_CAP_HOURS,
  };
}

export interface CreateEggParams {
  id?: string;
  species: CreatureSpecies;
  originRegionId: string;
  originZoneId?: string;
  originLabel: string;
  isIdentified?: boolean;
  isVariocolor?: boolean;
  discoveredAt?: string;
  inheritedOffsets?: Partial<CreatureCharacteristics>;
}

const ZERO_OFFSETS: CreatureCharacteristics = {
  fuerza: 0,
  resistencia: 0,
  velocidad: 0,
  inteligencia: 0,
  percepcion: 0,
  afinidadMagica: 0,
};

export function createEggInstance(params: CreateEggParams): EggInstance {
  const now = params.discoveredAt ?? new Date().toISOString();
  const isVariocolor =
    params.isVariocolor !== undefined
      ? params.isVariocolor
      : Math.random() < INCUBATION_CONFIG.VARIOCOLOR_BASE_CHANCE;
  const isIdentified = params.isIdentified ?? true;
  const requiredSeconds =
    INCUBATION_CONFIG.BASE_INCUBATION_SECONDS_BY_RARITY[params.species.rarity] ?? 30;

  return {
    id: params.id ?? `egg-${params.species.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    speciesId: params.species.id,
    possibleSpeciesIds: [params.species.id],
    isTradeable: false,
    isIdentified,
    rarity: params.species.rarity,
    isVariocolor,
    discoveryStatus: isIdentified ? 'descubierto' : 'sin_identificar',
    incubationStatus: 'disponible_incubar',
    originRegionId: params.originRegionId,
    originZoneId: params.originZoneId,
    originLabel: params.originLabel,
    hintDescription: isIdentified
      ? `Huevo especial de ${params.species.name} (${params.originLabel}). No intercambiable.`
      : `Huevo especial misterioso (${params.originLabel}). No intercambiable.`,
    discoveredAt: now,
    requiredIncubationSeconds: requiredSeconds,
    effectiveIncubationSeconds: requiredSeconds,
    elapsedIncubationSeconds: 0,
    inheritedOffsets: {
      ...ZERO_OFFSETS,
      fuerza: params.inheritedOffsets?.fuerza ?? Math.floor(Math.random() * 3),
      resistencia: params.inheritedOffsets?.resistencia ?? Math.floor(Math.random() * 3),
      velocidad: params.inheritedOffsets?.velocidad ?? Math.floor(Math.random() * 3),
      inteligencia: params.inheritedOffsets?.inteligencia ?? Math.floor(Math.random() * 3),
      percepcion: params.inheritedOffsets?.percepcion ?? Math.floor(Math.random() * 3),
      afinidadMagica: params.inheritedOffsets?.afinidadMagica ?? Math.floor(Math.random() * 3),
    },
  };
}

export function addEggWithoutDuplicates(
  eggs: readonly EggInstance[],
  egg: EggInstance
): EggInstance[] {
  if (eggs.some((item) => item.id === egg.id)) return [...eggs];
  return [egg, ...eggs];
}

export function identifyEggInstance(egg: EggInstance, species: CreatureSpecies): EggInstance {
  if (egg.isIdentified) return egg;
  return {
    ...egg,
    isIdentified: true,
    discoveryStatus: 'descubierto',
    hintDescription: `Identificado: huevo de ${species.name} hallado en ${egg.originLabel}.`,
  };
}

/**
 * Incubación simplificada según Documento Maestro v1.0 §9.3:
 * sin requisitos ambientales complejos ni penalizaciones destructivas.
 */
export function evaluateIncubationEnvironment(
  _incubator: IncubatorSlot,
  _speciesId: string
): { level: 'ideal' | 'favorable' | 'adaptable'; label: string; speedBonus: number } {
  return { level: 'favorable', label: 'Incubación estándar', speedBonus: 0 };
}

/**
 * Calcula una bonificación moderada por criatura cuidadora.
 * Reutiliza `getEffectiveCharacteristics()` sin duplicar el multiplicador variocolor ×2.
 */
export function calculateCaretakerBonus(
  caretaker: CreatureInstance | undefined,
  eggSpecies: CreatureSpecies | undefined
): number {
  if (!caretaker) return 0;

  const stats = getEffectiveCharacteristics(caretaker);
  const avgCareStat = (stats.inteligencia + stats.afinidadMagica + stats.resistencia) / 3;
  // Escala suave y acotada para evitar aceleraciones descontroladas
  let bonus = Math.min(0.1, avgCareStat / 350);

  if (caretaker.affinityWithKeeper >= 50) {
    bonus += 0.04;
  }

  if (eggSpecies) {
    const isCompatible =
      caretaker.speciesId === eggSpecies.id ||
      eggSpecies.compatibilities.some(
        (c) => c.speciesId === caretaker.speciesId && c.affinity === 'armonia'
      );
    if (isCompatible) {
      bonus += 0.06;
    }
  }

  return Number(Math.min(0.22, bonus).toFixed(3));
}

export function validateCaretakerAssignment(
  creature: CreatureInstance,
  ownerId: string,
  targetIncubatorId: string,
  allIncubators: readonly IncubatorSlot[]
): DomainResult<true> {
  if (creature.ownerId !== ownerId) {
    return { ok: false, error: 'La criatura no pertenece a este perfil.' };
  }
  if (
    creature.assignment.status === 'en_actividad_idle' ||
    creature.assignment.status === 'en_expedicion'
  ) {
    return { ok: false, error: 'La criatura está ocupada en una actividad incompatible.' };
  }
  const alreadyCaring = allIncubators.find(
    (inc) => inc.id !== targetIncubatorId && inc.caretakerCreatureId === creature.id
  );
  if (alreadyCaring) {
    return {
      ok: false,
      error: `Ya está cuidando el huevo en «${alreadyCaring.name}».`,
    };
  }
  return { ok: true, data: true };
}

/**
 * Avanza todas las incubadoras activas de manera independiente a las colas Idle.
 * - Respeta `offlineCapHours` (8 h iniciales).
 * - `lastIncubationCheckAt` avanza de forma monótona (nunca retrocede).
 * - Nunca supera el 100 % ni eclosiona automáticamente.
 */
export function advanceIncubatorsByTime(
  state: IncubationModuleState,
  creatures: readonly CreatureInstance[],
  speciesLookup: (speciesId: string) => CreatureSpecies | undefined,
  nowIso: string = new Date().toISOString(),
  simulatedAdditionalSeconds: number = 0
): IncubationModuleState {
  const prevMs = new Date(state.lastIncubationCheckAt).getTime();
  const nowMs = new Date(nowIso).getTime();
  const rawElapsed =
    (Number.isFinite(prevMs) && Number.isFinite(nowMs) && nowMs > prevMs
      ? (nowMs - prevMs) / 1000
      : 0) + Math.max(0, simulatedAdditionalSeconds);

  if (rawElapsed <= 0) return state;

  const maxOfflineSeconds = state.offlineCapHours * 3600;
  const effectiveElapsed = Math.min(maxOfflineSeconds, rawElapsed);
  const wasCapped = rawElapsed > maxOfflineSeconds;
  const nextCheckIso =
    Number.isFinite(prevMs) && Number.isFinite(nowMs) && nowMs >= prevMs
      ? nowIso
      : state.lastIncubationCheckAt;

  let progressedEggs = 0;
  let readyEggs = 0;

  const nextEggs = [...state.eggs];
  const nextIncubators = state.incubators.map((incubator) => {
    if (!incubator.isUnlocked || !incubator.eggId) return incubator;
    const eggIdx = nextEggs.findIndex((e) => e.id === incubator.eggId);
    if (eggIdx === -1) return incubator;
    const egg = nextEggs[eggIdx];

    if (egg.incubationStatus === 'listo_eclosionar') {
      readyEggs += 1;
      return incubator;
    }
    if (egg.incubationStatus !== 'en_incubacion') return incubator;

    const species = speciesLookup(egg.speciesId);
    const env = evaluateIncubationEnvironment(incubator, egg.speciesId);
    const caretaker = incubator.caretakerCreatureId
      ? creatures.find((c) => c.id === incubator.caretakerCreatureId)
      : undefined;
    const careBonus = calculateCaretakerBonus(caretaker, species);
    const totalSpeed = 1 + env.speedBonus + careBonus;
    const effectiveDuration = Math.max(
      8,
      Math.round(egg.requiredIncubationSeconds / totalSpeed)
    );

    const nextElapsed = Math.min(
      effectiveDuration,
      egg.elapsedIncubationSeconds + effectiveElapsed
    );
    const isReady = nextElapsed >= effectiveDuration;

    if (nextElapsed > egg.elapsedIncubationSeconds) progressedEggs += 1;
    if (isReady) readyEggs += 1;

    nextEggs[eggIdx] = {
      ...egg,
      effectiveIncubationSeconds: effectiveDuration,
      elapsedIncubationSeconds: Math.round(nextElapsed * 10) / 10,
      incubationStatus: isReady ? 'listo_eclosionar' : 'en_incubacion',
    };

    return {
      ...incubator,
      completedAt: isReady ? incubator.completedAt ?? nowIso : null,
    };
  });

  const summary: IncubationOfflineSummary | null =
    rawElapsed >= 5 || simulatedAdditionalSeconds > 0
      ? {
          elapsedSeconds: Math.round(rawElapsed),
          effectiveSeconds: Math.round(effectiveElapsed),
          capHours: state.offlineCapHours,
          wasCappedAtEightHours: wasCapped,
          progressedEggs,
          readyEggs,
          calculatedAt: nowIso,
        }
      : state.lastOfflineSummary;

  return {
    ...state,
    eggs: nextEggs,
    incubators: nextIncubators,
    lastIncubationCheckAt: nextCheckIso,
    lastOfflineSummary: summary,
  };
}

/**
 * Eclosión idempotente: reutiliza `createCreatureInstance()` de la Fase 2.
 * Nunca genera dos criaturas por reclamar el mismo huevo dos veces.
 */
export function hatchEggToCreature(
  egg: EggInstance,
  species: CreatureSpecies,
  ownerId: string,
  hatchedEggIds: readonly string[],
  nowIso: string = new Date().toISOString()
): CreatureInstance | null {
  if (egg.incubationStatus !== 'listo_eclosionar') return null;
  if (hatchedEggIds.includes(egg.id)) return null;

  const randomPersonality =
    species.possiblePersonalities[
      Math.floor(Math.random() * species.possiblePersonalities.length)
    ];

  const newborn = createCreatureInstance({
    id: `hatch-${egg.id}`,
    ownerId,
    species,
    level: 1,
    isVariocolor: egg.isVariocolor,
    individualOffsets: egg.inheritedOffsets,
    personality: randomPersonality,
    obtainedAt: nowIso,
  });

  return {
    ...newborn,
    obtainedRegionId: egg.originRegionId,
    obtainedZoneId: egg.originZoneId,
    obtainedLocationLabel: `Eclosionado · Origen: ${egg.originLabel}`,
  };
}
