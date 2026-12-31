import { GAME_RULES } from '@/core/constants/gameRules';
import type {
  CooperativeDungeonStage,
  CreatureInstance,
  CreaturesModuleState,
  DomainResult,
  DungeonStageOutcome,
  ExpeditionsModuleState,
  ExplorationModuleState,
  IdleModuleState,
  IncubationModuleState,
  InventoryModuleState,
  LocalMigrationSnapshot,
  MigrationSummary,
  SanctuaryState,
  TradeValidationResult,
} from '@/core/types';
import { getEffectiveCharacteristics } from '@/engines/creatures';
import type { TimeAuthorityProvider } from '@/engines/idle';

/** Valida tamaño de grupo cooperativo (2–4 jugadores). */
export function validateCoopGroupSize(memberCount: number): DomainResult<true> {
  if (memberCount < 2) {
    return { ok: false, error: 'Un grupo cooperativo requiere al menos 2 jugadores.' };
  }
  if (memberCount > 4) {
    return { ok: false, error: 'Un grupo cooperativo admite como máximo 4 jugadores.' };
  }
  return { ok: true, data: true };
}

/**
 * Valida cuántas criaturas puede aportar un grupo cooperativo:
 * - 2 jugadores: hasta 10 criaturas (5 cada uno)
 * - 3 jugadores: hasta 15 criaturas (5 cada uno)
 * - 4 jugadores: hasta 20 criaturas (5 cada uno)
 */
export function getMaxCoopCreatures(playerCount: number): number {
  const safePlayers = Math.max(0, Math.min(4, Math.floor(playerCount)));
  return safePlayers * GAME_RULES.MAX_TEAM_SIZE;
}

export function validateCoopPlayerContribution(
  creatureIds: readonly string[],
  playerCount: number
): DomainResult<true> {
  const groupCheck = validateCoopGroupSize(playerCount);
  if (!groupCheck.ok) return groupCheck;
  if (creatureIds.length < 1) {
    return { ok: false, error: 'Cada jugador debe aportar al menos 1 criatura.' };
  }
  if (creatureIds.length > GAME_RULES.MAX_TEAM_SIZE) {
    return {
      ok: false,
      error: `Cada jugador puede aportar como máximo ${GAME_RULES.MAX_TEAM_SIZE} criaturas.`,
    };
  }
  if (new Set(creatureIds).size !== creatureIds.length) {
    return { ok: false, error: 'No puedes aportar la misma criatura dos veces.' };
  }
  return { ok: true, data: true };
}

/**
 * Validación de intercambio en cliente (la validación autoritativa y atómica
 * ocurre en el servidor mediante la RPC `execute_creature_trade`).
 */
export function validateTradeProposalLocal(
  proposerCreature: CreatureInstance,
  recipientCreature: CreatureInstance,
  busyCaretakerIds: ReadonlySet<string>
): TradeValidationResult {
  if (proposerCreature.id === recipientCreature.id) {
    return { ok: false, error: 'No puedes intercambiar una criatura consigo misma.' };
  }
  if (proposerCreature.ownerId === recipientCreature.ownerId) {
    return { ok: false, error: 'Ambas criaturas pertenecen al mismo jugador.' };
  }
  for (const creature of [proposerCreature, recipientCreature]) {
    if (creature.assignment.status !== 'disponible') {
      return {
        ok: false,
        error: `${creature.nickname ?? creature.speciesName} no está disponible (${creature.assignment.status}).`,
      };
    }
    if (busyCaretakerIds.has(creature.id)) {
      return {
        ok: false,
        error: `${creature.nickname ?? creature.speciesName} está cuidando una incubadora.`,
      };
    }
  }
  return { ok: true };
}

/**
 * Evalúa una decisión cooperativa en una etapa de mazmorra según características
 * efectivas (variocolor ×2 sin duplicar) y habilidades naturales. Sin elementos ni roles fijos.
 */
