import { GAME_RULES } from '@/core/constants/gameRules';
import type { CreatureCharacteristics, CreatureInstance } from '@/core/types';

/**
 * ÚNICA fuente de verdad para el multiplicador variocolor (×2).
 *
 * REGLA DE INVARIANTE:
 * - `baseCharacteristics` en `CreatureInstance` SIEMPRE se almacena en escala normal (×1).
 * - Esta función calcula los valores efectivos bajo demanda a partir de la base.
 * - Así es imposible aplicar el multiplicador variocolor dos veces por error.
 */
export function getVariocolorMultiplier(isVariocolor: boolean): number {
  return isVariocolor ? GAME_RULES.VARIOCOLOR_MULTIPLIER : 1;
}

/** Calcula las características efectivas aplicando el multiplicador variocolor una sola vez. */
export function applyVariocolorToCharacteristics(
  baseUnmultiplied: CreatureCharacteristics,
  isVariocolor: boolean
): CreatureCharacteristics {
  const multiplier = getVariocolorMultiplier(isVariocolor);
  return {
    fuerza: Math.round(baseUnmultiplied.fuerza * multiplier),
    resistencia: Math.round(baseUnmultiplied.resistencia * multiplier),
    velocidad: Math.round(baseUnmultiplied.velocidad * multiplier),
    inteligencia: Math.round(baseUnmultiplied.inteligencia * multiplier),
    percepcion: Math.round(baseUnmultiplied.percepcion * multiplier),
    afinidadMagica: Math.round(baseUnmultiplied.afinidadMagica * multiplier),
  };
}

/** Obtiene las características efectivas de un ejemplar concreto. */
export function getEffectiveCharacteristics(
  creature: Pick<CreatureInstance, 'baseCharacteristics' | 'isVariocolor'>
): CreatureCharacteristics {
  return applyVariocolorToCharacteristics(creature.baseCharacteristics, creature.isVariocolor);
}

/**
 * Calcula el rendimiento de trabajo de una criatura bajo las mismas condiciones.
 * NOTA: Solo afecta al rendimiento individual de trabajo de la criatura,
 * NO duplica automáticamente recompensas generales del jugador ni de expediciones completas.
 */
export function getEffectiveWorkOutput(baseWorkUnits: number, isVariocolor: boolean): number {
  const safeBase = Math.max(0, baseWorkUnits);
  return safeBase * getVariocolorMultiplier(isVariocolor);
}

/** Suma total de características efectivas (útil para comparativas generales, no combate). */
export function getTotalCharacteristics(stats: CreatureCharacteristics): number {
  return (
    stats.fuerza +
    stats.resistencia +
    stats.velocidad +
    stats.inteligencia +
    stats.percepcion +
    stats.afinidadMagica
  );
}
