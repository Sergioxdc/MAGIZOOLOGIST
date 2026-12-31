import type {
  CareActionType,
  CreatureInstance,
  CreatureWellbeingState,
  DomainResult,
  FoodDefinition,
  SanctuaryHabitat,
} from '@/core/types';
import { clampIndicator, evaluateHabitatCompatibility } from './wellbeingEngine';

/**
 * Valida la asignación de una criatura a un hábitat sin duplicaciones ni conflictos.
 */
export function validateHabitatAssignment(
  creature: CreatureInstance,
  ownerId: string,
  targetHabitat: SanctuaryHabitat,
  allHabitats: readonly SanctuaryHabitat[]
): DomainResult<SanctuaryHabitat> {
  if (creature.ownerId !== ownerId) {
    return { ok: false, error: 'La criatura no pertenece a este perfil.' };
  }

  if (
    creature.assignment.status === 'en_actividad_idle' ||
    creature.assignment.status === 'en_expedicion'
  ) {
    return {
      ok: false,
      error: 'La criatura está ocupada en otra actividad incompatible.',
    };
  }

  const alreadyInAnother = allHabitats.find(
    (hab) => hab.id !== targetHabitat.id && hab.residentCreatureIds.includes(creature.id)
  );
  if (alreadyInAnother) {
    return {
      ok: false,
      error: `Ya está alojada en «${alreadyInAnother.name}». Retírala primero antes de trasladarla.`,
    };
  }

  if (targetHabitat.residentCreatureIds.includes(creature.id)) {
    return { ok: false, error: 'La criatura ya se encuentra en este hábitat.' };
  }

  if (targetHabitat.residentCreatureIds.length >= targetHabitat.capacity) {
    return { ok: false, error: `«${targetHabitat.name}» ha alcanzado su capacidad máxima.` };
  }

  return { ok: true, data: targetHabitat };
}

export function assignCreatureToHabitatList(
  habitats: readonly SanctuaryHabitat[],
  habitatId: string,
  creatureId: string
): SanctuaryHabitat[] {
  return habitats.map((habitat) => {
    if (habitat.id !== habitatId) return habitat;
    if (habitat.residentCreatureIds.includes(creatureId)) return habitat;
    return {
      ...habitat,
      residentCreatureIds: [...habitat.residentCreatureIds, creatureId],
    };
  });
}

export function removeCreatureFromHabitatList(
  habitats: readonly SanctuaryHabitat[],
  creatureId: string
): SanctuaryHabitat[] {
  return habitats.map((habitat) => ({
    ...habitat,
    residentCreatureIds: habitat.residentCreatureIds.filter((id) => id !== creatureId),
  }));
}

export interface CareInteractionResult {
  wellbeing: CreatureWellbeingState;
  affinityDelta: number;
  note: string;
}

const SPECIES_REACTION_BY_ACTION: Record<string, Partial<Record<CareActionType, string>>> = {
  brillin: {
    jugar: 'persigue con entusiasmo los reflejos de tu linterna.',
    acariciar: 'ronronea y hace titilar suavemente la chispa de su cola.',
    observar: 'examina un guijarro pulido y lo coloca cerca de tus botas.',
  },
  ramafiel: {
    acariciar: 'inclina sus astas con calma y brota una pequeña hoja fresca.',
    cepillar: 'disfruta del cuidado pausado mientras su musgo recupera brillo.',
    observar: 'descansa apaciblemente entre los helechos húmedos.',
  },
  velumbrio: {
    observar: 'parpadea lentamente desde la sombra, atento a cada detalle.',
    acariciar: 'permite el contacto con sigilo tras comprobar tu calma.',
    descansar: 'pliega sus plumas sobre la atalaya en completo silencio.',
  },
  rocadraco: {
    jugar: 'empuja una roca redonda poniendo a prueba su firmeza.',
    cepillar: 'tolera el cepillado de sus placas de pizarra con aire orgulloso.',
    revisar: 'mantiene postura territorial pero te deja inspeccionar sus garras.',
  },
  lunacorno: {
    acariciar: 'inclina la cabeza y su cuerno vibra con un tenue acorde cristalino.',
    observar: 'crea suaves ondas de luz sobre el entorno en total serenidad.',
    revisar: 'irradia una calma arcana extraordinaria durante la revisión.',
  },
};

