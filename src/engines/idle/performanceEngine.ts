import type {
  CreatureInstance,
  CreatureSpecies,
  IdleActivityDefinition,
  IdleRewardItem,
} from '@/core/types';
import { getEffectiveCharacteristics } from '@/engines/creatures';

/**
 * Fórmula centralizada y configurable de rendimiento Idle (Fase 5).
 *
 * REGLAS DE DISEÑO:
 * - Reutiliza `getEffectiveCharacteristics()` de la Fase 2, que aplica el multiplicador
 *   variocolor ×2 UNA SOLA VEZ. Prohibido volver a multiplicar `isVariocolor` aquí.
 * - No existen elementos ni clases/roles fijos de combate.
 * - Preparada para futuros bonos externos (equipamiento del jugador, instalaciones, investigación).
 */
export const PERFORMANCE_CONFIG = {
  /** Valor de referencia de una característica media para escalar eficiencia. */
  BASELINE_STAT_VALUE: 18,
  /** Tope de bono por habilidades naturales coincidentes. */
  MAX_ABILITY_BONUS: 0.36,
  /** Bono por cada etiqueta de habilidad coincidente. */
  ABILITY_TAG_BONUS: 0.12,
  /** Tope de bono por compatibilidades armoniosas entre especies del equipo. */
  MAX_SYNERGY_BONUS: 0.24,
  /** Bono por cada par armonioso. */
  HARMONIOUS_PAIR_BONUS: 0.08,
  /** Límites seguros del multiplicador total de eficiencia para evitar descontrol. */
  MIN_EFFICIENCY: 0.85,
  MAX_EFFICIENCY: 3.0,
} as const;

export interface ExternalIdleBonuses {
  /** Futuro equipamiento exclusivo del jugador. */
  playerEquipmentBonus?: number;
  /** Futuras mejoras de instalaciones del santuario. */
  facilityBonus?: number;
  /** Futuros nodos de investigación. */
  researchBonus?: number;
}

export interface ActivityPerformanceEstimate {
  efficiencyMultiplier: number;
  effectiveDurationSeconds: number;
  workScore: number;
  abilityBonus: number;
  synergyBonus: number;
  scaledRewards: IdleRewardItem[];
}

export function calculateActivityPerformance(
  activity: IdleActivityDefinition,
  creatures: readonly CreatureInstance[],
  speciesLookup: (speciesId: string) => CreatureSpecies | undefined,
  externalBonuses: ExternalIdleBonuses = {}
): ActivityPerformanceEstimate {
  if (creatures.length === 0) {
    return {
      efficiencyMultiplier: 1,
      effectiveDurationSeconds: activity.baseDurationSeconds,
      workScore: 0,
      abilityBonus: 0,
      synergyBonus: 0,
      scaledRewards: activity.baseRewards.map((r) => ({ ...r })),
    };
  }

  // 1. Puntuación basada en las características EFECTIVAS (incluye ×2 variocolor una sola vez)
  let totalStatScore = 0;
  let matchingAbilityCount = 0;

  for (const creature of creatures) {
    const stats = getEffectiveCharacteristics(creature);
    const primarySum = activity.primaryCharacteristics.reduce(
      (sum, key) => sum + stats[key],
      0
    );
    const avgPrimary = primarySum / Math.max(1, activity.primaryCharacteristics.length);
    totalStatScore += avgPrimary;

    for (const ability of creature.naturalAbilities) {
      if (activity.preferredAbilityTags.includes(ability.utilityTag)) {
        matchingAbilityCount += 1;
      }
    }
  }

  // 2. Sinergias por compatibilidad real entre especies participantes
  let harmoniousPairs = 0;
  for (let i = 0; i < creatures.length; i += 1) {
    const speciesA = speciesLookup(creatures[i].speciesId);
    if (!speciesA) continue;
    for (let j = i + 1; j < creatures.length; j += 1) {
      const compat = speciesA.compatibilities.find(
        (c) => c.speciesId === creatures[j].speciesId
      );
      if (compat?.affinity === 'armonia') {
        harmoniousPairs += 1;
      }
    }
  }

  const normalizedStatRatio =
    totalStatScore / (PERFORMANCE_CONFIG.BASELINE_STAT_VALUE * creatures.length);
  const teamSizeBonus = Math.max(0, creatures.length - 1) * 0.14;
  const abilityBonus = Math.min(
    PERFORMANCE_CONFIG.MAX_ABILITY_BONUS,
    matchingAbilityCount * PERFORMANCE_CONFIG.ABILITY_TAG_BONUS
  );
  const synergyBonus = Math.min(
    PERFORMANCE_CONFIG.MAX_SYNERGY_BONUS,
    harmoniousPairs * PERFORMANCE_CONFIG.HARMONIOUS_PAIR_BONUS
  );
  const externalSum =
    (externalBonuses.playerEquipmentBonus ?? 0) +
    (externalBonuses.facilityBonus ?? 0) +
    (externalBonuses.researchBonus ?? 0);

  const rawEfficiency =
    0.72 + normalizedStatRatio * 0.48 + teamSizeBonus + abilityBonus + synergyBonus + externalSum;

  const efficiencyMultiplier = Number(
    Math.max(
      PERFORMANCE_CONFIG.MIN_EFFICIENCY,
      Math.min(PERFORMANCE_CONFIG.MAX_EFFICIENCY, rawEfficiency)
    ).toFixed(2)
  );

  // A mayor eficiencia, menor duración efectiva (mínimo 35% de la base)
  const effectiveDurationSeconds = Math.max(
    Math.ceil(activity.baseDurationSeconds * 0.35),
    Math.round(activity.baseDurationSeconds / efficiencyMultiplier)
  );

  // Escalar únicamente recompensas de trabajo (recurso/material/ingrediente/conocimiento).
  // No duplicar automáticamente la XP global del jugador.
  const workRewardScale = Math.max(1, Math.min(2.4, 0.8 + efficiencyMultiplier * 0.45));
  const scaledRewards: IdleRewardItem[] = activity.baseRewards.map((reward) => {
    if (reward.kind === 'xp_jugador') {
      return { ...reward };
    }
    return {
      ...reward,
      quantity: Math.max(reward.quantity, Math.round(reward.quantity * workRewardScale)),
    };
  });

  return {
    efficiencyMultiplier,
    effectiveDurationSeconds,
    workScore: Math.round(totalStatScore),
    abilityBonus,
    synergyBonus,
    scaledRewards,
  };
}
