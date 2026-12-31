import { create } from 'zustand';
import { getStorageAdapter } from '@/core/persistence/localStorageAdapter';
import type {
  InventoryModuleState,
  PlayerBonusKey,
  PlayerEquipmentSlot,
} from '@/core/types';
import { getItemDefinitionById } from '@/data/inventory/itemsCatalog';
import { getRecipeById } from '@/data/processing/recipesCatalog';
import {
  addStackItemToState,
  computePlayerBonuses,
  createEquipmentInstance,
  createInitialInventoryState,
  equipItemInState,
  unequipSlotInState,
  useConsumableFromState,
} from '@/engines/inventory';

const INVENTORY_STORAGE_KEY = 'inventory-module-v7';

interface InventoryStoreState extends InventoryModuleState {
  isHydrated: boolean;
  lastFeedback: { ok: boolean; message: string } | null;

  hydrate: () => Promise<void>;
  getBonuses: () => Required<Record<PlayerBonusKey, number>>;
  equipItem: (slot: PlayerEquipmentSlot, instanceId: string) => Promise<boolean>;
  unequipSlot: (slot: PlayerEquipmentSlot) => Promise<void>;
  grantStackReward: (
    itemId: string,
    quantity: number,
    originLabel: string,
    rewardKey?: string
  ) => Promise<boolean>;
  grantEquipmentItem: (itemId: string) => Promise<boolean>;
  grantPlayerProgression: (xp: number, knowledge: number, rewardKey?: string) => Promise<boolean>;
  adjustCurrency: (delta: number) => Promise<boolean>;
  craftRecipe: (recipeId: string) => Promise<boolean>;
  consumeItem: (itemId: string) => Promise<boolean>;
  clearFeedback: () => void;
}

function extractPersistable(state: InventoryStoreState): InventoryModuleState {
  return {
    baseCapacity: state.baseCapacity,
    currency: state.currency ?? 0,
    equipmentInstances: state.equipmentInstances,
    stacks: state.stacks,
    equipped: state.equipped,
    grantedRewardKeys: state.grantedRewardKeys,
    playerXp: state.playerXp,
    knowledgePoints: state.knowledgePoints,
  };
}