export function feedCreatureInSanctuary(
  creature: CreatureInstance,
  wellbeing: CreatureWellbeingState,
  food: FoodDefinition
): CareInteractionResult {
  const isPreferred = food.preferredSpeciesIds.includes(creature.speciesId);
  const multiplier = isPreferred ? 1.25 : 1;

  const next: CreatureWellbeingState = {
    ...wellbeing,
    hunger: clampIndicator(wellbeing.hunger + food.hungerRestore * multiplier),
    happiness: clampIndicator(wellbeing.happiness + food.happinessBonus * multiplier),
    energy: clampIndicator(wellbeing.energy + food.energyBonus * multiplier),
    health: clampIndicator(wellbeing.health + (isPreferred ? 4 : 2)),
    lastUpdatedAt: new Date().toISOString(),
  };

  const name = creature.nickname ?? creature.speciesName;
  return {
    wellbeing: next,
    affinityDelta: Math.round(food.affinityBonus * multiplier),
    note: isPreferred
      ? `${name} adoró ${food.name} (alimento preferido).`
      : `${name} comió ${food.name} con buen apetito.`,
  };
}

export function performCareInteraction(
  creature: CreatureInstance,
  wellbeing: CreatureWellbeingState,
  actionType: Exclude<CareActionType, 'alimentar'>
): CareInteractionResult {
  const name = creature.nickname ?? creature.speciesName;
  const customReaction = SPECIES_REACTION_BY_ACTION[creature.speciesId]?.[actionType];
  const now = new Date().toISOString();

  if (actionType === 'descansar') {
    const nextResting = !wellbeing.isResting;
    return {
      wellbeing: {
        ...wellbeing,
        isResting: nextResting,
        energy: nextResting ? clampIndicator(wellbeing.energy + 12) : wellbeing.energy,
        lastUpdatedAt: now,
      },
      affinityDelta: nextResting ? 1 : 0,
      note: nextResting
        ? `${name} se acomoda para descansar y recuperar energía.`
        : `${name} se despierta renovada y lista para explorar el hábitat.`,
    };
  }

  if (actionType === 'acariciar') {
    return {
      wellbeing: {
        ...wellbeing,
        happiness: clampIndicator(wellbeing.happiness + 10),
        lastUpdatedAt: now,
      },
      affinityDelta: 4,
      note: `${name} ${customReaction ?? 'se muestra agradecida por tu cuidado tranquilo.'}`,
    };
  }

  if (actionType === 'jugar') {
    return {
      wellbeing: {
        ...wellbeing,
        happiness: clampIndicator(wellbeing.happiness + 15),
        energy: clampIndicator(wellbeing.energy - 8),
        hunger: clampIndicator(wellbeing.hunger - 4),
        lastUpdatedAt: now,
      },
      affinityDelta: 5,
      note: `${name} ${customReaction ?? 'disfruta de un rato activo de juego.'}`,
    };
  }

  if (actionType === 'cepillar') {
    return {
      wellbeing: {
        ...wellbeing,
        happiness: clampIndicator(wellbeing.happiness + 8),
        health: clampIndicator(wellbeing.health + 6),
        lastUpdatedAt: now,
      },
      affinityDelta: 3,
      note: `${name} ${customReaction ?? 'reluce más tras el cepillado y la limpieza.'}`,
    };
  }

  if (actionType === 'revisar') {
    return {
      wellbeing: {
        ...wellbeing,
        health: clampIndicator(wellbeing.health + 8),
        lastUpdatedAt: now,
      },
      affinityDelta: 2,
      note: `${name} ${customReaction ?? 'completa la revisión en buen estado general.'}`,
    };
  }

  return {
    wellbeing: {
      ...wellbeing,
      happiness: clampIndicator(wellbeing.happiness + 4),
      lastUpdatedAt: now,
    },
    affinityDelta: 2,
    note: `${name} ${customReaction ?? 'muestra su comportamiento natural en el hábitat.'}`,
  };
}

export function upgradeHabitatState(habitat: SanctuaryHabitat): SanctuaryHabitat {
  const nextLevel = habitat.upgradeLevel + 1;
  return {
    ...habitat,
    upgradeLevel: nextLevel,
    capacity: habitat.capacity + 1,
    harmonyLevel: clampIndicator(habitat.harmonyLevel + 6),
  };
}

export function computeHabitatEffectiveHarmony(
  habitat: SanctuaryHabitat,
  residents: readonly CreatureInstance[]
): number {
  if (residents.length === 0) return habitat.harmonyLevel;
  const totalDelta = residents.reduce(
    (sum, resident) =>
      sum + evaluateHabitatCompatibility(habitat, resident.speciesId).harmonyBonus,
    0
  );
  return clampIndicator(habitat.harmonyLevel + totalDelta);
}