export function evaluateDungeonStageOption(
  stage: CooperativeDungeonStage,
  optionId: string,
  allGroupCreatures: readonly CreatureInstance[]
): DungeonStageOutcome {
  const option = stage.options.find((opt) => opt.id === optionId) ?? stage.options[0];
  if (allGroupCreatures.length === 0) {
    return {
      stageId: stage.id,
      selectedOptionId: option.id,
      outcome: 'exito_parcial',
      score: 0,
      summary: 'No hay criaturas asignadas para resolver la etapa.',
    };
  }

  let statTotal = 0;
  let abilityMatches = 0;
  for (const creature of allGroupCreatures) {
    const stats = getEffectiveCharacteristics(creature);
    const avg =
      option.requiredCharacteristics.reduce((sum, key) => sum + stats[key], 0) /
      Math.max(1, option.requiredCharacteristics.length);
    statTotal += avg;
    abilityMatches += creature.naturalAbilities.filter((ab) =>
      option.preferredAbilityTags.includes(ab.utilityTag)
    ).length;
  }

  const avgStat = statTotal / allGroupCreatures.length;
  const normalized = avgStat / 35 + Math.min(0.25, abilityMatches * 0.05);
  const score = Math.round(Math.min(100, normalized * 100));
  const threshold = Math.round(option.difficultyScore * 100);
  const fullSuccess = score >= threshold;

  return {
    stageId: stage.id,
    selectedOptionId: option.id,
    outcome: fullSuccess ? 'exito_completo' : 'exito_parcial',
    score,
    summary: fullSuccess
      ? `Etapa «${stage.name}» superada con éxito completo mediante «${option.label}».`
      : `Etapa «${stage.name}» superada parcialmente mediante «${option.label}».`,
  };
}

/** Construye una instantánea completa para migración manual (nunca sobrescribe servidor sin confirmar). */
export function buildLocalMigrationSnapshot(params: {
  sourceOwnerId: string;
  creatures: CreaturesModuleState;
  sanctuary: SanctuaryState | null;
  inventory: InventoryModuleState | null;
  exploration: ExplorationModuleState | null;
  idle: IdleModuleState | null;
  incubation: IncubationModuleState | null;
  expeditions: ExpeditionsModuleState | null;
}): LocalMigrationSnapshot {
  const containsDemo = params.creatures.collection.some((c) => c.id.startsWith('demo-'));
  return {
    schemaVersion: GAME_RULES.SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    sourceOwnerId: params.sourceOwnerId,
    isDemoData: containsDemo,
    creatures: params.creatures,
    sanctuary: params.sanctuary,
    inventory: params.inventory,
    exploration: params.exploration,
    idle: params.idle,
    incubation: params.incubation,
    expeditions: params.expeditions,
  };
}

export function summarizeMigrationSnapshot(snapshot: LocalMigrationSnapshot): MigrationSummary {
  const activeIdle = snapshot.idle
    ? Object.values(snapshot.idle.queues).some((q) => q.activeSlot !== null)
    : false;
  const activeExp = snapshot.expeditions
    ? snapshot.expeditions.activeRuns.length > 0
    : false;

  return {
    totalCreatures: snapshot.creatures.collection.length,
    variocolorCount: snapshot.creatures.collection.filter((c) => c.isVariocolor).length,
    eggsCount: snapshot.incubation?.eggs.length ?? 0,
    equipmentCount: snapshot.inventory?.equipmentInstances.length ?? 0,
    materialStacksCount: snapshot.inventory ? Object.keys(snapshot.inventory.stacks).length : 0,
    discoveredZonesCount: snapshot.exploration?.discoveredZoneIds.length ?? 0,
    hasActiveIdleTasks: activeIdle,
    hasActiveExpeditions: activeExp,
    containsDemoIds: snapshot.isDemoData,
  };
}

/**
 * Fábrica para adaptar TimeAuthorityProvider (Fase 5) a tiempo autoritativo del servidor
 * cuando se conecte el backend Supabase (RPC `get_server_time()`).
 */
export function createServerTimeAuthorityProvider(
  serverNowIsoSnapshot: string,
  localReceivedMs: number = Date.now()
): TimeAuthorityProvider {
  const serverBaseMs = new Date(serverNowIsoSnapshot).getTime();
  return {
    source: 'server_authoritative',
    getNowIso: () => {
      const elapsed = Math.max(0, Date.now() - localReceivedMs);
      return new Date(serverBaseMs + elapsed).toISOString();
    },
  };
}