export const useInventoryStore = create<InventoryStoreState>((set, get) => ({
  ...createInitialInventoryState(),
  isHydrated: false,
  lastFeedback: null,

  hydrate: async () => {
    const adapter = getStorageAdapter();
    const saved = await adapter.getItem<InventoryModuleState>(INVENTORY_STORAGE_KEY);
    if (saved && Array.isArray(saved.equipmentInstances) && saved.stacks) {
      set({
        ...createInitialInventoryState(),
        ...saved,
        isHydrated: true,
      });
      return;
    }

    const initial = createInitialInventoryState();
    await adapter.setItem(INVENTORY_STORAGE_KEY, initial);
    set({ ...initial, isHydrated: true });
  },

  getBonuses: () => {
    const state = get();
    return computePlayerBonuses(state.equipped, state.equipmentInstances);
  },

  equipItem: async (slot, instanceId) => {
    const current = extractPersistable(get());
    const result = equipItemInState(current, slot, instanceId);
    if (!result.ok || !result.data) {
      set({ lastFeedback: { ok: false, message: result.error ?? 'No se pudo equipar.' } });
      return false;
    }

    const ok = await getStorageAdapter().setItem(INVENTORY_STORAGE_KEY, result.data);
    if (!ok) {
      set({ lastFeedback: { ok: false, message: 'No se pudo guardar el equipamiento.' } });
      return false;
    }

    const inst = result.data.equipmentInstances.find((i) => i.instanceId === instanceId);
    const def = inst ? getItemDefinitionById(inst.itemId) : undefined;
    set({
      ...result.data,
      lastFeedback: {
        ok: true,
        message: `${def?.name ?? 'Objeto'} equipado en ${slot}.`,
      },
    });
    return true;
  },

  unequipSlot: async (slot) => {
    const current = extractPersistable(get());
    const next = unequipSlotInState(current, slot);
    await getStorageAdapter().setItem(INVENTORY_STORAGE_KEY, next);
    set({
      ...next,
      lastFeedback: { ok: true, message: `Ranura ${slot} desequipada.` },
    });
  },

  grantStackReward: async (itemId, quantity, originLabel, rewardKey) => {
    const current = extractPersistable(get());
    const next = addStackItemToState(current, itemId, quantity, originLabel, rewardKey);
    if (next === current) return false;
    const ok = await getStorageAdapter().setItem(INVENTORY_STORAGE_KEY, next);
    if (!ok) return false;
    set(next);
    return true;
  },

  grantEquipmentItem: async (itemId) => {
    const instance = createEquipmentInstance(itemId);
    if (!instance) return false;
    const current = extractPersistable(get());
    const next: InventoryModuleState = {
      ...current,
      equipmentInstances: [instance, ...current.equipmentInstances],
    };
    const ok = await getStorageAdapter().setItem(INVENTORY_STORAGE_KEY, next);
    if (!ok) return false;
    const def = getItemDefinitionById(itemId);
    set({
      ...next,
      lastFeedback: { ok: true, message: `Obtenido: ${def?.name ?? itemId}.` },
    });
    return true;
  },

  grantPlayerProgression: async (xp, knowledge, rewardKey) => {
    const current = extractPersistable(get());
    if (rewardKey && current.grantedRewardKeys.includes(rewardKey)) {
      return true;
    }
    if (xp <= 0 && knowledge <= 0 && !rewardKey) return true;
    const next: InventoryModuleState = {
      ...current,
      playerXp: current.playerXp + Math.max(0, Math.round(xp)),
      knowledgePoints: current.knowledgePoints + Math.max(0, Math.round(knowledge)),
      grantedRewardKeys: rewardKey
        ? [...current.grantedRewardKeys, rewardKey]
        : current.grantedRewardKeys,
    };
    const ok = await getStorageAdapter().setItem(INVENTORY_STORAGE_KEY, next);
    if (!ok) return false;
    set(next);
    return true;
  },

  adjustCurrency: async (delta) => {
    const current = extractPersistable(get());
    const nextCurrency = (current.currency ?? 0) + Math.round(delta);
    if (nextCurrency < 0) {
      set({ lastFeedback: { ok: false, message: 'Moneda insuficiente.' } });
      return false;
    }
    const next: InventoryModuleState = { ...current, currency: nextCurrency };
    const ok = await getStorageAdapter().setItem(INVENTORY_STORAGE_KEY, next);
    if (!ok) return false;
    set(next);
    return true;
  },

  craftRecipe: async (recipeId) => {
    const recipe = getRecipeById(recipeId);
    if (!recipe) {
      set({ lastFeedback: { ok: false, message: 'Receta no encontrada.' } });
      return false;
    }
    const current = extractPersistable(get());
    const currentCurrency = current.currency ?? 0;
    if (currentCurrency < recipe.currencyCost) {
      set({
        lastFeedback: {
          ok: false,
          message: `Moneda insuficiente (${currentCurrency}/${recipe.currencyCost}).`,
        },
      });
      return false;
    }
    for (const input of recipe.inputs) {
      const avail = current.stacks[input.itemId]?.quantity ?? 0;
      if (avail < input.quantity) {
        set({
          lastFeedback: {
            ok: false,
            message: `Faltan materiales para «${recipe.name}». La producción se detiene hasta disponer de todos.`,
          },
        });
        return false;
      }
    }

    const nextStacks = { ...current.stacks };
    const now = new Date().toISOString();
    for (const input of recipe.inputs) {
      const existing = nextStacks[input.itemId];
      if (!existing) continue;
      const rem = existing.quantity - input.quantity;
      if (rem <= 0) {
        delete nextStacks[input.itemId];
      } else {
        nextStacks[input.itemId] = { ...existing, quantity: rem, updatedAt: now };
      }
    }

    const outExisting = nextStacks[recipe.output.itemId];
    nextStacks[recipe.output.itemId] = {
      itemId: recipe.output.itemId,
      quantity: (outExisting?.quantity ?? 0) + recipe.output.quantity,
      lastOriginLabel:
        recipe.family === 'procesamiento'
          ? `Procesamiento: ${recipe.name}`
          : `Fabricación: ${recipe.name}`,
      updatedAt: now,
      quality: recipe.output.quality,
      storageGroup: recipe.family === 'procesamiento' ? 'departamento' : 'mochila',
    };

    const next: InventoryModuleState = {
      ...current,
      currency: currentCurrency - recipe.currencyCost,
      stacks: nextStacks,
    };
    const ok = await getStorageAdapter().setItem(INVENTORY_STORAGE_KEY, next);
    if (!ok) return false;
    set({
      ...next,
      lastFeedback: {
        ok: true,
        message: `Completado: «${recipe.name}» (+${recipe.output.quantity} calidad ${recipe.output.quality}).`,
      },
    });
    return true;
  },

  consumeItem: async (itemId) => {
    const current = extractPersistable(get());
    const result = useConsumableFromState(current, itemId);
    if (!result.ok || !result.data) {
      set({ lastFeedback: { ok: false, message: result.error ?? 'No se pudo usar.' } });
      return false;
    }

    const ok = await getStorageAdapter().setItem(INVENTORY_STORAGE_KEY, result.data.nextState);
    if (!ok) {
      set({ lastFeedback: { ok: false, message: 'No se pudo guardar el cambio.' } });
      return false;
    }

    set({
      ...result.data.nextState,
      lastFeedback: { ok: true, message: result.data.message },
    });
    return true;
  },

  clearFeedback: () => set({ lastFeedback: null }),
}));
