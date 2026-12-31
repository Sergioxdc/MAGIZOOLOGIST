import { create } from 'zustand';
import { getStorageAdapter } from '@/core/persistence/localStorageAdapter';
import type {
  CaptureMethodId,
  CreatureInstance,
  ExplorationLogEntry,
  ExplorationModuleState,
} from '@/core/types';
import {
  BOSQUE_ZONES,
  createInitialDemoToolsInventory,
  getCaptureToolById,
  getRegionById,
  getZoneById,
} from '@/data/exploration';
import { getSpeciesById } from '@/data/creatures';
import {
  claimCapturedCreature,
  createWildEncounterForZone,
  resolveCaptureAttempt,
  rollZoneExploration,
} from '@/engines/exploration';
import { INCUBATION_CONFIG } from '@/data/incubation/incubationConfig';
import { applyCappedChance } from '@/engines/inventory';
import { useCreaturesStore } from './useCreaturesStore';
import { useIncubationStore } from './useIncubationStore';
import { useInventoryStore } from './useInventoryStore';

const EXPLORATION_STORAGE_KEY = 'exploration-module-v3';

function createInitialExplorationState(): ExplorationModuleState {
  return {
    unlockedRegionIds: ['bosque-susurros'],
    discoveredZoneIds: [BOSQUE_ZONES[0].id],
    foundClueIds: [],
    investigatedClueIds: [],
    discoveredSecretIds: [],
    claimedEncounterIds: [],
    explorationsCount: 0,
    demoToolsInventory: createInitialDemoToolsInventory(),
    activeEncounter: null,
    recentLogs: [],
  };
}

interface ExplorationStoreState extends ExplorationModuleState {
  isHydrated: boolean;
  lastCapturedCreature: CreatureInstance | null;
  hydrate: () => Promise<void>;
  selectZone: (zoneId: string) => Promise<void>;
  exploreZone: (zoneId: string) => Promise<void>;
  investigateClue: (zoneId: string, clueId: string) => Promise<void>;
  triggerDemoEncounter: (zoneId: string, speciesId?: string, isVariocolor?: boolean) => Promise<void>;
  attemptCapture: (methodId: CaptureMethodId, toolId: string | null, ownerId: string) => Promise<void>;
  dismissEncounter: () => Promise<void>;
  refillDemoTools: () => Promise<void>;
}

function appendLog(
  logs: ExplorationLogEntry[],
  entry: Omit<ExplorationLogEntry, 'id' | 'timestamp'>
): ExplorationLogEntry[] {
  const newEntry: ExplorationLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  return [newEntry, ...logs].slice(0, 14);
}

