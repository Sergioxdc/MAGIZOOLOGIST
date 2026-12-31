import type {
  DomainResult,
  EquipmentItemInstance,
  InventoryItemDefinition,
  InventoryModuleState,
  PlayerEquipmentSlot,
} from '@/core/types';
import { getItemDefinitionById } from '@/data/inventory/itemsCatalog';
import { computePlayerBonuses } from './bonusEngine';

export const BASE_INVENTORY_CAPACITY = 40;

export function createInitialInventoryState(): InventoryModuleState {
  const now = new Date().toISOString();

  const starterEquipment: EquipmentItemInstance[] = [
    createEquipmentInstance('guantes-captura', 'eq-starter-guantes', now),
    createEquipmentInstance('diario-campo', 'eq-starter-diario', now),
    createEquipmentInstance('botas-explorador', 'eq-starter-botas', now),
    createEquipmentInstance('amuleto-suerte', 'eq-starter-amuleto', now),
    createEquipmentInstance('mochila-encantada', 'eq-starter-mochila', now),
    createEquipmentInstance('catalejo-magico', 'eq-starter-catalejo', now),
    createEquipmentInstance('capa-musgo', 'eq-starter-capa', now),
    createEquipmentInstance('sombrero-senderista', 'eq-starter-sombrero', now),
    createEquipmentInstance('colgante-afinidad', 'eq-starter-colgante', now),
  ].filter((item): item is EquipmentItemInstance => Boolean(item));

  return {
    baseCapacity: BASE_INVENTORY_CAPACITY,
    currency: 150,
    equipmentInstances: starterEquipment,
    stacks: {
      'mat-corteza-plateada': {
        itemId: 'mat-corteza-plateada',
        quantity: 6,
        lastOriginLabel: 'Dotación inicial',
        updatedAt: now,
      },
      'mat-musgo-runico': {
        itemId: 'mat-musgo-runico',
        quantity: 5,
        lastOriginLabel: 'Dotación inicial',
        updatedAt: now,
      },
      'cons-infusion-lucidez': {
        itemId: 'cons-infusion-lucidez',
        quantity: 3,
        lastOriginLabel: 'Dotación inicial',
        updatedAt: now,
      },
      'cons-cuaderno-anotado': {
        itemId: 'cons-cuaderno-anotado',
        quantity: 2,
        lastOriginLabel: 'Dotación inicial',
        updatedAt: now,
      },
      'esp-sello-orden': {
        itemId: 'esp-sello-orden',
        quantity: 1,
        lastOriginLabel: 'Iniciación en el Santuario',
        updatedAt: now,
      },
    },
    equipped: {
      manos: 'eq-starter-guantes',
      accesorio: 'eq-starter-diario',
      calzado: 'eq-starter-botas',
    },
    grantedRewardKeys: [],
    playerXp: 0,
    knowledgePoints: 0,
  };
}

