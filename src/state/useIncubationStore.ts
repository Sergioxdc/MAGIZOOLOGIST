import { create } from 'zustand';
import { getStorageAdapter } from '@/core/persistence/localStorageAdapter';
import type { CreatureInstance, EggInstance, IncubationModuleState } from '@/core/types';
import { getSpeciesById } from '@/data/creatures';
import { getTimeAuthorityProvider } from '@/engines/idle';
import {
  addEggWithoutDuplicates,
  advanceIncubatorsByTime,
  createEggInstance,
  createInitialIncubationState,
  evaluateIncubationEnvironment,
  hatchEggToCreature,
  identifyEggInstance,
  validateCaretakerAssignment,
} from '@/engines/incubation';
import { useCreaturesStore } from './useCreaturesStore';

const INCUBATION_STORAGE_KEY = 'incubation-module-v6';

interface IncubationStoreState extends IncubationModuleState {
  isHydrated: boolean;
  lastFeedback: { ok: boolean; message: string } | null;
  lastHatchedCreature: CreatureInstance | null;

  hydrate: () => Promise<void>;
  tickIncubation: () => Promise<void>;
  simulateOfflineTime: (seconds: number) => Promise<void>;
  discoverEgg: (params: {
    id?: string;
    speciesId: string;
    originRegionId: string;
    originZoneId?: string;
    originLabel: string;
    isIdentified?: boolean;
    isVariocolor?: boolean;
  }) => Promise<EggInstance | null>;
  identifyEgg: (eggId: string) => Promise<void>;
  placeEggInIncubator: (incubatorId: string, eggId: string) => Promise<boolean>;
  assignCaretaker: (incubatorId: string, creatureId: string, ownerId: string) => Promise<boolean>;
  removeCaretaker: (incubatorId: string) => Promise<void>;
  startIncubation: (incubatorId: string) => Promise<boolean>;
  hatchEgg: (incubatorId: string, ownerId: string) => Promise<CreatureInstance | null>;
  clearHatchedModal: () => void;
}

function extractPersistable(state: IncubationStoreState): IncubationModuleState {
  return {
    eggs: state.eggs,
    incubators: state.incubators,
    hatchedEggIds: state.hatchedEggIds,
    lastIncubationCheckAt: state.lastIncubationCheckAt,
    lastOfflineSummary: state.lastOfflineSummary,
    offlineCapHours: state.offlineCapHours,
  };
}

