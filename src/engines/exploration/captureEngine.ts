import type {
  CaptureMethodId,
  CaptureToolDefinition,
  CreatureSpecies,
  WildBehaviorType,
  WildEncounter,
} from '@/core/types';
import { getCaptureMethodById } from '@/data/exploration/captureTools';

/**
 * Configuración centralizada y equilibrable de exploración y captura (Fase 3).
 */
export const EXPLORATION_CONFIG = {
  /** Probabilidad base de encuentro variocolor (equilibrable en fases futuras). */
  VARIOCOLOR_BASE_CHANCE: 0.14,
  /** Nivel de alerta a partir del cual la criatura huye definitivamente. */
  ESCAPE_ALERT_THRESHOLD: 100,
  /** Límites de probabilidad justa para evitar extremos de 0% o 100% automático. */
  MIN_CAPTURE_CHANCE: 0.08,
  MAX_CAPTURE_CHANCE: 0.94,
} as const;

export const BEHAVIOR_LABELS: Record<WildBehaviorType, string> = {
  curiosa: 'Curiosa',
  oculta: 'Oculta entre vegetación',
  esquiva: 'Esquiva',
  observadora: 'Observadora',
  defensiva: 'Defensiva',
  atraida: 'Atraída por estímulos',
};

export interface ExternalCaptureBonuses {
  captureChanceBonus?: number;
  alertReduction?: number;
}

/** Calcula la probabilidad justa y transparente de captura según especie, método, herramienta y estado. */
export function computeCaptureProbability(
  encounter: WildEncounter,
  methodId: CaptureMethodId,
  tool: CaptureToolDefinition | undefined,
  externalBonuses: ExternalCaptureBonuses = {}
): number {
  const method = getCaptureMethodById(methodId);

  // Base según dificultad de la especie
  let chance = 1 - encounter.captureDifficulty;

  // Ajuste por estado de alerta (alerta baja favorece, alerta alta penaliza)
  const effectiveAlertFactor = Math.max(
    0,
    1 - Math.min(0.3, externalBonuses.alertReduction ?? 0)
  );
  const alertPenalty = (encounter.alertLevel / 100) * 0.34 * effectiveAlertFactor;
  chance -= alertPenalty;

  // Bono del método
  chance += method.baseBonus * 0.65;
  if (encounter.preferredMethods.includes(methodId)) {
    chance += 0.14;
  }

  // Bono de herramienta utilizada
  if (tool) {
    chance += tool.baseBonus * 0.8;
    if (encounter.preferredToolIds.includes(tool.id)) {
      chance += 0.16;
    }
    if (tool.compatibleMethod === methodId) {
      chance += 0.06;
    }
  }

  // Bono por preparar el entorno previamente y por pistas investigadas de la zona
  if (encounter.environmentPrepared) {
    chance += 0.12;
  }
  chance += encounter.clueBonus;

  // Bono acotado de equipamiento exclusivo del jugador
  chance += Math.max(0, externalBonuses.captureChanceBonus ?? 0);

  return Math.max(
    EXPLORATION_CONFIG.MIN_CAPTURE_CHANCE,
    Math.min(EXPLORATION_CONFIG.MAX_CAPTURE_CHANCE, chance)
  );
}

export interface CaptureAttemptOutcome {
  encounter: WildEncounter;
  result: 'capturada' | 'huida' | 'continua';
  probabilityUsed: number;
  roll: number;
  message: string;
}

/**
 * Ejecuta un intento de captura o una acción de preparación en el encuentro salvaje.
 * Nunca duplica criaturas; únicamente devuelve el nuevo estado del encuentro.
 */
export function resolveCaptureAttempt(
  encounter: WildEncounter,
  species: CreatureSpecies,
  methodId: CaptureMethodId,
  tool: CaptureToolDefinition | undefined,
  randomValue: number = Math.random(),
  externalBonuses: ExternalCaptureBonuses = {}
): CaptureAttemptOutcome {
  if (encounter.status !== 'activo') {
    return {
      encounter,
      result: encounter.status === 'capturada' ? 'capturada' : 'huida',
      probabilityUsed: 0,
      roll: randomValue,
      message: encounter.lastMessage,
    };
  }

  const method = getCaptureMethodById(methodId);

  // Preparar el entorno / tranquilizar sin gastar intento final de captura si aún hay mucha alerta
  if (methodId === 'preparacion_entorno') {
    const nextAlert = Math.max(0, encounter.alertLevel + method.alertDelta + (tool?.alertDelta ?? 0) * 0.5);
    const updated: WildEncounter = {
      ...encounter,
      alertLevel: Math.round(nextAlert),
      environmentPrepared: true,
      attemptCount: encounter.attemptCount + 1,
      lastMessage: `Preparas el entorno con calma${tool ? ` usando ${tool.name}` : ''}. ${species.name} parece relajarse (alerta ${Math.round(nextAlert)}%).`,
    };
    return {
      encounter: updated,
      result: 'continua',
      probabilityUsed: computeCaptureProbability(updated, 'cebo_atractivo', tool),
      roll: randomValue,
      message: updated.lastMessage,
    };
  }

  const probabilityUsed = computeCaptureProbability(encounter, methodId, tool, externalBonuses);
  const success = randomValue <= probabilityUsed;

  if (success) {
    const updated: WildEncounter = {
      ...encounter,
      attemptCount: encounter.attemptCount + 1,
      status: 'capturada',
      lastMessage: `¡Éxito! Has ganado la confianza de ${species.name} mediante «${method.label}»${tool ? ` y ${tool.name}` : ''}.`,
    };
    return {
      encounter: updated,
      result: 'capturada',
      probabilityUsed,
      roll: randomValue,
      message: updated.lastMessage,
    };
  }

  // Fallo: aumenta la alerta según el método y si no era preferido
  const methodPenalty = encounter.preferredMethods.includes(methodId) ? 14 : 26;
  const toolDelta = tool ? (encounter.preferredToolIds.includes(tool.id) ? tool.alertDelta * 0.5 : tool.alertDelta) : 8;
  const nextAlert = Math.max(
    0,
    Math.min(100, Math.round(encounter.alertLevel + methodPenalty + toolDelta))
  );

  if (nextAlert >= EXPLORATION_CONFIG.ESCAPE_ALERT_THRESHOLD || encounter.attemptCount >= 3) {
    const updated: WildEncounter = {
      ...encounter,
      alertLevel: 100,
      attemptCount: encounter.attemptCount + 1,
      status: 'huida',
      lastMessage: `${species.name} se ha sobresaltado por «${method.label}» y ha escapado entre la vegetación.`,
    };
    return {
      encounter: updated,
      result: 'huida',
      probabilityUsed,
      roll: randomValue,
      message: updated.lastMessage,
    };
  }

  const updated: WildEncounter = {
    ...encounter,
    alertLevel: nextAlert,
    attemptCount: encounter.attemptCount + 1,
    lastMessage: `${species.name} dudó y no se dejó capturar (${Math.round(probabilityUsed * 100)}% est.). Su alerta sube a ${nextAlert}%.`,
  };
  return {
    encounter: updated,
    result: 'continua',
    probabilityUsed,
    roll: randomValue,
    message: updated.lastMessage,
  };
}
