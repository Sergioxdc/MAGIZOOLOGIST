import { GAME_RULES } from '@/core/constants/gameRules';
import type {
  CreatureInstance,
  CreatureSpecies,
  DepartmentActivityQueue,
  DomainResult,
  IdleActivityDefinition,
  IdleActivityInstance,
  IdleHistoryEntry,
  IdleModuleState,
  IdleQueueDepartmentId,
  IdleQueuesByDepartment,
  OfflineProgressSummary,
  ProvisionalRewardsLedger,
} from '@/core/types';
import { calculateActivityPerformance, type ExternalIdleBonuses } from './performanceEngine';

/**
 * Contrato mínimo de autoridad temporal.
 * - Situación actual (PWA local): utiliza el reloj del dispositivo.
 * - Situación futura (backend): el servidor inyectará el proveedor autoritativo
 *   para validar progreso offline y reclamaciones sin reescribir el motor Idle.
 */
export interface TimeAuthorityProvider {
  readonly source: 'local_device' | 'server_authoritative';
  getNowIso: () => string;
}

let activeTimeProvider: TimeAuthorityProvider = {
  source: 'local_device',
  getNowIso: () => new Date().toISOString(),
};

export function setTimeAuthorityProvider(provider: TimeAuthorityProvider): void {
  activeTimeProvider = provider;
}

export function getTimeAuthorityProvider(): TimeAuthorityProvider {
  return activeTimeProvider;
}

export const IDLE_QUEUE_DEPARTMENTS: readonly IdleQueueDepartmentId[] = [
  'EXPLORATION',
  'MAGIZOOLOGY',
  'BOTANY',
  'ALCHEMY',
  'RESEARCH',
  'EXPEDITIONS',
  'PROCESSING',
];

export function createInitialIdleQueues(): IdleQueuesByDepartment {
  const queues = {} as IdleQueuesByDepartment;
  for (const deptId of IDLE_QUEUE_DEPARTMENTS) {
    queues[deptId] = {
      departmentId: deptId,
      maxConcurrentActivities: 1,
      activeSlot: null,
      queuedSlots: [],
    };
  }
  return queues;
}

export function createInitialProvisionalLedger(): ProvisionalRewardsLedger {
  return {
    playerXp: 0,
    knowledgePoints: 0,
    itemsByLabel: {},
  };
}

export function createInitialIdleModuleState(nowIso: string = new Date().toISOString()): IdleModuleState {
  return {
    queues: createInitialIdleQueues(),
    claimedInstanceIds: [],
    history: [],
    ledger: createInitialProvisionalLedger(),
    lastOfflineCheckAt: nowIso,
    lastOfflineSummary: null,
    offlineCapHours: GAME_RULES.MAX_OFFLINE_PROGRESS_HOURS,
  };
}

/**
 * Comprueba si una criatura puede ser asignada a una actividad Idle convencional.
 * NOTA: Estar alojada en un hábitat del santuario NO significa estar ocupada.
 */
export function isCreatureAvailableForIdle(creature: CreatureInstance): boolean {
  return (
    creature.assignment.status !== 'en_actividad_idle' &&
    creature.assignment.status !== 'en_expedicion'
  );
}

export function validateActivityStart(
  activity: IdleActivityDefinition,
  queue: DepartmentActivityQueue,
  selectedCreatures: readonly CreatureInstance[],
  ownerId: string
): DomainResult<true> {
  if (activity.isLocked) {
    return { ok: false, error: 'Esta actividad está bloqueada.' };
  }

  if (queue.activeSlot !== null) {
    return {
      ok: false,
      error: 'Este departamento ya tiene una actividad en curso o pendiente de reclamar.',
    };
  }

  if (selectedCreatures.length < activity.minCreatures) {
    return {
      ok: false,
      error: `Debes asignar al menos ${activity.minCreatures} criatura(s).`,
    };
  }

  if (selectedCreatures.length > activity.maxCreatures) {
    return {
      ok: false,
      error: `Esta actividad admite como máximo ${activity.maxCreatures} criatura(s).`,
    };
  }

  const uniqueIds = new Set(selectedCreatures.map((c) => c.id));
  if (uniqueIds.size !== selectedCreatures.length) {
    return { ok: false, error: 'No puedes asignar la misma criatura dos veces.' };
  }

  for (const creature of selectedCreatures) {
    if (creature.ownerId !== ownerId) {
      return { ok: false, error: 'Una de las criaturas seleccionadas no pertenece a este perfil.' };
    }
    if (!isCreatureAvailableForIdle(creature)) {
      return {
        ok: false,
        error: `${creature.nickname ?? creature.speciesName} ya está ocupada en otra actividad.`,
      };
    }
  }

  return { ok: true, data: true };
}

