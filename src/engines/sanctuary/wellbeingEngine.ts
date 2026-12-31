import type {
  CreatureWellbeingState,
  HabitatCompatibilityLevel,
  SanctuaryHabitat,
} from '@/core/types';

/**
 * Configuración equilibrada y NO castigadora del bienestar (Fase 4).
 * Las criaturas nunca mueren ni sufren daños irreversibles si el jugador se ausenta.
 */
export const WELLBEING_CONFIG = {
  /** Descenso suave de saciedad por hora (aprox. 2 puntos/hora). */
  HUNGER_DECAY_PER_HOUR: 2,
  /** Recuperación de energía por hora al descansar en el santuario. */
  ENERGY_RECOVERY_RESTING_PER_HOUR: 16,
  /** Descenso leve de energía por hora cuando no descansa. */
  ENERGY_DECAY_AWAKE_PER_HOUR: 1.5,
  /** Suelos seguros para evitar castigos extremos tras ausencias prolongadas. */
  MIN_HUNGER_FLOOR: 20,
  MIN_HAPPINESS_FLOOR: 30,
  MIN_ENERGY_FLOOR: 20,
  MIN_HEALTH_FLOOR: 60,
} as const;

export function clampIndicator(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function createDefaultWellbeing(creatureId: string): CreatureWellbeingState {
  return {
    creatureId,
    hunger: 76,
    happiness: 80,
    energy: 82,
    health: 96,
    isResting: false,
    lastUpdatedAt: new Date().toISOString(),
  };
}

/**
 * Evalúa la compatibilidad ambiental de una especie con un hábitat concreto.
 * Influye en el bienestar y la armonía del santuario.
 */
export function evaluateHabitatCompatibility(
  habitat: SanctuaryHabitat,
  speciesId: string
): { level: HabitatCompatibilityLevel; label: string; harmonyBonus: number } {
  if (habitat.preferredSpeciesIds.includes(speciesId)) {
    return { level: 'ideal', label: 'Hábitat ideal', harmonyBonus: 8 };
  }
  if (habitat.compatibleSpeciesIds.includes(speciesId)) {
    return { level: 'compatible', label: 'Compatible', harmonyBonus: 2 };
  }
  return { level: 'incomoda', label: 'Poco adecuada', harmonyBonus: -6 };
}

/**
 * Evolución temporal real del bienestar basada en marcas de tiempo.
 * Centralizada aquí (nunca en componentes React) y sin depender de tener la pestaña abierta.
 */
export function evolveWellbeingOverTime(
  wellbeing: CreatureWellbeingState,
  compatibility: HabitatCompatibilityLevel | null,
  nowIso: string = new Date().toISOString()
): CreatureWellbeingState {
  const prevMs = new Date(wellbeing.lastUpdatedAt).getTime();
  const nowMs = new Date(nowIso).getTime();
  if (!Number.isFinite(prevMs) || !Number.isFinite(nowMs) || nowMs <= prevMs) {
    return wellbeing;
  }

  // Tope suave de 72h por ciclo de cálculo para mantener estabilidad numérica
  const elapsedHours = Math.min(72, (nowMs - prevMs) / (1000 * 60 * 60));
  if (elapsedHours < 0.01) {
    return wellbeing;
  }

  const nextHunger = Math.max(
    WELLBEING_CONFIG.MIN_HUNGER_FLOOR,
    wellbeing.hunger - elapsedHours * WELLBEING_CONFIG.HUNGER_DECAY_PER_HOUR
  );

  const nextEnergy = wellbeing.isResting
    ? Math.min(
        100,
        wellbeing.energy + elapsedHours * WELLBEING_CONFIG.ENERGY_RECOVERY_RESTING_PER_HOUR
      )
    : Math.max(
        WELLBEING_CONFIG.MIN_ENERGY_FLOOR,
        wellbeing.energy - elapsedHours * WELLBEING_CONFIG.ENERGY_DECAY_AWAKE_PER_HOUR
      );

  const targetHappiness =
    compatibility === 'ideal' ? 88 : compatibility === 'compatible' ? 74 : 52;
  const happinessDrift = (targetHappiness - wellbeing.happiness) * Math.min(1, elapsedHours * 0.08);
  const nextHappiness = Math.max(
    WELLBEING_CONFIG.MIN_HAPPINESS_FLOOR,
    wellbeing.happiness + happinessDrift
  );

  const healthTarget = nextHunger >= 40 && nextHappiness >= 50 ? 100 : 82;
  const healthDrift = (healthTarget - wellbeing.health) * Math.min(1, elapsedHours * 0.05);
  const nextHealth = Math.max(
    WELLBEING_CONFIG.MIN_HEALTH_FLOOR,
    wellbeing.health + healthDrift
  );

  return {
    ...wellbeing,
    hunger: clampIndicator(nextHunger),
    energy: clampIndicator(nextEnergy),
    happiness: clampIndicator(nextHappiness),
    health: clampIndicator(nextHealth),
    lastUpdatedAt: nowIso,
  };
}

export interface AffinityRankInfo {
  level: number;
  label: string;
  description: string;
}

/** Rangos configurables de afinidad individual con el cuidador. */
export function getAffinityRank(affinity: number): AffinityRankInfo {
  if (affinity >= 85) {
    return {
      level: 5,
      label: 'Vínculo Extraordinario',
      description: 'Confianza plena; desbloqueará reacciones únicas en fases futuras.',
    };
  }
  if (affinity >= 65) {
    return {
      level: 4,
      label: 'Compañera Leal',
      description: 'Busca activamente la compañía de su cuidador.',
    };
  }
  if (affinity >= 45) {
    return {
      level: 3,
      label: 'Cercana',
      description: 'Se siente cómoda y relajada durante los cuidados diarios.',
    };
  }
  if (affinity >= 25) {
    return {
      level: 2,
      label: 'Familiar',
      description: 'Comienza a responder con curiosidad y confianza.',
    };
  }
  return {
    level: 1,
    label: 'Recién Llegada',
    description: 'Todavía está conociendo el ritmo tranquilo del santuario.',
  };
}

/** Calcula el bienestar medio global de las criaturas alojadas. */
export function getAverageWellbeingScore(
  states: readonly CreatureWellbeingState[]
): number {
  if (states.length === 0) return 0;
  const sum = states.reduce(
    (acc, w) => acc + (w.hunger + w.happiness + w.energy + w.health) / 4,
    0
  );
  return Math.round(sum / states.length);
}
