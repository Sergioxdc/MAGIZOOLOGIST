import { create } from 'zustand';
import { getStorageAdapter } from '@/core/persistence/localStorageAdapter';
import type { CreatureInstance, CreaturesModuleState } from '@/core/types';
import {
  addCreatureWithoutDuplicates,
  createCreatureInstance,
  grantCreatureExperience,
  registerClueInBestiary,
  registerDiscoveryInBestiary,
} from '@/engines/creatures';
import { createDemoCreaturesState, getSpeciesById } from '@/data/creatures';

const CREATURES_STORAGE_KEY = 'creatures-module-v2';

interface CreaturesStoreState extends CreaturesModuleState {
  isHydrated: boolean;
  hydrate: (ownerId: string) => Promise<void>;
  grantExperienceToCreature: (creatureId: string, amount: number) => Promise<void>;
  addCapturedCreature: (creature: CreatureInstance) => Promise<boolean>;
  recordSighting: (speciesId: string, isVariocolor: boolean, locationLabel: string) => Promise<void>;
  recordClueDiscovery: (speciesId: string, clueId: string, locationLabel: string) => Promise<void>;
  updateCreatureSanctuaryLink: (
    creatureId: string,
    habitatId: string | undefined,
    status: CreatureInstance['assignment']['status']
  ) => Promise<void>;
  adjustCreatureAffinity: (creatureId: string, delta: number) => Promise<void>;
  setCreaturesIdleAssignment: (
    creatureIds: readonly string[],
    assignment: CreatureInstance['assignment']
  ) => Promise<void>;
  addDemoSpecimen: (speciesId: string, isVariocolor: boolean, ownerId: string) => Promise<CreatureInstance | null>;
  resetDemoData: (ownerId: string) => Promise<void>;
}

/**
 * Store del módulo de Criaturas y Bestiario (Fase 2).
 * Delega toda la lógica de negocio al motor centralizado `src/engines/creatures`.
 */
