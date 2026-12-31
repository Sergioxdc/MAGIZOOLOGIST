import { create } from 'zustand';
import { getStorageAdapter } from '@/core/persistence/localStorageAdapter';
import type { ExpeditionsModuleState } from '@/core/types';
import { getExpeditionById } from '@/data/expeditions/expeditionsCatalog';
import { getSpeciesById } from '@/data/creatures';
import { getTimeAuthorityProvider } from '@/engines/idle';
import {
  advanceExpeditionsByTime,
  claimExpeditionRun,
  createExpeditionRun,
  createInitialExpeditionsState,
  validateExpeditionTeam,
} from '@/engines/expeditions';
import { useCreaturesStore } from './useCreaturesStore';
import { useIncubationStore } from './useIncubationStore';
import { useInventoryStore } from './useInventoryStore';

const EXPEDITIONS_STORAGE_KEY = 'expeditions-module-v8';

interface ExpeditionsStoreState extends ExpeditionsModuleState {
  isHydrated: boolean;
  lastFeedback: { ok: boolean; message: string } | null;

  hydrate: () => Promise<void>;
  tickExpeditions: () => Promise<void>;
  simulateOfflineTime: (seconds: number) => Promise<void>;
  startExpedition: (
    expeditionId: string,
    teamCreatureIds: readonly string[],
    ownerId: string
  ) => Promise<boolean>;
  claimExpedition: (runId: string) => Promise<boolean>;
  clearFeedback: () => void;
}

function extractPersistable(state: ExpeditionsStoreState): ExpeditionsModuleState {
  return {
    activeRuns: state.activeRuns,
    claimedRunIds: state.claimedRunIds,
    history: state.history,
    savedTeamPresets: state.savedTeamPresets,
    lastExpeditionCheckAt: state.lastExpeditionCheckAt,
    offlineCapHours: state.offlineCapHours,
  };
}

