import { GAME_RULES } from '@/core/constants/gameRules';
import type {
  ActiveExpeditionRun,
  CreatureInstance,
  CreatureSpecies,
  DomainResult,
  ExpeditionDefinition,
  ExpeditionDiscoveryEvent,
  ExpeditionHistoryEntry,
  ExpeditionOutcomeKind,
  ExpeditionsModuleState,
} from '@/core/types';
import { calculateTeamSynergy } from './synergyEngine';

export function createInitialExpeditionsState(
  nowIso: string = new Date().toISOString()
): ExpeditionsModuleState {
  return {
    activeRuns: [],
    claimedRunIds: [],
    history: [],
    savedTeamPresets: [],
    lastExpeditionCheckAt: nowIso,
    offlineCapHours: GAME_RULES.MAX_OFFLINE_PROGRESS_HOURS,
  };
}

export function validateExpeditionTeam(
  expedition: ExpeditionDefinition,
  team: readonly CreatureInstance[],
  ownerId: string,
  activeCaretakerIds: ReadonlySet<string>
): DomainResult<true> {
  if (team.length < expedition.minCreatures) {
    return {
      ok: false,
      error: `Esta expedición requiere al menos ${expedition.minCreatures} criatura(s).`,
    };
  }
  if (team.length > GAME_RULES.MAX_TEAM_SIZE || team.length > expedition.maxCreatures) {
    return {
      ok: false,
      error: `El equipo no puede superar las ${GAME_RULES.MAX_TEAM_SIZE} criaturas.`,
    };
  }

  const seen = new Set<string>();
  for (const creature of team) {
    if (seen.has(creature.id)) {
      return { ok: false, error: 'No puedes incluir la misma criatura dos veces.' };
    }
    seen.add(creature.id);

    if (creature.ownerId !== ownerId) {
      return { ok: false, error: 'Todas las criaturas deben pertenecer al jugador.' };
    }
    if (creature.assignment.status === 'en_actividad_idle') {
      return {
        ok: false,
        error: `${creature.nickname ?? creature.speciesName} está ocupada en una actividad Idle.`,
      };
    }
    if (creature.assignment.status === 'en_expedicion') {
      return {
        ok: false,
        error: `${creature.nickname ?? creature.speciesName} ya participa en otra expedición.`,
      };
    }
    if (activeCaretakerIds.has(creature.id)) {
      return {
        ok: false,
        error: `${creature.nickname ?? creature.speciesName} está cuidando una incubadora.`,
      };
    }
  }

  return { ok: true, data: true };
}