export const useExplorationStore = create<ExplorationStoreState>((set, get) => ({
  ...createInitialExplorationState(),
  isHydrated: false,
  lastCapturedCreature: null,

  hydrate: async () => {
    const adapter = getStorageAdapter();
    const saved = await adapter.getItem<ExplorationModuleState>(EXPLORATION_STORAGE_KEY);
    if (saved && Array.isArray(saved.unlockedRegionIds)) {
      set({
        ...createInitialExplorationState(),
        ...saved,
        isHydrated: true,
      });
      return;
    }

    const initial = createInitialExplorationState();
    await adapter.setItem(EXPLORATION_STORAGE_KEY, initial);
    set({ ...initial, isHydrated: true });
  },

  selectZone: async (zoneId) => {
    const zone = getZoneById(zoneId);
    if (!zone) return;
    const discovered = get().discoveredZoneIds;
    if (discovered.includes(zoneId)) return;

    const nextState: ExplorationModuleState = {
      unlockedRegionIds: get().unlockedRegionIds,
      discoveredZoneIds: [...discovered, zoneId],
      foundClueIds: get().foundClueIds,
      investigatedClueIds: get().investigatedClueIds,
      discoveredSecretIds: get().discoveredSecretIds,
      claimedEncounterIds: get().claimedEncounterIds,
      explorationsCount: get().explorationsCount,
      demoToolsInventory: get().demoToolsInventory,
      activeEncounter: get().activeEncounter,
      recentLogs: get().recentLogs,
    };
    set(nextState);
    await getStorageAdapter().setItem(EXPLORATION_STORAGE_KEY, nextState);
  },

  exploreZone: async (zoneId) => {
    const zone = getZoneById(zoneId);
    if (!zone) return;
    const region = getRegionById(zone.regionId);
    if (!region) return;

    const current = get();
    const discoveredZoneIds = current.discoveredZoneIds.includes(zoneId)
      ? current.discoveredZoneIds
      : [...current.discoveredZoneIds, zoneId];

    const variocolorBonus = useInventoryStore.getState().getBonuses().variocolor_find_bonus;
    const outcome = rollZoneExploration(zone, current, variocolorBonus);

    let foundClueIds = current.foundClueIds;
    let discoveredSecretIds = current.discoveredSecretIds;
    let activeEncounter = current.activeEncounter;
    let recentLogs = current.recentLogs;

    if (outcome.kind === 'pista' && outcome.clue) {
      if (!foundClueIds.includes(outcome.clue.id)) {
        foundClueIds = [...foundClueIds, outcome.clue.id];
      }
      recentLogs = appendLog(recentLogs, {
        zoneId,
        kind: 'pista',
        title: outcome.title,
        detail: outcome.detail,
      });
    } else if (outcome.kind === 'secreto') {
      if (!discoveredSecretIds.includes(zone.secretPlace.id)) {
        discoveredSecretIds = [...discoveredSecretIds, zone.secretPlace.id];
      }
      recentLogs = appendLog(recentLogs, {
        zoneId,
        kind: 'secreto',
        title: outcome.title,
        detail: outcome.detail,
      });
    } else if (outcome.kind === 'encuentro' && outcome.encounter) {
      activeEncounter = outcome.encounter;
      recentLogs = appendLog(recentLogs, {
        zoneId,
        kind: 'encuentro',
        title: outcome.title,
        detail: outcome.detail,
      });
      await useCreaturesStore
        .getState()
        .recordSighting(
          outcome.encounter.speciesId,
          outcome.encounter.isVariocolor,
          `${zone.name} · ${region.name}`
        );
    } else {
      recentLogs = appendLog(recentLogs, {
        zoneId,
        kind: 'recurso',
        title: outcome.title,
        detail: outcome.detail,
      });
    }

    // Probabilidad configurable de hallar un huevo (+ bono acotado de equipamiento del jugador)
    const eggChance = applyCappedChance(
      INCUBATION_CONFIG.EGG_DISCOVERY_CHANCE,
      useInventoryStore.getState().getBonuses().exploration_egg_chance,
      0.65
    );
    if (outcome.kind !== 'encuentro' && Math.random() < eggChance) {
      const poolSpeciesId =
        zone.encounterPool[Math.floor(Math.random() * zone.encounterPool.length)].speciesId;
      const foundEgg = await useIncubationStore.getState().discoverEgg({
        speciesId: poolSpeciesId,
        originRegionId: region.id,
        originZoneId: zone.id,
        originLabel: `${zone.name} · ${region.name}`,
        isIdentified: Math.random() < 0.45,
      });
      if (foundEgg) {
        recentLogs = appendLog(recentLogs, {
          zoneId,
          kind: 'secreto',
          title: foundEgg.isIdentified ? '¡Huevo identificado descubierto!' : '¡Huevo misterioso descubierto!',
          detail: `${foundEgg.hintDescription} Visita las Incubadoras en tu Santuario.`,
        });
      }
    }

    const nextState: ExplorationModuleState = {
      unlockedRegionIds: current.unlockedRegionIds,
      discoveredZoneIds,
      foundClueIds,
      investigatedClueIds: current.investigatedClueIds,
      discoveredSecretIds,
      claimedEncounterIds: current.claimedEncounterIds,
      explorationsCount: current.explorationsCount + 1,
      demoToolsInventory: current.demoToolsInventory,
      activeEncounter,
      recentLogs,
    };

    set({ ...nextState, lastCapturedCreature: null });
    await getStorageAdapter().setItem(EXPLORATION_STORAGE_KEY, nextState);
  },

  investigateClue: async (zoneId, clueId) => {
    const zone = getZoneById(zoneId);
    if (!zone) return;
    const region = getRegionById(zone.regionId);
    const clue = zone.clues.find((c) => c.id === clueId);
    if (!clue || !region) return;

    const current = get();
    if (current.investigatedClueIds.includes(clueId)) return;

    const investigatedClueIds = [...current.investigatedClueIds, clueId];
    const recentLogs = appendLog(current.recentLogs, {
      zoneId,
      kind: 'pista',
      title: `Rastro investigado: ${clue.title}`,
      detail: clue.investigatedText,
    });

    await useCreaturesStore
      .getState()
      .recordClueDiscovery(
        clue.hintedSpeciesId,
        clue.id,
        `${zone.name} · ${region.name}`
      );

    const nextState: ExplorationModuleState = {
      unlockedRegionIds: current.unlockedRegionIds,
      discoveredZoneIds: current.discoveredZoneIds,
      foundClueIds: current.foundClueIds,
      investigatedClueIds,
      discoveredSecretIds: current.discoveredSecretIds,
      claimedEncounterIds: current.claimedEncounterIds,
      explorationsCount: current.explorationsCount,
      demoToolsInventory: current.demoToolsInventory,
      activeEncounter: current.activeEncounter,
      recentLogs,
    };

    set(nextState);
    await getStorageAdapter().setItem(EXPLORATION_STORAGE_KEY, nextState);
  },

  triggerDemoEncounter: async (zoneId, speciesId, isVariocolor) => {
    const zone = getZoneById(zoneId);
    if (!zone) return;
    const region = getRegionById(zone.regionId);
    if (!region) return;

    const current = get();
    const variocolorBonus = useInventoryStore.getState().getBonuses().variocolor_find_bonus;
    const encounter = createWildEncounterForZone(
      zone,
      current,
      speciesId,
      isVariocolor,
      variocolorBonus
    );

    await useCreaturesStore
      .getState()
      .recordSighting(
        encounter.speciesId,
        encounter.isVariocolor,
        `${zone.name} · ${region.name}`
      );

    const nextState: ExplorationModuleState = {
      unlockedRegionIds: current.unlockedRegionIds,
      discoveredZoneIds: current.discoveredZoneIds.includes(zoneId)
        ? current.discoveredZoneIds
        : [...current.discoveredZoneIds, zoneId],
      foundClueIds: current.foundClueIds,
      investigatedClueIds: current.investigatedClueIds,
      discoveredSecretIds: current.discoveredSecretIds,
      claimedEncounterIds: current.claimedEncounterIds,
      explorationsCount: current.explorationsCount,
      demoToolsInventory: current.demoToolsInventory,
      activeEncounter: encounter,
      recentLogs: appendLog(current.recentLogs, {
        zoneId,
        kind: 'encuentro',
        title: encounter.isVariocolor
          ? '¡Encuentro variocolor (demo)!'
          : 'Encuentro salvaje (demo)',
        detail: encounter.behaviorNote,
      }),
    };

    set({ ...nextState, lastCapturedCreature: null });
    await getStorageAdapter().setItem(EXPLORATION_STORAGE_KEY, nextState);
  },

  attemptCapture: async (methodId, toolId, ownerId) => {
    const current = get();
    const encounter = current.activeEncounter;
    if (!encounter || encounter.status !== 'activo') return;

    const species = getSpeciesById(encounter.speciesId);
    const zone = getZoneById(encounter.zoneId);
    const region = getRegionById(encounter.regionId);
    if (!species || !zone || !region) return;

    const tool = toolId ? getCaptureToolById(toolId) : undefined;
    let nextInventory = current.demoToolsInventory;

    if (tool) {
      const qty = current.demoToolsInventory[tool.id] ?? 0;
      if (qty <= 0) return;
      nextInventory = { ...current.demoToolsInventory, [tool.id]: qty - 1 };
    }

    const invBonuses = useInventoryStore.getState().getBonuses();
    const outcome = resolveCaptureAttempt(encounter, species, methodId, tool, Math.random(), {
      captureChanceBonus: invBonuses.capture_chance_bonus,
      alertReduction: invBonuses.capture_alert_reduction,
    });
    let claimedEncounterIds = current.claimedEncounterIds;
    let lastCapturedCreature: CreatureInstance | null = current.lastCapturedCreature;
    let recentLogs = current.recentLogs;
    let updatedEncounter = outcome.encounter;

    if (outcome.result === 'capturada') {
      const captured = claimCapturedCreature(
        outcome.encounter,
        species,
        zone,
        region,
        ownerId,
        claimedEncounterIds
      );
      if (captured) {
        await useCreaturesStore.getState().addCapturedCreature(captured);
        claimedEncounterIds = [...claimedEncounterIds, outcome.encounter.id];
        updatedEncounter = { ...outcome.encounter, capturedCreatureId: captured.id };
        lastCapturedCreature = captured;
        recentLogs = appendLog(recentLogs, {
          zoneId: zone.id,
          kind: 'captura',
          title: `¡${species.name}${captured.isVariocolor ? ' variocolor' : ''} capturado!`,
          detail: `Registrado en ${zone.name} · ${region.name}. ID: ${captured.id}`,
        });
      }
    } else if (outcome.result === 'huida') {
      recentLogs = appendLog(recentLogs, {
        zoneId: zone.id,
        kind: 'huida',
        title: `${species.name} escapó`,
        detail: outcome.message,
      });
    }

    const nextState: ExplorationModuleState = {
      unlockedRegionIds: current.unlockedRegionIds,
      discoveredZoneIds: current.discoveredZoneIds,
      foundClueIds: current.foundClueIds,
      investigatedClueIds: current.investigatedClueIds,
      discoveredSecretIds: current.discoveredSecretIds,
      claimedEncounterIds,
      explorationsCount: current.explorationsCount,
      demoToolsInventory: nextInventory,
      activeEncounter: updatedEncounter,
      recentLogs,
    };

    set({ ...nextState, lastCapturedCreature });
    await getStorageAdapter().setItem(EXPLORATION_STORAGE_KEY, nextState);
  },

  dismissEncounter: async () => {
    const current = get();
    const nextState: ExplorationModuleState = {
      unlockedRegionIds: current.unlockedRegionIds,
      discoveredZoneIds: current.discoveredZoneIds,
      foundClueIds: current.foundClueIds,
      investigatedClueIds: current.investigatedClueIds,
      discoveredSecretIds: current.discoveredSecretIds,
      claimedEncounterIds: current.claimedEncounterIds,
      explorationsCount: current.explorationsCount,
      demoToolsInventory: current.demoToolsInventory,
      activeEncounter: null,
      recentLogs: current.recentLogs,
    };
    set({ ...nextState, lastCapturedCreature: null });
    await getStorageAdapter().setItem(EXPLORATION_STORAGE_KEY, nextState);
  },

  refillDemoTools: async () => {
    const current = get();
    const nextState: ExplorationModuleState = {
      unlockedRegionIds: current.unlockedRegionIds,
      discoveredZoneIds: current.discoveredZoneIds,
      foundClueIds: current.foundClueIds,
      investigatedClueIds: current.investigatedClueIds,
      discoveredSecretIds: current.discoveredSecretIds,
      claimedEncounterIds: current.claimedEncounterIds,
      explorationsCount: current.explorationsCount,
      demoToolsInventory: createInitialDemoToolsInventory(),
      activeEncounter: current.activeEncounter,
      recentLogs: current.recentLogs,
    };
    set(nextState);
    await getStorageAdapter().setItem(EXPLORATION_STORAGE_KEY, nextState);
  },
}));
