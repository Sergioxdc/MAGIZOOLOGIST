import { create } from 'zustand';
import { GAME_RULES } from '@/core/constants/gameRules';
import { getStorageAdapter } from '@/core/persistence/localStorageAdapter';
import type {
  CareActionType,
  CareRecord,
  CreatureWellbeingState,
  FoodTypeId,
  SanctuaryState,
} from '@/core/types';
import {
  createInitialDemoFoodInventory,
  createInitialFacilities,
  createInitialHabitats,
  getFoodById,
} from '@/data/sanctuary';
import {
  assignCreatureToHabitatList,
  createDefaultFeedingConfig,
  createDefaultWellbeing,
  evaluateHabitatCompatibility,
  evolveWellbeingOverTime,
  feedCreatureInSanctuary,
  getHabitatFeedingConfig,
  performCareInteraction,
  processHabitatAutoFeeding,
  removeCreatureFromHabitatList,
  upgradeHabitatState,
  validateHabitatAssignment,
} from '@/engines/sanctuary';
import { useCreaturesStore } from './useCreaturesStore';

const SANCTUARY_STORAGE_KEY = 'sanctuary-module-v4';

function createInitialSanctuaryState(ownerId: string, sanctuaryName: string): SanctuaryState {
  const now = new Date().toISOString();
  return {
    id: `sanctuary-${ownerId}`,
    ownerId,
    schemaVersion: GAME_RULES.SCHEMA_VERSION,
    updatedAt: now,
    name: sanctuaryName,
    level: 1,
    habitats: createInitialHabitats(),
    facilities: createInitialFacilities(),
    wellbeingByCreature: {},
    demoFoodInventory: createInitialDemoFoodInventory(),
    careHistory: [],
    atmosphereLevel: 78,
    lastVisitedAt: now,
  };
}

interface SanctuaryStoreState extends SanctuaryState {
  isHydrated: boolean;
  lastFeedback: { ok: boolean; message: string } | null;

  hydrate: (ownerId: string, sanctuaryName: string) => Promise<void>;
  refreshWellbeingForTime: () => Promise<void>;
  assignCreature: (habitatId: string, creatureId: string, ownerId: string) => Promise<boolean>;
  removeCreature: (creatureId: string) => Promise<void>;
  feedCreature: (creatureId: string, foodId: FoodTypeId) => Promise<boolean>;
  interactWithCreature: (
    creatureId: string,
    actionType: Exclude<CareActionType, 'alimentar'>
  ) => Promise<void>;
  upgradeHabitat: (habitatId: string) => Promise<void>;
  updateHabitatFeedingConfig: (
    habitatId: string,
    patch: Partial<{ autoFeedEnabled: boolean; foodId: FoodTypeId }>
  ) => Promise<void>;
  processAutoFeedingCycle: () => Promise<void>;
  isCreatureFed: (creatureId: string) => boolean;
  refillDemoFoods: () => Promise<void>;
  clearFeedback: () => void;
}