export const useIncubationStore = create<IncubationStoreState>((set, get) => ({
  ...createInitialIncubationState(),
  isHydrated: false,
  lastFeedback: null,
  lastHatchedCreature: null,

  hydrate: async () => {
    const adapter = getStorageAdapter();
    const saved = await adapter.getItem<IncubationModuleState>(INCUBATION_STORAGE_KEY);
    const now = getTimeAuthorityProvider().getNowIso();

    if (saved && Array.isArray(saved.eggs) && Array.isArray(saved.incubators)) {
      const advanced = advanceIncubatorsByTime(
        { ...createInitialIncubationState(now), ...saved },
        useCreaturesStore.getState().collection,
        getSpeciesById,
        now
      );
      set({ ...advanced, isHydrated: true });
      await adapter.setItem(INCUBATION_STORAGE_KEY, advanced);
      return;
    }

    // Semilla inicial de demostración: 1 huevo sin identificar + 1 huevo de Brillín listo para probar
    const initial = createInitialIncubationState(now);
    const brillin = getSpeciesById('brillin');
    const ramafiel = getSpeciesById('ramafiel');
    if (brillin) {
      initial.eggs.push(
        createEggInstance({
          id: 'demo-egg-brillin-01',
          species: brillin,
          originRegionId: 'bosque-susurros',
          originZoneId: 'claro-linternas',
          originLabel: 'Claro de las Linternas · Bosque de los Susurros',
          isIdentified: true,
          isVariocolor: false,
          discoveredAt: now,
        })
      );
    }
    if (ramafiel) {
      initial.eggs.push(
        createEggInstance({
          id: 'demo-egg-mystery-02',
          species: ramafiel,
          originRegionId: 'bosque-susurros',
          originZoneId: 'arboleda-antigua',
          originLabel: 'Arboleda Antigua · Bosque de los Susurros',
          isIdentified: false,
          isVariocolor: false,
          discoveredAt: now,
        })
      );
    }

    set({ ...initial, isHydrated: true });
    await adapter.setItem(INCUBATION_STORAGE_KEY, initial);
  },

  tickIncubation: async () => {
    const current = extractPersistable(get());
    const hasRunning = current.eggs.some((e) => e.incubationStatus === 'en_incubacion');
    if (!hasRunning) return;

    const now = getTimeAuthorityProvider().getNowIso();
    const advanced = advanceIncubatorsByTime(
      current,
      useCreaturesStore.getState().collection,
      getSpeciesById,
      now
    );
    if (advanced === current) return;
    set(advanced);
    await getStorageAdapter().setItem(INCUBATION_STORAGE_KEY, advanced);
  },

  simulateOfflineTime: async (seconds) => {
    const current = extractPersistable(get());
    const now = getTimeAuthorityProvider().getNowIso();
    const advanced = advanceIncubatorsByTime(
      current,
      useCreaturesStore.getState().collection,
      getSpeciesById,
      now,
      seconds
    );
    const summary = advanced.lastOfflineSummary;
    set({
      ...advanced,
      lastFeedback: summary
        ? {
            ok: true,
            message: summary.wasCappedAtEightHours
              ? `Incubación offline: ${Math.round(summary.elapsedSeconds / 3600)} h → limitadas a ${summary.capHours} h. Huevos listos: ${summary.readyEggs}.`
              : `Incubación offline: ${summary.effectiveSeconds} s contabilizados. Huevos con progreso: ${summary.progressedEggs}, listos: ${summary.readyEggs}.`,
          }
        : null,
    });
    await getStorageAdapter().setItem(INCUBATION_STORAGE_KEY, advanced);
  },

  discoverEgg: async (params) => {
    const species = getSpeciesById(params.speciesId);
    if (!species) return null;

    const egg = createEggInstance({
      id: params.id,
      species,
      originRegionId: params.originRegionId,
      originZoneId: params.originZoneId,
      originLabel: params.originLabel,
      isIdentified: params.isIdentified ?? false,
      isVariocolor: params.isVariocolor,
      discoveredAt: getTimeAuthorityProvider().getNowIso(),
    });

    const current = extractPersistable(get());
    const nextState: IncubationModuleState = {
      ...current,
      eggs: addEggWithoutDuplicates(current.eggs, egg),
    };
    set({
      ...nextState,
      lastFeedback: {
        ok: true,
        message: egg.isIdentified
          ? `¡Huevo de ${species.name} descubierto en ${egg.originLabel}!`
          : `¡Huevo sin identificar descubierto en ${egg.originLabel}!`,
      },
    });
    await getStorageAdapter().setItem(INCUBATION_STORAGE_KEY, nextState);
    return egg;
  },

  identifyEgg: async (eggId) => {
    const current = extractPersistable(get());
    const egg = current.eggs.find((e) => e.id === eggId);
    if (!egg || egg.isIdentified) return;
    const species = getSpeciesById(egg.speciesId);
    if (!species) return;

    const identified = identifyEggInstance(egg, species);
    const nextState: IncubationModuleState = {
      ...current,
      eggs: current.eggs.map((e) => (e.id === eggId ? identified : e)),
    };
    set({
      ...nextState,
      lastFeedback: {
        ok: true,
        message: `Análisis completado: ¡el huevo pertenece a la especie ${species.name}!`,
      },
    });
    await getStorageAdapter().setItem(INCUBATION_STORAGE_KEY, nextState);
  },

  placeEggInIncubator: async (incubatorId, eggId) => {
    const current = extractPersistable(get());
    const incubator = current.incubators.find((i) => i.id === incubatorId);
    const egg = current.eggs.find((e) => e.id === eggId);
    if (!incubator || !egg) return false;
    if (!incubator.isUnlocked) {
      set({ lastFeedback: { ok: false, message: 'Esta incubadora aún está bloqueada.' } });
      return false;
    }
    if (incubator.eggId) {
      set({ lastFeedback: { ok: false, message: 'Esta incubadora ya contiene un huevo.' } });
      return false;
    }
    if (egg.incubationStatus !== 'disponible_incubar') {
      set({ lastFeedback: { ok: false, message: 'Este huevo no está disponible para incubar.' } });
      return false;
    }
    const alreadyPlaced = current.incubators.find((inc) => inc.eggId === egg.id);
    if (alreadyPlaced) {
      set({
        lastFeedback: {
          ok: false,
          message: `Este huevo ya está colocado en «${alreadyPlaced.name}».`,
        },
      });
      return false;
    }

    const nextState: IncubationModuleState = {
      ...current,
      incubators: current.incubators.map((inc) =>
        inc.id === incubatorId ? { ...inc, eggId: egg.id, startedAt: null, completedAt: null } : inc
      ),
    };
    set({
      ...nextState,
      lastFeedback: {
        ok: true,
        message: `Huevo colocado en «${incubator.name}». Puedes asignar una criatura cuidadora e iniciar.`,
      },
    });
    await getStorageAdapter().setItem(INCUBATION_STORAGE_KEY, nextState);
    return true;
  },

  assignCaretaker: async (incubatorId, creatureId, ownerId) => {
    const current = extractPersistable(get());
    const creature = useCreaturesStore.getState().collection.find((c) => c.id === creatureId);
    const incubator = current.incubators.find((i) => i.id === incubatorId);
    if (!creature || !incubator) return false;

    const validation = validateCaretakerAssignment(
      creature,
      ownerId,
      incubatorId,
      current.incubators
    );
    if (!validation.ok) {
      set({ lastFeedback: { ok: false, message: validation.error ?? 'No se puede asignar.' } });
      return false;
    }

    // NOTA: La criatura cuidadora NO queda bloqueada en el motor Idle.
    const nextState: IncubationModuleState = {
      ...current,
      incubators: current.incubators.map((inc) =>
        inc.id === incubatorId ? { ...inc, caretakerCreatureId: creature.id } : inc
      ),
    };
    set({
      ...nextState,
      lastFeedback: {
        ok: true,
        message: `${creature.nickname ?? creature.speciesName} cuida ahora «${incubator.name}».`,
      },
    });
    await getStorageAdapter().setItem(INCUBATION_STORAGE_KEY, nextState);
    return true;
  },

  removeCaretaker: async (incubatorId) => {
    const current = extractPersistable(get());
    const nextState: IncubationModuleState = {
      ...current,
      incubators: current.incubators.map((inc) =>
        inc.id === incubatorId ? { ...inc, caretakerCreatureId: null } : inc
      ),
    };
    set({
      ...nextState,
      lastFeedback: {
        ok: true,
        message: 'Criatura cuidadora retirada sin perder progreso de incubación.',
      },
    });
    await getStorageAdapter().setItem(INCUBATION_STORAGE_KEY, nextState);
  },

  startIncubation: async (incubatorId) => {
    const current = extractPersistable(get());
    const now = getTimeAuthorityProvider().getNowIso();
    const synced = advanceIncubatorsByTime(
      current,
      useCreaturesStore.getState().collection,
      getSpeciesById,
      now
    );

    const incubator = synced.incubators.find((i) => i.id === incubatorId);
    if (!incubator || !incubator.eggId) return false;
    const egg = synced.eggs.find((e) => e.id === incubator.eggId);
    if (!egg || egg.incubationStatus !== 'disponible_incubar') return false;

    const env = evaluateIncubationEnvironment(incubator, egg.speciesId);

    const nextState: IncubationModuleState = {
      ...synced,
      eggs: synced.eggs.map((e) =>
        e.id === egg.id ? { ...e, incubationStatus: 'en_incubacion' } : e
      ),
      incubators: synced.incubators.map((inc) =>
        inc.id === incubatorId ? { ...inc, startedAt: now, completedAt: null } : inc
      ),
      lastIncubationCheckAt:
        new Date(now).getTime() >= new Date(synced.lastIncubationCheckAt).getTime()
          ? now
          : synced.lastIncubationCheckAt,
    };
    set({
      ...nextState,
      lastFeedback: {
        ok: true,
        message: `Incubación iniciada en «${incubator.name}» (${env.label}).`,
      },
    });
    await getStorageAdapter().setItem(INCUBATION_STORAGE_KEY, nextState);
    return true;
  },

  hatchEgg: async (incubatorId, ownerId) => {
    const current = extractPersistable(get());
    const incubator = current.incubators.find((i) => i.id === incubatorId);
    if (!incubator || !incubator.eggId) return null;
    const egg = current.eggs.find((e) => e.id === incubator.eggId);
    if (!egg) return null;
    const species = getSpeciesById(egg.speciesId);
    if (!species) return null;

    const now = getTimeAuthorityProvider().getNowIso();
    const newborn = hatchEggToCreature(egg, species, ownerId, current.hatchedEggIds, now);
    if (!newborn) {
      set({
        lastFeedback: { ok: false, message: 'Este huevo no está listo o ya fue eclosionado.' },
      });
      return null;
    }

    const nextState: IncubationModuleState = {
      ...current,
      hatchedEggIds: [...current.hatchedEggIds, egg.id],
      eggs: current.eggs.map((e) =>
        e.id === egg.id
          ? {
              ...e,
              isIdentified: true,
              discoveryStatus: 'descubierto',
              incubationStatus: 'eclosionado',
              hatchedCreatureId: newborn.id,
              hatchedAt: now,
            }
          : e
      ),
      incubators: current.incubators.map((inc) =>
        inc.id === incubatorId
          ? { ...inc, eggId: null, startedAt: null, completedAt: null }
          : inc
      ),
    };

    // FIX auditoría: registrar primero el ejemplar en la colección/bestiario con ID determinístico (`hatch-${egg.id}`).
    // Si falla el guardado de la colección, el huevo NO se marca como eclosionado y nunca se pierde.
    // Si falla el segundo guardado (incubación), reintentar es seguro porque `addCreatureWithoutDuplicates()` evita duplicados.
    const addedOk = await useCreaturesStore.getState().addCapturedCreature(newborn);
    if (!addedOk) {
      set({
        lastFeedback: {
          ok: false,
          message: 'No se pudo registrar la nueva criatura. El huevo sigue listo para eclosionar.',
        },
      });
      return null;
    }

    const persisted = await getStorageAdapter().setItem(INCUBATION_STORAGE_KEY, nextState);
    if (!persisted) {
      set({
        lastFeedback: {
          ok: false,
          message: 'La criatura fue registrada, pero no se pudo actualizar la incubadora. Reintenta cerrar la eclosión (sin duplicados).',
        },
      });
      return null;
    }

    set({
      ...nextState,
      lastHatchedCreature: newborn,
      lastFeedback: {
        ok: true,
        message: `¡Ha nacido ${newborn.speciesName}${newborn.isVariocolor ? ' variocolor' : ''}! Ya forma parte de tu colección y bestiario.`,
      },
    });
    return newborn;
  },

  clearHatchedModal: () => set({ lastHatchedCreature: null }),
}));
