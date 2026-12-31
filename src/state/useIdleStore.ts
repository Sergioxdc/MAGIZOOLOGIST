import { create } from 'zustand';
import { getStorageAdapter } from '@/core/persistence/localStorageAdapter';
import type { IdleModuleState, IdleQueueDepartmentId } from '@/core/types';
import { getActivityDefinitionById } from '@/data/idle/activitiesCatalog';
import { getSpeciesById } from '@/data/creatures';
import {
  advanceIdleQueuesByTime,
  claimIdleActivityRewards,
  createActivityInstance,
  createInitialIdleModuleState,
  getTimeAuthorityProvider,
  validateActivityStart,
} from '@/engines/idle';
import { REWARD_LABEL_TO_ITEM_ID } from '@/data/inventory/itemsCatalog';
import { useCreaturesStore } from './useCreaturesStore';
import { useIncubationStore } from './useIncubationStore';
import { useInventoryStore } from './useInventoryStore';
import { useProgressionStore } from './useProgressionStore';
import { useSanctuaryStore } from './useSanctuaryStore';

const IDLE_STORAGE_KEY = 'idle-module-v5';

interface IdleStoreState extends IdleModuleState {
  isHydrated: boolean;
  lastFeedback: { ok: boolean; message: string } | null;

  hydrate: () => Promise<void>;
  tickProgress: () => Promise<void>;
  simulateOfflineTime: (seconds: number) => Promise<void>;
  startActivity: (
    activityId: string,
    selectedCreatureIds: readonly string[],
    ownerId: string
  ) => Promise<boolean>;
  claimRewards: (departmentId: IdleQueueDepartmentId) => Promise<boolean>;
  clearFeedback: () => void;
}

function extractPersistable(state: IdleStoreState): IdleModuleState {
  return {
    queues: state.queues,
    claimedInstanceIds: state.claimedInstanceIds,
    history: state.history,
    ledger: state.ledger,
    lastOfflineCheckAt: state.lastOfflineCheckAt,
    lastOfflineSummary: state.lastOfflineSummary,
    offlineCapHours: state.offlineCapHours,
  };
}