export function createEquipmentInstance(
  itemId: string,
  instanceId?: string,
  nowIso: string = new Date().toISOString()
): EquipmentItemInstance | null {
  const def = getItemDefinitionById(itemId);
  if (!def || def.category !== 'equipable') return null;

  return {
    instanceId:
      instanceId ?? `eq-${itemId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    itemId: def.id,
    rarity: def.rarity,
    originLabel: def.originLabel,
    obtainedAt: nowIso,
    bonuses: { ...def.bonuses },
  };
}

export function getEffectiveInventoryCapacity(state: InventoryModuleState): number {
  const bonuses = computePlayerBonuses(state.equipped, state.equipmentInstances);
  return state.baseCapacity + Math.round(bonuses.inventory_capacity_bonus);
}

export function getUsedInventorySlots(state: InventoryModuleState): number {
  return state.equipmentInstances.length + Object.keys(state.stacks).length;
}

export function validateEquipItem(
  state: InventoryModuleState,
  slot: PlayerEquipmentSlot,
  instanceId: string
): DomainResult<InventoryItemDefinition> {
  const instance = state.equipmentInstances.find((item) => item.instanceId === instanceId);
  if (!instance) {
    return { ok: false, error: 'Este objeto no pertenece al inventario del jugador.' };
  }

  const def = getItemDefinitionById(instance.itemId);
  if (!def || def.category !== 'equipable' || !def.equipmentSlot) {
    return { ok: false, error: 'Este objeto no es equipable.' };
  }

  if (def.equipmentSlot !== slot) {
    return {
      ok: false,
      error: `«${def.name}» solo puede equiparse en la ranura ${def.equipmentSlot}.`,
    };
  }

  const equippedElsewhere = Object.entries(state.equipped).find(
    ([otherSlot, equippedId]) => otherSlot !== slot && equippedId === instanceId
  );
  if (equippedElsewhere) {
    return {
      ok: false,
      error: 'Este objeto ya está equipado en otra ranura.',
    };
  }

  return { ok: true, data: def };
}

export function equipItemInState(
  state: InventoryModuleState,
  slot: PlayerEquipmentSlot,
  instanceId: string
): DomainResult<InventoryModuleState> {
  const validation = validateEquipItem(state, slot, instanceId);
  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  return {
    ok: true,
    data: {
      ...state,
      equipped: {
        ...state.equipped,
        [slot]: instanceId,
      },
    },
  };
}

export function unequipSlotInState(
  state: InventoryModuleState,
  slot: PlayerEquipmentSlot
): InventoryModuleState {
  const nextEquipped = { ...state.equipped };
  delete nextEquipped[slot];
  return {
    ...state,
    equipped: nextEquipped,
  };
}

export function addStackItemToState(
  state: InventoryModuleState,
  itemId: string,
  quantity: number,
  originLabel: string,
  rewardKey?: string
): InventoryModuleState {
  if (quantity <= 0) return state;
  if (rewardKey && state.grantedRewardKeys.includes(rewardKey)) {
    return state;
  }

  const now = new Date().toISOString();
  const existing = state.stacks[itemId];
  const nextStacks = {
    ...state.stacks,
    [itemId]: {
      itemId,
      quantity: (existing?.quantity ?? 0) + Math.floor(quantity),
      lastOriginLabel: originLabel,
      updatedAt: now,
    },
  };

  return {
    ...state,
    stacks: nextStacks,
    grantedRewardKeys: rewardKey
      ? [...state.grantedRewardKeys, rewardKey]
      : state.grantedRewardKeys,
  };
}

export function useConsumableFromState(
  state: InventoryModuleState,
  itemId: string
): DomainResult<{ nextState: InventoryModuleState; message: string }> {
  const def = getItemDefinitionById(itemId);
  const stack = state.stacks[itemId];
  if (!def || def.category !== 'consumible' || !def.consumableEffect) {
    return { ok: false, error: 'Este objeto no se puede consumir.' };
  }
  if (!stack || stack.quantity <= 0) {
    return { ok: false, error: `No quedan unidades de ${def.name}.` };
  }

  const remaining = stack.quantity - 1;
  const nextStacks = { ...state.stacks };
  if (remaining <= 0) {
    delete nextStacks[itemId];
  } else {
    nextStacks[itemId] = { ...stack, quantity: remaining };
  }

  const playerXp =
    def.consumableEffect.kind === 'xp_jugador'
      ? state.playerXp + def.consumableEffect.amount
      : state.playerXp;
  const knowledgePoints =
    def.consumableEffect.kind === 'conocimiento'
      ? state.knowledgePoints + def.consumableEffect.amount
      : state.knowledgePoints;

  return {
    ok: true,
    data: {
      nextState: {
        ...state,
        stacks: nextStacks,
        playerXp,
        knowledgePoints,
      },
      message: `Usaste ${def.name} (${def.consumableEffect.label}).`,
    },
  };
}
