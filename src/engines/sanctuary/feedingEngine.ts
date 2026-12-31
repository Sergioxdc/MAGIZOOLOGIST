import type {
  FoodTypeId,
  HabitatFeedingConfig,
  SanctuaryHabitat,
} from '@/core/types';

export const FEEDING_CONFIG_DEFAULTS = {
  /** Periodo estándar de alimentación por hábitat (1 hora real). */
  DEFAULT_CYCLE_SECONDS: 3600,
  /** Unidades base por criatura alojada y periodo. */
  DEFAULT_UNITS_PER_CREATURE: 1,
} as const;

export function createDefaultFeedingConfig(
  nowIso: string = new Date().toISOString(),
  foodId: FoodTypeId = 'frutas'
): HabitatFeedingConfig {
  return {
    autoFeedEnabled: true,
    foodId,
    unitsPerCreaturePerCycle: FEEDING_CONFIG_DEFAULTS.DEFAULT_UNITS_PER_CREATURE,
    cycleSeconds: FEEDING_CONFIG_DEFAULTS.DEFAULT_CYCLE_SECONDS,
    lastFedAt: nowIso,
    isFed: true,
  };
}

export function getHabitatFeedingConfig(
  habitat: SanctuaryHabitat,
  nowIso: string = new Date().toISOString()
): HabitatFeedingConfig {
  return habitat.feedingConfig ?? createDefaultFeedingConfig(nowIso);
}

export interface AutoFeedingProcessResult {
  habitats: SanctuaryHabitat[];
  foodInventory: Record<FoodTypeId, number>;
  cyclesProcessed: number;
  totalUnitsConsumed: number;
  unfedHabitatNames: string[];
}

/**
 * Procesa la alimentación automatizable por hábitat en tiempo real (Documento Maestro v1.0 §6.4).
 * - Si el alimento disponible alcanza: consume las unidades y mantiene `isFed: true`.
 * - Si no alcanza o la automatización está desactivada: marca `isFed: false`.
 *   La criatura deja de ganar experiencia, pero PUEDE continuar trabajando sin penalizaciones destructivas.
 */
export function processHabitatAutoFeeding(
  habitats: readonly SanctuaryHabitat[],
  foodInventory: Record<FoodTypeId, number>,
  nowIso: string = new Date().toISOString()
): AutoFeedingProcessResult {
  const nowMs = new Date(nowIso).getTime();
  const nextFood: Record<FoodTypeId, number> = { ...foodInventory };
  let cyclesProcessed = 0;
  let totalUnitsConsumed = 0;
  const unfedHabitatNames: string[] = [];

  const nextHabitats = habitats.map((habitat) => {
    const config = getHabitatFeedingConfig(habitat, nowIso);
    const residentCount = habitat.residentCreatureIds.length;

    if (residentCount === 0) {
      return {
        ...habitat,
        feedingConfig: { ...config, isFed: true, lastFedAt: nowIso },
      };
    }

    if (!config.autoFeedEnabled) {
      const updated: HabitatFeedingConfig = { ...config, isFed: false };
      unfedHabitatNames.push(habitat.name);
      return { ...habitat, feedingConfig: updated };
    }

    const lastMs = new Date(config.lastFedAt).getTime();
    const elapsedSeconds =
      Number.isFinite(lastMs) && Number.isFinite(nowMs) && nowMs > lastMs
        ? Math.min(8 * 3600, (nowMs - lastMs) / 1000)
        : 0;

    const cycleSeconds = Math.max(60, config.cycleSeconds);
    const elapsedCycles = Math.floor(elapsedSeconds / cycleSeconds);

    if (elapsedCycles <= 0) {
      const available = nextFood[config.foodId] ?? 0;
      const needed = residentCount * config.unitsPerCreaturePerCycle;
      const isFed = config.isFed || available >= needed;
      if (!isFed) unfedHabitatNames.push(habitat.name);
      return {
        ...habitat,
        feedingConfig: { ...config, isFed },
      };
    }

    const unitsPerCycle = residentCount * config.unitsPerCreaturePerCycle;
    const available = Math.max(0, nextFood[config.foodId] ?? 0);
    const neededTotal = elapsedCycles * unitsPerCycle;

    if (available >= neededTotal) {
      nextFood[config.foodId] = available - neededTotal;
      cyclesProcessed += elapsedCycles;
      totalUnitsConsumed += neededTotal;
      return {
        ...habitat,
        feedingConfig: { ...config, lastFedAt: nowIso, isFed: true },
      };
    }

    // Consume lo que alcance para ciclos completos y marca falta de alimento si queda pendiente
    const affordableCycles = Math.floor(available / Math.max(1, unitsPerCycle));
    if (affordableCycles > 0) {
      const consumed = affordableCycles * unitsPerCycle;
      nextFood[config.foodId] = available - consumed;
      cyclesProcessed += affordableCycles;
      totalUnitsConsumed += consumed;
    }

    unfedHabitatNames.push(habitat.name);
    return {
      ...habitat,
      feedingConfig: { ...config, lastFedAt: nowIso, isFed: false },
    };
  });

  return {
    habitats: nextHabitats,
    foodInventory: nextFood,
    cyclesProcessed,
    totalUnitsConsumed,
    unfedHabitatNames,
  };
}