export function createExpeditionRun(
  expedition: ExpeditionDefinition,
  team: readonly CreatureInstance[],
  speciesLookup: (speciesId: string) => CreatureSpecies | undefined,
  nowIso: string = new Date().toISOString()
): ActiveExpeditionRun {
  const synergy = calculateTeamSynergy(team, expedition, speciesLookup);
  const id = `run-${expedition.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  return {
    id,
    expeditionId: expedition.id,
    name: expedition.name,
    type: expedition.type,
    regionId: expedition.regionId,
    zoneId: expedition.zoneId,
    locationLabel: expedition.locationLabel,
    assignedCreatureIds: team.map((c) => c.id),
    teamRating: synergy.teamRating,
    synergyBonus: synergy.synergyBonus,
    startedAt: nowIso,
    durationSeconds: expedition.durationSeconds,
    elapsedSeconds: 0,
    status: 'en_curso',
    discoveries: [],
    rewards: {
      playerXp: expedition.baseRewards.playerXp,
      creatureXp: expedition.baseRewards.creatureXp,
      knowledgePoints: expedition.baseRewards.knowledgePoints,
      items: expedition.baseRewards.items.map((item) => ({ ...item })),
      possibleEggSpeciesId: expedition.baseRewards.possibleEggSpeciesId,
      eggChance: expedition.baseRewards.eggChance,
    },
  };
}

function resolveExpeditionOutcome(
  run: ActiveExpeditionRun,
  randomRoll: number = Math.random()
): { outcome: ExpeditionOutcomeKind; discoveries: ExpeditionDiscoveryEvent[] } {
  const qualityScore = Math.max(0.15, Math.min(0.95, run.teamRating / 100));
  const unexpectedChance = Math.min(0.32, 0.12 + Math.max(0, run.synergyBonus) * 0.4);
  const discoveries: ExpeditionDiscoveryEvent[] = [];

  if (randomRoll < unexpectedChance) {
    discoveries.push({
      id: `disc-${run.id}-anom`,
      kind: run.rewards.possibleEggSpeciesId ? 'huevo' : 'anomalia',
      title: run.rewards.possibleEggSpeciesId
        ? '¡Huevo inesperado localizado!'
        : '¡Descubrimiento inesperado!',
      detail: `Tu equipo detectó una señal especial en ${run.locationLabel}.`,
    });
    return { outcome: 'descubrimiento_inesperado', discoveries };
  }

  if (randomRoll < unexpectedChance + qualityScore * 0.72) {
    discoveries.push({
      id: `disc-${run.id}-ok`,
      kind: 'rastro',
      title: 'Recorrido completado con éxito',
      detail: `Se obtuvieron todos los hallazgos previstos en ${run.locationLabel}.`,
    });
    return { outcome: 'exito_completo', discoveries };
  }

  discoveries.push({
    id: `disc-${run.id}-partial`,
    kind: 'material',
    title: 'Éxito parcial',
    detail: `La expedición regresó a salvo con parte de los hallazgos previstos.`,
  });
  return { outcome: 'exito_parcial', discoveries };
}

/**
 * Avanza todas las expediciones en curso reutilizando la misma lógica temporal
 * monotónica y el límite offline de 8 horas (sin crear un segundo sistema de reloj).
 */
export function advanceExpeditionsByTime(
  state: ExpeditionsModuleState,
  nowIso: string = new Date().toISOString(),
  simulatedAdditionalSeconds: number = 0
): ExpeditionsModuleState {
  const prevMs = new Date(state.lastExpeditionCheckAt).getTime();
  const nowMs = new Date(nowIso).getTime();
  const rawElapsed =
    (Number.isFinite(prevMs) && Number.isFinite(nowMs) && nowMs > prevMs
      ? (nowMs - prevMs) / 1000
      : 0) + Math.max(0, simulatedAdditionalSeconds);

  if (rawElapsed <= 0) return state;

  const maxOfflineSeconds = state.offlineCapHours * 3600;
  const effectiveElapsed = Math.min(maxOfflineSeconds, rawElapsed);
  const nextCheckIso =
    Number.isFinite(prevMs) && Number.isFinite(nowMs) && nowMs >= prevMs
      ? nowIso
      : state.lastExpeditionCheckAt;

  const nextRuns = state.activeRuns.map((run) => {
    if (run.status !== 'en_curso') return run;
    const nextElapsed = Math.min(run.durationSeconds, run.elapsedSeconds + effectiveElapsed);
    const finished = nextElapsed >= run.durationSeconds;

    if (!finished) {
      return { ...run, elapsedSeconds: Math.round(nextElapsed * 10) / 10 };
    }

    const resolved = resolveExpeditionOutcome(run);
    const rewardScale =
      resolved.outcome === 'exito_parcial'
        ? 0.7
        : resolved.outcome === 'descubrimiento_inesperado'
          ? 1.2
          : 1;

    return {
      ...run,
      elapsedSeconds: run.durationSeconds,
      status: 'pendiente_reclamar' as const,
      outcome: resolved.outcome,
      discoveries: resolved.discoveries,
      completedAt: run.completedAt ?? nowIso,
      rewards: {
        ...run.rewards,
        playerXp: Math.round(run.rewards.playerXp * rewardScale),
        creatureXp: Math.round(run.rewards.creatureXp * rewardScale),
        knowledgePoints: Math.round(run.rewards.knowledgePoints * rewardScale),
        items: run.rewards.items.map((item) => ({
          ...item,
          quantity: Math.max(1, Math.round(item.quantity * rewardScale)),
        })),
      },
    };
  });

  return {
    ...state,
    activeRuns: nextRuns,
    lastExpeditionCheckAt: nextCheckIso,
  };
}

export function claimExpeditionRun(
  state: ExpeditionsModuleState,
  runId: string,
  nowIso: string = new Date().toISOString()
): { nextState: ExpeditionsModuleState; claimedRun: ActiveExpeditionRun | null; error?: string } {
  const run = state.activeRuns.find((r) => r.id === runId);
  if (!run) {
    return { nextState: state, claimedRun: null, error: 'Expedición no encontrada.' };
  }
  if (run.status !== 'pendiente_reclamar') {
    return { nextState: state, claimedRun: null, error: 'La expedición aún no ha finalizado.' };
  }
  if (state.claimedRunIds.includes(run.id)) {
    return { nextState: state, claimedRun: null, error: 'Estas recompensas ya fueron reclamadas.' };
  }

  const historyEntry: ExpeditionHistoryEntry = {
    id: `hist-exp-${run.id}`,
    runId: run.id,
    expeditionId: run.expeditionId,
    name: run.name,
    locationLabel: run.locationLabel,
    assignedCreatureIds: [...run.assignedCreatureIds],
    outcome: run.outcome ?? 'exito_completo',
    teamRating: run.teamRating,
    rewards: run.rewards,
    discoveries: run.discoveries,
    completedAt: run.completedAt ?? nowIso,
    claimedAt: nowIso,
  };

  return {
    nextState: {
      ...state,
      activeRuns: state.activeRuns.filter((r) => r.id !== run.id),
      claimedRunIds: [...state.claimedRunIds, run.id],
      history: [historyEntry, ...state.history].slice(0, 20),
    },
    claimedRun: { ...run, status: 'completada', claimedAt: nowIso },
  };
}
