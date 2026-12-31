import type {
  EquipmentItemInstance,
  PlayerBonusKey,
  PlayerBonusMap,
  PlayerLoadout,
} from '@/core/types';

/**
 * Límites máximos configurables de bonificaciones del jugador.
 * Garantizan que acumular objetos jamás alcance probabilidades del 100 % ni desequilibre el juego.
 */
export const PLAYER_BONUS_CAPS: Record<PlayerBonusKey, number> = {
  exploration_item_chance: 0.25,
  exploration_egg_chance: 0.14,
  exploration_secret_chance: 0.2,
  exploration_discovery_bonus: 0.28,
  capture_chance_bonus: 0.22,
  capture_alert_reduction: 0.3,
  research_xp_bonus: 0.45,
  player_xp_bonus: 0.35,
  idle_efficiency_bonus: 0.35,
  material_yield_bonus: 0.4,
  processing_quality_bonus: 0.35,
  /** Límite estricto para variocolor (nunca 100 %, no duplica ×2 de características). */
  variocolor_find_bonus: 0.08,
  inventory_capacity_bonus: 60,
};

/**
 * ÚNICO punto centralizado para calcular las bonificaciones totales del equipamiento del jugador.
 * - Solo lee objetos equipados por el jugador (las criaturas nunca equipan objetos).
 * - Nunca modifica `baseCharacteristics`.
 * - Aplica los límites máximos configurados en `PLAYER_BONUS_CAPS`.
 */
export function computePlayerBonuses(
  equipped: PlayerLoadout,
  equipmentInstances: readonly EquipmentItemInstance[]
): Required<Record<PlayerBonusKey, number>> {
  const totals: Record<PlayerBonusKey, number> = {
    exploration_item_chance: 0,
    exploration_egg_chance: 0,
    exploration_secret_chance: 0,
    exploration_discovery_bonus: 0,
    capture_chance_bonus: 0,
    capture_alert_reduction: 0,
    research_xp_bonus: 0,
    player_xp_bonus: 0,
    idle_efficiency_bonus: 0,
    material_yield_bonus: 0,
    processing_quality_bonus: 0,
    variocolor_find_bonus: 0,
    inventory_capacity_bonus: 0,
  };

  const seenInstanceIds = new Set<string>();
  const instanceIds = Object.values(equipped).filter((id): id is string => Boolean(id));

  for (const instanceId of instanceIds) {
    if (seenInstanceIds.has(instanceId)) continue;
    seenInstanceIds.add(instanceId);

    const instance = equipmentInstances.find((item) => item.instanceId === instanceId);
    if (!instance) continue;

    for (const [rawKey, rawValue] of Object.entries(instance.bonuses)) {
      const key = rawKey as PlayerBonusKey;
      if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) continue;
      totals[key] += Math.max(0, rawValue);
    }
  }

  for (const key of Object.keys(totals) as PlayerBonusKey[]) {
    totals[key] = Number(Math.min(PLAYER_BONUS_CAPS[key], totals[key]).toFixed(3));
  }

  return totals;
}

/** Aplica una probabilidad base más un bono acotado sin alcanzar nunca el 100 %. */
export function applyCappedChance(
  baseChance: number,
  bonus: number,
  maxAllowedChance: number = 0.94
): number {
  const safeMax = Math.min(0.95, maxAllowedChance);
  return Math.max(0, Math.min(safeMax, baseChance + Math.max(0, bonus)));
}

export function formatBonusDiff(
  currentBonuses: PlayerBonusMap | undefined,
  candidateBonuses: PlayerBonusMap | undefined,
  key: PlayerBonusKey
): number {
  const cur = currentBonuses?.[key] ?? 0;
  const cand = candidateBonuses?.[key] ?? 0;
  return Number((cand - cur).toFixed(3));
}