function appendCareRecord(
  history: CareRecord[],
  record: Omit<CareRecord, 'id' | 'performedAt'>
): CareRecord[] {
  const next: CareRecord = {
    id: `care-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    performedAt: new Date().toISOString(),
    ...record,
  };
  return [next, ...history].slice(0, 18);
}

function extractPersistable(state: SanctuaryStoreState): SanctuaryState {
  return {
    id: state.id,
    ownerId: state.ownerId,
    schemaVersion: state.schemaVersion,
    updatedAt: new Date().toISOString(),
    name: state.name,
    level: state.level,
    habitats: state.habitats,
    facilities: state.facilities,
    wellbeingByCreature: state.wellbeingByCreature,
    demoFoodInventory: state.demoFoodInventory,
    careHistory: state.careHistory,
    atmosphereLevel: state.atmosphereLevel,
    lastVisitedAt: new Date().toISOString(),
  };
}

export const useSanctuaryStore = create<SanctuaryStoreState>((set, get) => ({
  ...createInitialSanctuaryState('local-player-001', 'Claro de las Linternas'),
  isHydrated: false,
  lastFeedback: null,

  hydrate: async (ownerId, sanctuaryName) => {
    const adapter = getStorageAdapter();
    const saved = await adapter.getItem<SanctuaryState>(SANCTUARY_STORAGE_KEY);
    let base: SanctuaryState;

    if (saved && Array.isArray(saved.habitats)) {
      base = {
        ...createInitialSanctuaryState(ownerId, sanctuaryName),
        ...saved,
        name: sanctuaryName,
      };
    } else {
      base = createInitialSanctuaryState(ownerId, sanctuaryName);
      // Alojamiento inicial acogedor para la primera visita (solo si los ejemplares existen)
      const collection = useCreaturesStore.getState().collection;
      const brillin = collection.find((c) => c.speciesId === 'brillin');
      const ramafiel = collection.find((c) => c.speciesId === 'ramafiel');
      const velumbrio = collection.find((c) => c.speciesId === 'velumbrio');

      if (brillin) {
        base.habitats = assignCreatureToHabitatList(base.habitats, 'hab-claro-natural', brillin.id);
        await useCreaturesStore.getState().updateCreatureSanctuaryLink(brillin.id, 'hab-claro-natural', 'disponible');
      }
      if (ramafiel) {
        base.habitats = assignCreatureToHabitatList(base.habitats, 'hab-refugio-boscoso', ramafiel.id);
        await useCreaturesStore.getState().updateCreatureSanctuaryLink(ramafiel.id, 'hab-refugio-boscoso', 'disponible');
      }
      if (velumbrio) {
        base.habitats = assignCreatureToHabitatList(base.habitats, 'hab-refugio-nocturno', velumbrio.id);
        await useCreaturesStore.getState().updateCreatureSanctuaryLink(velumbrio.id, 'hab-refugio-nocturno', 'disponible');
      }
    }

    // Evolucionar bienestar real con marcas de tiempo para todos los ejemplares
    const now = new Date().toISOString();
    const collection = useCreaturesStore.getState().collection;
    const evolvedMap: Record<string, CreatureWellbeingState> = { ...base.wellbeingByCreature };

    for (const creature of collection) {
      const existing = evolvedMap[creature.id] ?? createDefaultWellbeing(creature.id);
      const habitat = base.habitats.find((h) => h.residentCreatureIds.includes(creature.id));
      const compat = habitat
        ? evaluateHabitatCompatibility(habitat, creature.speciesId).level
        : null;
      evolvedMap[creature.id] = evolveWellbeingOverTime(existing, compat, now);
    }

    // Procesar alimentación automatizable por hábitat en tiempo real (Documento Maestro §6.4)
    const feedingResult = processHabitatAutoFeeding(
      base.habitats,
      base.demoFoodInventory,
      now
    );

    const nextState: SanctuaryState = {
      ...base,
      habitats: feedingResult.habitats,
      demoFoodInventory: feedingResult.foodInventory,
      wellbeingByCreature: evolvedMap,
      lastVisitedAt: now,
      updatedAt: now,
    };

    set({ ...nextState, isHydrated: true });
    await adapter.setItem(SANCTUARY_STORAGE_KEY, nextState);
  },

  refreshWellbeingForTime: async () => {
    const state = get();
    const collection = useCreaturesStore.getState().collection;
    const now = new Date().toISOString();
    const evolvedMap: Record<string, CreatureWellbeingState> = { ...state.wellbeingByCreature };

    for (const creature of collection) {
      const existing = evolvedMap[creature.id] ?? createDefaultWellbeing(creature.id);
      const habitat = state.habitats.find((h) => h.residentCreatureIds.includes(creature.id));
      const compat = habitat
        ? evaluateHabitatCompatibility(habitat, creature.speciesId).level
        : null;
      evolvedMap[creature.id] = evolveWellbeingOverTime(existing, compat, now);
    }

    const next = { ...extractPersistable(state), wellbeingByCreature: evolvedMap };
    set(next);
    await getStorageAdapter().setItem(SANCTUARY_STORAGE_KEY, next);
  },

  assignCreature: async (habitatId, creatureId, ownerId) => {
    const state = get();
    const habitat = state.habitats.find((h) => h.id === habitatId);
    const creature = useCreaturesStore.getState().collection.find((c) => c.id === creatureId);
    if (!habitat || !creature) {
      set({ lastFeedback: { ok: false, message: 'No se encontró la criatura o el hábitat.' } });
      return false;
    }

    const validation = validateHabitatAssignment(creature, ownerId, habitat, state.habitats);
    if (!validation.ok) {
      set({ lastFeedback: { ok: false, message: validation.error ?? 'Asignación no válida.' } });
      return false;
    }

    const nextHabitats = assignCreatureToHabitatList(state.habitats, habitatId, creatureId);
    const nextWellbeing = {
      ...state.wellbeingByCreature,
      [creatureId]:
        state.wellbeingByCreature[creatureId] ?? createDefaultWellbeing(creatureId),
    };
    const compat = evaluateHabitatCompatibility(habitat, creature.speciesId);

    await useCreaturesStore
      .getState()
      .updateCreatureSanctuaryLink(creatureId, habitatId, creature.assignment.status);

    const next = {
      ...extractPersistable(state),
      habitats: nextHabitats,
      wellbeingByCreature: nextWellbeing,
      careHistory: appendCareRecord(state.careHistory, {
        creatureId,
        actionType: 'observar',
        note: `${creature.nickname ?? creature.speciesName} llegó a «${habitat.name}» (${compat.label}).`,
      }),
    };

    set({
      ...next,
      lastFeedback: {
        ok: true,
        message: `${creature.nickname ?? creature.speciesName} asignada a «${habitat.name}» (${compat.label}).`,
      },
    });
    await getStorageAdapter().setItem(SANCTUARY_STORAGE_KEY, next);
    return true;
  },

  removeCreature: async (creatureId) => {
    const state = get();
    const creature = useCreaturesStore.getState().collection.find((c) => c.id === creatureId);
    const nextHabitats = removeCreatureFromHabitatList(state.habitats, creatureId);

    await useCreaturesStore
      .getState()
      .updateCreatureSanctuaryLink(creatureId, undefined, 'disponible');

    const nextWellbeing = { ...state.wellbeingByCreature };
    if (nextWellbeing[creatureId]) {
      nextWellbeing[creatureId] = { ...nextWellbeing[creatureId], isResting: false };
    }

    const next = {
      ...extractPersistable(state),
      habitats: nextHabitats,
      wellbeingByCreature: nextWellbeing,
    };
    set({
      ...next,
      lastFeedback: {
        ok: true,
        message: `${creature?.nickname ?? creature?.speciesName ?? 'Criatura'} regresó al estado disponible.`,
      },
    });
    await getStorageAdapter().setItem(SANCTUARY_STORAGE_KEY, next);
  },

  feedCreature: async (creatureId, foodId) => {
    const state = get();
    const creature = useCreaturesStore.getState().collection.find((c) => c.id === creatureId);
    const food = getFoodById(foodId);
    if (!creature || !food) return false;

    const currentQty = state.demoFoodInventory[foodId] ?? 0;
    if (currentQty <= 0) {
      set({
        lastFeedback: { ok: false, message: `No quedan unidades de ${food.name}.` },
      });
      return false;
    }

    const currentWellbeing =
      state.wellbeingByCreature[creatureId] ?? createDefaultWellbeing(creatureId);
    const result = feedCreatureInSanctuary(creature, currentWellbeing, food);
    await useCreaturesStore.getState().adjustCreatureAffinity(creatureId, result.affinityDelta);

    const next = {
      ...extractPersistable(state),
      demoFoodInventory: { ...state.demoFoodInventory, [foodId]: currentQty - 1 },
      wellbeingByCreature: { ...state.wellbeingByCreature, [creatureId]: result.wellbeing },
      careHistory: appendCareRecord(state.careHistory, {
        creatureId,
        actionType: 'alimentar',
        foodId,
        note: result.note,
      }),
    };

    set({ ...next, lastFeedback: { ok: true, message: result.note } });
    await getStorageAdapter().setItem(SANCTUARY_STORAGE_KEY, next);
    return true;
  },

  interactWithCreature: async (creatureId, actionType) => {
    const state = get();
    const creature = useCreaturesStore.getState().collection.find((c) => c.id === creatureId);
    if (!creature) return;

    const currentWellbeing =
      state.wellbeingByCreature[creatureId] ?? createDefaultWellbeing(creatureId);
    const result = performCareInteraction(creature, currentWellbeing, actionType);
    await useCreaturesStore.getState().adjustCreatureAffinity(creatureId, result.affinityDelta);

    if (actionType === 'descansar') {
      await useCreaturesStore
        .getState()
        .updateCreatureSanctuaryLink(
          creatureId,
          creature.assignedHabitatId,
          result.wellbeing.isResting ? 'en_descanso' : 'disponible'
        );
    }

    const next = {
      ...extractPersistable(state),
      wellbeingByCreature: { ...state.wellbeingByCreature, [creatureId]: result.wellbeing },
      careHistory: appendCareRecord(state.careHistory, {
        creatureId,
        actionType,
        note: result.note,
      }),
    };

    set({ ...next, lastFeedback: { ok: true, message: result.note } });
    await getStorageAdapter().setItem(SANCTUARY_STORAGE_KEY, next);
  },

  upgradeHabitat: async (habitatId) => {
    const state = get();
    const nextHabitats = state.habitats.map((habitat) =>
      habitat.id === habitatId ? upgradeHabitatState(habitat) : habitat
    );
    const upgraded = nextHabitats.find((h) => h.id === habitatId);
    const nextLevel = Math.max(
      state.level,
      Math.floor(nextHabitats.reduce((sum, h) => sum + h.upgradeLevel, 0) / nextHabitats.length)
    );

    const next = {
      ...extractPersistable(state),
      level: nextLevel,
      habitats: nextHabitats,
    };
    set({
      ...next,
      lastFeedback: {
        ok: true,
        message: `«${upgraded?.name ?? 'Hábitat'}» mejorado a Nv. ${upgraded?.upgradeLevel ?? 2} (+1 capacidad).`,
      },
    });
    await getStorageAdapter().setItem(SANCTUARY_STORAGE_KEY, next);
  },

  updateHabitatFeedingConfig: async (habitatId, patch) => {
    const state = get();
    const now = new Date().toISOString();
    const nextHabitats = state.habitats.map((habitat) => {
      if (habitat.id !== habitatId) return habitat;
      const currentCfg = getHabitatFeedingConfig(habitat, now);
      return {
        ...habitat,
        feedingConfig: {
          ...currentCfg,
          ...patch,
          lastFedAt: currentCfg.lastFedAt || now,
        },
      };
    });
    const next = { ...extractPersistable(state), habitats: nextHabitats };
    set({
      ...next,
      lastFeedback: {
        ok: true,
        message: 'Configuración de alimentación automática actualizada para el hábitat.',
      },
    });
    await getStorageAdapter().setItem(SANCTUARY_STORAGE_KEY, next);
  },

  processAutoFeedingCycle: async () => {
    const state = get();
    const now = new Date().toISOString();
    const result = processHabitatAutoFeeding(state.habitats, state.demoFoodInventory, now);
    const next = {
      ...extractPersistable(state),
      habitats: result.habitats,
      demoFoodInventory: result.foodInventory,
    };
    const msg =
      result.unfedHabitatNames.length > 0
        ? `Alimentación actualizada. Sin alimento suficiente en: ${result.unfedHabitatNames.join(', ')} (sin XP, pero siguen trabajando).`
        : result.totalUnitsConsumed > 0
          ? `Alimentación procesada (${result.totalUnitsConsumed} unidad/es consumidas).`
          : 'Todos los hábitats tienen alimento al día.';
    set({ ...next, lastFeedback: { ok: result.unfedHabitatNames.length === 0, message: msg } });
    await getStorageAdapter().setItem(SANCTUARY_STORAGE_KEY, next);
  },

  isCreatureFed: (creatureId) => {
    const habitat = get().habitats.find((h) => h.residentCreatureIds.includes(creatureId));
    if (!habitat) return true;
    const cfg = habitat.feedingConfig ?? createDefaultFeedingConfig();
    return cfg.isFed;
  },

  refillDemoFoods: async () => {
    const state = get();
    const next = {
      ...extractPersistable(state),
      demoFoodInventory: createInitialDemoFoodInventory(),
    };
    set({
      ...next,
      lastFeedback: { ok: true, message: 'Despensa temporal de demostración repuesta.' },
    });
    await getStorageAdapter().setItem(SANCTUARY_STORAGE_KEY, next);
  },

  clearFeedback: () => set({ lastFeedback: null }),
}));