export const useCreaturesStore = create<CreaturesStoreState>((set, get) => ({
  collection: [],
  bestiary: {},
  isHydrated: false,

  hydrate: async (ownerId) => {
    const adapter = getStorageAdapter();
    const saved = await adapter.getItem<CreaturesModuleState>(CREATURES_STORAGE_KEY);
    if (saved && Array.isArray(saved.collection) && saved.bestiary) {
      set({
        collection: saved.collection,
        bestiary: saved.bestiary,
        isHydrated: true,
      });
      return;
    }

    const demo = createDemoCreaturesState(ownerId);
    await adapter.setItem(CREATURES_STORAGE_KEY, demo);
    set({
      collection: demo.collection,
      bestiary: demo.bestiary,
      isHydrated: true,
    });
  },

  grantExperienceToCreature: async (creatureId, amount) => {
    const current = get().collection;
    const target = current.find((item) => item.id === creatureId);
    if (!target) return;

    const species = getSpeciesById(target.speciesId);
    if (!species) return;

    const updated = grantCreatureExperience(target, species, amount);
    const nextCollection = current.map((item) => (item.id === creatureId ? updated : item));
    const nextState: CreaturesModuleState = {
      collection: nextCollection,
      bestiary: get().bestiary,
    };

    set(nextState);
    await getStorageAdapter().setItem(CREATURES_STORAGE_KEY, nextState);
  },

  addCapturedCreature: async (creature) => {
    const nextCollection = addCreatureWithoutDuplicates(get().collection, creature);
    const nextBestiary = registerDiscoveryInBestiary(get().bestiary, creature, {
      markCaptured: true,
    });
    const nextState: CreaturesModuleState = {
      collection: nextCollection,
      bestiary: nextBestiary,
    };
    const ok = await getStorageAdapter().setItem(CREATURES_STORAGE_KEY, nextState);
    if (!ok) return false;
    set(nextState);
    return true;
  },

  recordSighting: async (speciesId, isVariocolor, locationLabel) => {
    const nextBestiary = registerDiscoveryInBestiary(
      get().bestiary,
      {
        speciesId,
        isVariocolor,
        obtainedAt: new Date().toISOString(),
        obtainedLocationLabel: locationLabel,
      },
      { markCaptured: false }
    );
    const nextState: CreaturesModuleState = {
      collection: get().collection,
      bestiary: nextBestiary,
    };
    set(nextState);
    await getStorageAdapter().setItem(CREATURES_STORAGE_KEY, nextState);
  },

  recordClueDiscovery: async (speciesId, clueId, locationLabel) => {
    const nextBestiary = registerClueInBestiary(
      get().bestiary,
      speciesId,
      clueId,
      locationLabel
    );
    const nextState: CreaturesModuleState = {
      collection: get().collection,
      bestiary: nextBestiary,
    };
    set(nextState);
    await getStorageAdapter().setItem(CREATURES_STORAGE_KEY, nextState);
  },

  updateCreatureSanctuaryLink: async (creatureId, habitatId, status) => {
    const nextCollection = get().collection.map((item) =>
      item.id === creatureId
        ? {
            ...item,
            assignedHabitatId: habitatId,
            assignment: { ...item.assignment, status },
            updatedAt: new Date().toISOString(),
          }
        : item
    );
    const nextState: CreaturesModuleState = {
      collection: nextCollection,
      bestiary: get().bestiary,
    };
    set(nextState);
    await getStorageAdapter().setItem(CREATURES_STORAGE_KEY, nextState);
  },

  adjustCreatureAffinity: async (creatureId, delta) => {
    if (delta === 0) return;
    const nextCollection = get().collection.map((item) =>
      item.id === creatureId
        ? {
            ...item,
            affinityWithKeeper: Math.max(
              0,
              Math.min(100, Math.round(item.affinityWithKeeper + delta))
            ),
            updatedAt: new Date().toISOString(),
          }
        : item
    );
    const nextState: CreaturesModuleState = {
      collection: nextCollection,
      bestiary: get().bestiary,
    };
    set(nextState);
    await getStorageAdapter().setItem(CREATURES_STORAGE_KEY, nextState);
  },

  setCreaturesIdleAssignment: async (creatureIds, assignment) => {
    const idSet = new Set(creatureIds);
    const nextCollection = get().collection.map((item) =>
      idSet.has(item.id)
        ? {
            ...item,
            assignment: { ...assignment },
            updatedAt: new Date().toISOString(),
          }
        : item
    );
    const nextState: CreaturesModuleState = {
      collection: nextCollection,
      bestiary: get().bestiary,
    };
    set(nextState);
    await getStorageAdapter().setItem(CREATURES_STORAGE_KEY, nextState);
  },

  addDemoSpecimen: async (speciesId, isVariocolor, ownerId) => {
    const species = getSpeciesById(speciesId);
    if (!species) return null;

    const randomPersonality =
      species.possiblePersonalities[
        Math.floor(Math.random() * species.possiblePersonalities.length)
      ];

    const specimen = createCreatureInstance({
      ownerId,
      species,
      level: 1,
      isVariocolor,
      personality: randomPersonality,
      individualOffsets: {
        fuerza: Math.floor(Math.random() * 3),
        resistencia: Math.floor(Math.random() * 3),
        velocidad: Math.floor(Math.random() * 3),
        inteligencia: Math.floor(Math.random() * 3),
        percepcion: Math.floor(Math.random() * 3),
        afinidadMagica: Math.floor(Math.random() * 3),
      },
    });

    const nextCollection = addCreatureWithoutDuplicates(get().collection, specimen);
    const nextBestiary = registerDiscoveryInBestiary(get().bestiary, specimen);
    const nextState: CreaturesModuleState = {
      collection: nextCollection,
      bestiary: nextBestiary,
    };

    set(nextState);
    await getStorageAdapter().setItem(CREATURES_STORAGE_KEY, nextState);
    return specimen;
  },

  resetDemoData: async (ownerId) => {
    const demo = createDemoCreaturesState(ownerId);
    set(demo);
    await getStorageAdapter().setItem(CREATURES_STORAGE_KEY, demo);
  },
}));