export const useExpeditionsStore = create<ExpeditionsStoreState>((set, get) => ({
  ...createInitialExpeditionsState(),
  isHydrated: false,
  lastFeedback: null,

  hydrate: async () => {
    const adapter = getStorageAdapter();
    const saved = await adapter.getItem<ExpeditionsModuleState>(EXPEDITIONS_STORAGE_KEY);
    const now = getTimeAuthorityProvider().getNowIso();

    if (saved && Array.isArray(saved.activeRuns)) {
      const advanced = advanceExpeditionsByTime(
        { ...createInitialExpeditionsState(now), ...saved },
        now
      );
      set({ ...advanced, isHydrated: true });
      await adapter.setItem(EXPEDITIONS_STORAGE_KEY, advanced);
      return;
    }

    const initial = createInitialExpeditionsState(now);
    await adapter.setItem(EXPEDITIONS_STORAGE_KEY, initial);
    set({ ...initial, isHydrated: true });
  },

  tickExpeditions: async () => {
    const current = extractPersistable(get());
    if (!current.activeRuns.some((r) => r.status === 'en_curso')) return;
    const now = getTimeAuthorityProvider().getNowIso();
    const advanced = advanceExpeditionsByTime(current, now);
    if (advanced === current) return;
    set(advanced);
    await getStorageAdapter().setItem(EXPEDITIONS_STORAGE_KEY, advanced);
  },

  simulateOfflineTime: async (seconds) => {
    const current = extractPersistable(get());
    const now = getTimeAuthorityProvider().getNowIso();
    const advanced = advanceExpeditionsByTime(current, now, seconds);
    const capped = seconds > current.offlineCapHours * 3600;
    set({
      ...advanced,
      lastFeedback: {
        ok: true,
        message: capped
          ? `Avance offline limitado a ${current.offlineCapHours} h.`
          : `Avance offline aplicado (+${seconds} s).`,
      },
    });
    await getStorageAdapter().setItem(EXPEDITIONS_STORAGE_KEY, advanced);
  },

  startExpedition: async (expeditionId, teamCreatureIds, ownerId) => {
    const expedition = getExpeditionById(expeditionId);
    if (!expedition) {
      set({ lastFeedback: { ok: false, message: 'Expedición no encontrada.' } });
      return false;
    }

    const now = getTimeAuthorityProvider().getNowIso();
    const synced = advanceExpeditionsByTime(extractPersistable(get()), now);
    const collection = useCreaturesStore.getState().collection;
    const team = teamCreatureIds
      .map((id) => collection.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));

    if (team.length !== teamCreatureIds.length) {
      set({ lastFeedback: { ok: false, message: 'Una o más criaturas no existen en tu colección.' } });
      return false;
    }

    const caretakerIds = new Set(
      useIncubationStore
        .getState()
        .incubators.map((inc) => inc.caretakerCreatureId)
        .filter((id): id is string => Boolean(id))
    );

    const validation = validateExpeditionTeam(expedition, team, ownerId, caretakerIds);
    if (!validation.ok) {
      set({ lastFeedback: { ok: false, message: validation.error ?? 'Equipo no válido.' } });
      return false;
    }

    const run = createExpeditionRun(expedition, team, getSpeciesById, now);

    // Reservar criaturas
    await useCreaturesStore.getState().setCreaturesIdleAssignment(run.assignedCreatureIds, {
      status: 'en_expedicion',
      expeditionId: run.id,
    });

    const nextState: ExpeditionsModuleState = {
      ...synced,
      activeRuns: [run, ...synced.activeRuns],
      lastExpeditionCheckAt:
        new Date(now).getTime() >= new Date(synced.lastExpeditionCheckAt).getTime()
          ? now
          : synced.lastExpeditionCheckAt,
    };

    const persisted = await getStorageAdapter().setItem(EXPEDITIONS_STORAGE_KEY, nextState);
    if (!persisted) {
      await useCreaturesStore.getState().setCreaturesIdleAssignment(run.assignedCreatureIds, {
        status: 'disponible',
      });
      set({ lastFeedback: { ok: false, message: 'No se pudo guardar la expedición.' } });
      return false;
    }

    set({
      ...nextState,
      lastFeedback: {
        ok: true,
        message: `«${expedition.name}» iniciada con ${team.length} criatura(s) (Valoración ${run.teamRating}/100).`,
      },
    });
    return true;
  },

  claimExpedition: async (runId) => {
    const current = extractPersistable(get());
    const now = getTimeAuthorityProvider().getNowIso();
    const result = claimExpeditionRun(current, runId, now);
    if (!result.claimedRun) {
      set({ lastFeedback: { ok: false, message: result.error ?? 'No se pudo reclamar.' } });
      return false;
    }

    const run = result.claimedRun;

    // 1. Materiales e inventario (idempotente por `exp-${run.id}-${itemId}`)
    for (const item of run.rewards.items) {
      const rewardKey = `exp-${run.id}-${item.itemId}`;
      const invNow = useInventoryStore.getState();
      if (!invNow.grantedRewardKeys.includes(rewardKey)) {
        const itemOk = await invNow.grantStackReward(
          item.itemId,
          item.quantity,
          `Expedición · ${run.name}`,
          rewardKey
        );
        if (!itemOk) {
          set({
            lastFeedback: {
              ok: false,
              message: 'No se pudieron guardar los materiales. La expedición sigue pendiente.',
            },
          });
          return false;
        }
      }
    }

    // 2. Progresión de jugador (XP y conocimiento, idempotente por `exp-${run.id}-player-prog`)
    const progKey = `exp-${run.id}-player-prog`;
    const progOk = await useInventoryStore
      .getState()
      .grantPlayerProgression(run.rewards.playerXp, run.rewards.knowledgePoints, progKey);
    if (!progOk) {
      set({
        lastFeedback: {
          ok: false,
          message: 'No se pudo guardar la XP del jugador. La expedición sigue pendiente.',
        },
      });
      return false;
    }

    // 3. Experiencia de criaturas (idempotente comprobando `exp-${run.id}-crxp-${creatureId}` en el registro de claves)
    for (const creatureId of run.assignedCreatureIds) {
      const xpKey = `exp-${run.id}-crxp-${creatureId}`;
      const alreadyApplied = useInventoryStore.getState().grantedRewardKeys.includes(xpKey);
      if (!alreadyApplied && run.rewards.creatureXp > 0) {
        await useCreaturesStore
          .getState()
          .grantExperienceToCreature(creatureId, run.rewards.creatureXp);
        // Registrar clave idempotente para no duplicar XP si el cierre de la expedición falla
        await useInventoryStore.getState().grantPlayerProgression(0, 0, xpKey);
      }
    }

    // 4. Posible descubrimiento de huevo con ID determinístico (`egg-exp-${run.id}`)
    let eggNote = '';
    if (run.rewards.possibleEggSpeciesId) {
      const deterministicEggId = `egg-exp-${run.id}`;
      const alreadyHasEgg = useIncubationStore
        .getState()
        .eggs.some((e) => e.id === deterministicEggId);
      const shouldDropEgg =
        alreadyHasEgg ||
        run.outcome === 'descubrimiento_inesperado' ||
        (run.rewards.eggChance ?? 0) >= 0.35;

      if (shouldDropEgg && !alreadyHasEgg) {
        const foundEgg = await useIncubationStore.getState().discoverEgg({
          id: deterministicEggId,
          speciesId: run.rewards.possibleEggSpeciesId,
          originRegionId: run.regionId,
          originZoneId: run.zoneId,
          originLabel: run.locationLabel,
          isIdentified: false,
        });
        if (foundEgg) {
          eggNote = ' ¡Además encontraste un huevo misterioso!';
        }
      }
    }

    // 5. Persistir el cierre definitivo de la expedición (reintento seguro sin duplicar nada)
    const persisted = await getStorageAdapter().setItem(EXPEDITIONS_STORAGE_KEY, result.nextState);
    if (!persisted) {
      set({
        lastFeedback: {
          ok: false,
          message: 'Error de almacenamiento al cerrar la expedición. Reintenta (sin recompensas duplicadas).',
        },
      });
      return false;
    }

    // 6. Liberar criaturas
    await useCreaturesStore.getState().setCreaturesIdleAssignment(run.assignedCreatureIds, {
      status: 'disponible',
    });

    set({
      ...result.nextState,
      lastFeedback: {
        ok: true,
        message: `Recompensas de «${run.name}» reclamadas. Criaturas liberadas (+${run.rewards.creatureXp} XP c/u).${eggNote}`,
      },
    });
    return true;
  },

  clearFeedback: () => set({ lastFeedback: null }),
}));