export function createActivityInstance(
  activity: IdleActivityDefinition,
  selectedCreatures: readonly CreatureInstance[],
  speciesLookup: (speciesId: string) => CreatureSpecies | undefined,
  nowIso: string = new Date().toISOString(),
  externalBonuses: ExternalIdleBonuses = {}
): IdleActivityInstance {
  const perf = calculateActivityPerformance(
    activity,
    selectedCreatures,
    speciesLookup,
    externalBonuses
  );
  const id = `idle-${activity.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  return {
    id,
    activityId: activity.id,
    departmentId: activity.departmentId,
    name: activity.name,
    assignedCreatureIds: selectedCreatures.map((c) => c.id),
    startedAt: nowIso,
    durationSeconds: activity.baseDurationSeconds,
    effectiveDurationSeconds: perf.effectiveDurationSeconds,
    elapsedSeconds: 0,
    estimatedEfficiency: perf.efficiencyMultiplier,
    status: 'en_curso',
    rewards: perf.scaledRewards,
    isPaused: false,
  };
}

/**
 * Avanza todas las colas convencionales en función del tiempo transcurrido.
 * - Respeta el límite offline configurable (8 horas iniciales).
 * - Evita duplicar progreso usando `lastOfflineCheckAt` de forma monótona.
 * - No reinicia actividades automáticamente.
 */
export function advanceIdleQueuesByTime(
  state: IdleModuleState,
  nowIso: string = new Date().toISOString(),
  simulatedAdditionalSeconds: number = 0
): IdleModuleState {
  const prevMs = new Date(state.lastOfflineCheckAt).getTime();
  const nowMs = new Date(nowIso).getTime();
  const hasClockRollback =
    Number.isFinite(prevMs) && Number.isFinite(nowMs) && nowMs < prevMs;

  const rawElapsedSeconds =
    (Number.isFinite(prevMs) && Number.isFinite(nowMs) && nowMs > prevMs
      ? (nowMs - prevMs) / 1000
      : 0) + Math.max(0, simulatedAdditionalSeconds);

  // Si el reloj retrocede sin simulación manual, protegemos `lastOfflineCheckAt`
  // para que el progreso jamás retroceda ni se duplique al corregir el reloj.
  if (rawElapsedSeconds <= 0) {
    if (hasClockRollback) {
      return {
        ...state,
        lastOfflineSummary: state.lastOfflineSummary,
      };
    }
    return state;
  }

  // `lastOfflineCheckAt` avanza siempre de forma monótona (nunca retrocede).
  const nextCheckAtIso =
    Number.isFinite(prevMs) && Number.isFinite(nowMs) && nowMs >= prevMs
      ? nowIso
      : state.lastOfflineCheckAt;

  const maxOfflineSeconds = state.offlineCapHours * 3600;
  const effectiveElapsed = Math.min(maxOfflineSeconds, rawElapsedSeconds);
  const wasCappedAtEightHours = rawElapsedSeconds > maxOfflineSeconds;

  let progressedCount = 0;
  let completedCount = 0;
  let pendingRewardsCount = 0;
  let busyCreaturesCount = 0;

  const nextQueues = { ...state.queues };

  for (const deptId of IDLE_QUEUE_DEPARTMENTS) {
    const queue = state.queues[deptId];
    const slot = queue.activeSlot;
    if (!slot) continue;

    busyCreaturesCount += slot.assignedCreatureIds.length;

    if (slot.status === 'en_curso' && !slot.isPaused) {
      const nextElapsed = Math.min(
        slot.effectiveDurationSeconds,
        slot.elapsedSeconds + effectiveElapsed
      );
      const finishedNow = nextElapsed >= slot.effectiveDurationSeconds;
      if (nextElapsed > slot.elapsedSeconds) progressedCount += 1;
      if (finishedNow) {
        completedCount += 1;
        pendingRewardsCount += 1;
      }

      nextQueues[deptId] = {
        ...queue,
        activeSlot: {
          ...slot,
          elapsedSeconds: Math.round(nextElapsed * 10) / 10,
          status: finishedNow ? 'recompensas_pendientes' : 'en_curso',
          completedAt: finishedNow ? slot.completedAt ?? nowIso : undefined,
        },
      };
    } else if (slot.status === 'recompensas_pendientes' || slot.status === 'completada') {
      pendingRewardsCount += 1;
    }
  }

  const summary: OfflineProgressSummary | null =
    rawElapsedSeconds >= 5 || simulatedAdditionalSeconds > 0
      ? {
          elapsedSeconds: Math.round(rawElapsedSeconds),
          effectiveSeconds: Math.round(effectiveElapsed),
          capHours: state.offlineCapHours,
          wasCappedAtEightHours,
          progressedCount,
          completedCount,
          pendingRewardsCount,
          busyCreaturesCount,
          calculatedAt: nowIso,
        }
      : state.lastOfflineSummary;

  return {
    ...state,
    queues: nextQueues,
    lastOfflineCheckAt: nextCheckAtIso,
    lastOfflineSummary: summary,
  };
}

export interface ClaimRewardsResult {
  nextState: IdleModuleState;
  claimedInstance: IdleActivityInstance | null;
  creatureXpReward: number;
  error?: string;
}

/**
 * Reclama de forma idempotente las recompensas de una actividad completada.
 * Impide cobrar dos veces la misma instancia y libera el slot de la cola.
 */
export function claimIdleActivityRewards(
  state: IdleModuleState,
  departmentId: IdleQueueDepartmentId,
  nowIso: string = new Date().toISOString()
): ClaimRewardsResult {
  const queue = state.queues[departmentId];
  const slot = queue.activeSlot;
  if (!slot) {
    return { nextState: state, claimedInstance: null, creatureXpReward: 0, error: 'No hay actividad en este departamento.' };
  }
  if (slot.status !== 'recompensas_pendientes' && slot.status !== 'completada') {
    return { nextState: state, claimedInstance: null, creatureXpReward: 0, error: 'La actividad aún no ha finalizado.' };
  }
  if (state.claimedInstanceIds.includes(slot.id)) {
    return { nextState: state, claimedInstance: null, creatureXpReward: 0, error: 'Estas recompensas ya fueron reclamadas.' };
  }

  let playerXpDelta = 0;
  let knowledgeDelta = 0;
  let creatureXpReward = 0;
  const nextItems = { ...state.ledger.itemsByLabel };

  for (const reward of slot.rewards) {
    if (reward.kind === 'xp_jugador') {
      playerXpDelta += reward.quantity;
    } else if (reward.kind === 'conocimiento') {
      knowledgeDelta += reward.quantity;
      nextItems[reward.label] = (nextItems[reward.label] ?? 0) + reward.quantity;
    } else if (reward.kind === 'xp_criatura') {
      creatureXpReward += reward.quantity;
    } else {
      nextItems[reward.label] = (nextItems[reward.label] ?? 0) + reward.quantity;
    }
  }

  const historyEntry: IdleHistoryEntry = {
    id: `hist-idle-${slot.id}`,
    activityInstanceId: slot.id,
    activityId: slot.activityId,
    departmentId: slot.departmentId,
    name: slot.name,
    assignedCreatureIds: [...slot.assignedCreatureIds],
    rewards: [...slot.rewards],
    completedAt: slot.completedAt ?? nowIso,
    claimedAt: nowIso,
  };

  const nextState: IdleModuleState = {
    ...state,
    queues: {
      ...state.queues,
      [departmentId]: {
        ...queue,
        activeSlot: null,
      },
    },
    claimedInstanceIds: [...state.claimedInstanceIds, slot.id],
    history: [historyEntry, ...state.history].slice(0, 20),
    ledger: {
      playerXp: state.ledger.playerXp + playerXpDelta,
      knowledgePoints: state.ledger.knowledgePoints + knowledgeDelta,
      itemsByLabel: nextItems,
    },
  };

  return {
    nextState,
    claimedInstance: { ...slot, status: 'completada', claimedAt: nowIso },
    creatureXpReward,
  };
}