export const useIdleStore = create<IdleStoreState>((set, get) => ({
  ...createInitialIdleModuleState(),
  isHydrated: false,
  lastFeedback: null,

  hydrate: async () => {
    const adapter = getStorageAdapter();
    const saved = await adapter.getItem<IdleModuleState>(IDLE_STORAGE_KEY);
    const now = getTimeAuthorityProvider().getNowIso();

    if (saved && saved.queues && saved.ledger) {
      const defaults = createInitialIdleModuleState(now);
      const mergedQueues = {
        ...defaults.queues,
        EXPLORATION: saved.queues.EXPLORATION ?? defaults.queues.EXPLORATION,
        MAGIZOOLOGY: saved.queues.MAGIZOOLOGY ?? defaults.queues.MAGIZOOLOGY,
        BOTANY: saved.queues.BOTANY ?? defaults.queues.BOTANY,
        ALCHEMY: saved.queues.ALCHEMY ?? defaults.queues.ALCHEMY,
        RESEARCH: saved.queues.RESEARCH ?? defaults.queues.RESEARCH,
        EXPEDITIONS: saved.queues.EXPEDITIONS ?? defaults.queues.EXPEDITIONS,
        PROCESSING: saved.queues.PROCESSING ?? defaults.queues.PROCESSING,
      };
      const advanced = advanceIdleQueuesByTime(
        { ...defaults, ...saved, queues: mergedQueues },
        now
      );
      set({ ...advanced, isHydrated: true });
      await adapter.setItem(IDLE_STORAGE_KEY, advanced);
      return;
    }

    const initial = createInitialIdleModuleState(now);
    await adapter.setItem(IDLE_STORAGE_KEY, initial);
    set({ ...initial, isHydrated: true });
  },

  tickProgress: async () => {
    const current = extractPersistable(get());
    const hasActive = Object.values(current.queues).some(
      (q) => q.activeSlot?.status === 'en_curso'
    );
    if (!hasActive) return;

    const now = getTimeAuthorityProvider().getNowIso();
    const advanced = advanceIdleQueuesByTime(current, now);
    if (advanced === current) return;
    set(advanced);
    await getStorageAdapter().setItem(IDLE_STORAGE_KEY, advanced);
  },

  simulateOfflineTime: async (seconds) => {
    const current = extractPersistable(get());
    const now = getTimeAuthorityProvider().getNowIso();
    const advanced = advanceIdleQueuesByTime(current, now, seconds);
    const summary = advanced.lastOfflineSummary;
    set({
      ...advanced,
      lastFeedback: summary
        ? {
            ok: true,
            message: summary.wasCappedAtEightHours
              ? `Simulación offline: ${Math.round(summary.elapsedSeconds / 3600)} h transcurridas → limitadas a ${summary.capHours} h. Completadas: ${summary.completedCount}.`
              : `Simulación offline: ${summary.effectiveSeconds} s contabilizados. Actividades con progreso: ${summary.progressedCount}, completadas: ${summary.completedCount}.`,
          }
        : null,
    });
    await getStorageAdapter().setItem(IDLE_STORAGE_KEY, advanced);
  },

  startActivity: async (activityId, selectedCreatureIds, ownerId) => {
    const activity = getActivityDefinitionById(activityId);
    if (!activity) {
      set({ lastFeedback: { ok: false, message: 'Actividad no encontrada.' } });
      return false;
    }

    const now = getTimeAuthorityProvider().getNowIso();
    // FIX auditoría: avanzar primero las demás colas antes de actualizar `lastOfflineCheckAt`
    // para no perder segundos transcurridos en otros departamentos activos.
    const synced = advanceIdleQueuesByTime(extractPersistable(get()), now);
    const queue = synced.queues[activity.departmentId];
    const collection = useCreaturesStore.getState().collection;
    const selectedCreatures = selectedCreatureIds
      .map((id) => collection.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));

    const validation = validateActivityStart(activity, queue, selectedCreatures, ownerId);
    if (!validation.ok) {
      set({ ...synced, lastFeedback: { ok: false, message: validation.error ?? 'No se puede iniciar.' } });
      return false;
    }

    // FIX auditoría: una criatura que cuida una incubadora no puede iniciar una actividad Idle incompatible.
    const activeCaretakerIds = new Set(
      useIncubationStore
        .getState()
        .incubators.map((inc) => inc.caretakerCreatureId)
        .filter((id): id is string => Boolean(id))
    );
    const caretakerConflict = selectedCreatures.find((c) => activeCaretakerIds.has(c.id));
    if (caretakerConflict) {
      set({
        ...synced,
        lastFeedback: {
          ok: false,
          message: `${caretakerConflict.nickname ?? caretakerConflict.speciesName} está cuidando una incubadora. Retírala primero para asignarla a ${activity.departmentId}.`,
        },
      });
      return false;
    }

    const equipBonuses = useInventoryStore.getState().getBonuses();
    const instance = createActivityInstance(activity, selectedCreatures, getSpeciesById, now, {
      playerEquipmentBonus: equipBonuses.idle_efficiency_bonus,
    });

    // Reservar criaturas de forma consistente en useCreaturesStore
    await useCreaturesStore.getState().setCreaturesIdleAssignment(
      instance.assignedCreatureIds,
      {
        status: 'en_actividad_idle',
        departmentId: activity.departmentId,
        activityId: instance.id,
      }
    );

    const nextState: IdleModuleState = {
      ...synced,
      queues: {
        ...synced.queues,
        [activity.departmentId]: {
          ...queue,
          activeSlot: instance,
        },
      },
      lastOfflineCheckAt:
        new Date(now).getTime() >= new Date(synced.lastOfflineCheckAt).getTime()
          ? now
          : synced.lastOfflineCheckAt,
    };

    const persisted = await getStorageAdapter().setItem(IDLE_STORAGE_KEY, nextState);
    if (!persisted) {
      // Revertir reserva si la persistencia falla para no dejar criaturas bloqueadas
      await useCreaturesStore.getState().setCreaturesIdleAssignment(
        instance.assignedCreatureIds,
        { status: 'disponible' }
      );
      set({
        lastFeedback: { ok: false, message: 'No se pudo guardar la actividad. Las criaturas siguen disponibles.' },
      });
      return false;
    }

    set({
      ...nextState,
      lastFeedback: {
        ok: true,
        message: `«${activity.name}» iniciada en ${activity.departmentId} (${instance.effectiveDurationSeconds} s · eficiencia ×${instance.estimatedEfficiency}).`,
      },
    });
    return true;
  },

  claimRewards: async (departmentId) => {
    const current = extractPersistable(get());
    const now = getTimeAuthorityProvider().getNowIso();
    const result = claimIdleActivityRewards(current, departmentId, now);
    if (!result.claimedInstance) {
      set({
        lastFeedback: { ok: false, message: result.error ?? 'No se pudieron reclamar las recompensas.' },
      });
      return false;
    }

    // FIX auditoría: persistir el estado reclamado ANTES de liberar criaturas o entregar XP
    // para evitar cobros duplicados si falla el almacenamiento.
    const persisted = await getStorageAdapter().setItem(IDLE_STORAGE_KEY, result.nextState);
    if (!persisted) {
      set({
        lastFeedback: { ok: false, message: 'Error de almacenamiento al reclamar. Inténtalo de nuevo.' },
      });
      return false;
    }

    const creatureIds = result.claimedInstance.assignedCreatureIds;

    // 1. Liberar las criaturas reservadas
    await useCreaturesStore.getState().setCreaturesIdleAssignment(creatureIds, {
      status: 'disponible',
    });

    // 2. Entregar XP de criatura respetando alimentación (Documento Maestro v1.0 §6.4):
    //    si una criatura no está alimentada, continúa trabajando pero deja de ganar XP.
    let unfedSkippedCount = 0;
    const sanctuary = useSanctuaryStore.getState();
    if (result.creatureXpReward > 0) {
      for (const creatureId of creatureIds) {
        if (!sanctuary.isCreatureFed(creatureId)) {
          unfedSkippedCount += 1;
          continue;
        }
        await useCreaturesStore
          .getState()
          .grantExperienceToCreature(creatureId, result.creatureXpReward);
      }
    }

    // Registrar progreso semanal del departamento (§15.3)
    await useProgressionStore
      .getState()
      .recordDepartmentActivity(result.claimedInstance.departmentId);

    // 3. Sincronizar materiales y progresión con el inventario centralizado (Fase 7, idempotente)
    const invStore = useInventoryStore.getState();
    let xpDelta = 0;
    let knowledgeDelta = 0;
    for (const reward of result.claimedInstance.rewards) {
      if (reward.kind === 'xp_jugador') {
        xpDelta += reward.quantity;
      } else if (reward.kind === 'conocimiento') {
        knowledgeDelta += reward.quantity;
      } else if (reward.kind !== 'xp_criatura') {
        const mappedId = REWARD_LABEL_TO_ITEM_ID[reward.label];
        if (mappedId) {
          await invStore.grantStackReward(
            mappedId,
            reward.quantity,
            `Actividad Idle · ${result.claimedInstance.departmentId}`,
            `idle-${result.claimedInstance.id}-${mappedId}`
          );
        }
      }
    }
    if (xpDelta > 0 || knowledgeDelta > 0) {
      await invStore.grantPlayerProgression(xpDelta, knowledgeDelta);
    }

    set({
      ...result.nextState,
      lastFeedback: {
        ok: true,
        message:
          unfedSkippedCount > 0
            ? `Recompensas de «${result.claimedInstance.name}» reclamadas. ${unfedSkippedCount} criatura(s) sin alimento no ganaron XP.`
            : `Recompensas de «${result.claimedInstance.name}» reclamadas. Criaturas liberadas y +${result.creatureXpReward} XP otorgados.`,
      },
    });
    return true;
  },

  clearFeedback: () => set({ lastFeedback: null }),
}));
