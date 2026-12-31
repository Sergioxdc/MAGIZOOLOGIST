import type { CreatureCharacteristics, CreatureSpecies } from '@/core/types';

/**
 * Fórmula centralizada y configurable de progresión de nivel y experiencia.
 * Ningún componente visual debe contener constantes de XP propias.
 */
export const PROGRESSION_CONFIG = {
  minLevel: 1,
  maxLevel: 100,
  baseXpToLevel2: 100,
  linearStep: 35,
  quadraticFactor: 15,
} as const;

/** Experiencia necesaria para avanzar desde `currentLevel` hasta `currentLevel + 1`. */
export function getXpRequiredForNextLevel(currentLevel: number): number {
  const clamped = Math.max(
    PROGRESSION_CONFIG.minLevel,
    Math.min(PROGRESSION_CONFIG.maxLevel, Math.floor(currentLevel))
  );
  if (clamped >= PROGRESSION_CONFIG.maxLevel) return 0;

  const offset = clamped - 1;
  return Math.round(
    PROGRESSION_CONFIG.baseXpToLevel2 +
      offset * PROGRESSION_CONFIG.linearStep +
      offset * offset * PROGRESSION_CONFIG.quadraticFactor
  );
}

/**
 * Calcula las características base (sin multiplicador variocolor) para un nivel dado.
 * Incluye los ajustes genéticos individuales del ejemplar.
 */
export function calculateBaseCharacteristicsAtLevel(
  species: Pick<CreatureSpecies, 'baseCharacteristics' | 'growthPerLevel'>,
  individualOffsets: CreatureCharacteristics,
  level: number
): CreatureCharacteristics {
  const levelsGained = Math.max(0, Math.floor(level) - 1);
  return {
    fuerza: Math.max(
      1,
      Math.round(
        species.baseCharacteristics.fuerza +
          individualOffsets.fuerza +
          species.growthPerLevel.fuerza * levelsGained
      )
    ),
    resistencia: Math.max(
      1,
      Math.round(
        species.baseCharacteristics.resistencia +
          individualOffsets.resistencia +
          species.growthPerLevel.resistencia * levelsGained
      )
    ),
    velocidad: Math.max(
      1,
      Math.round(
        species.baseCharacteristics.velocidad +
          individualOffsets.velocidad +
          species.growthPerLevel.velocidad * levelsGained
      )
    ),
    inteligencia: Math.max(
      1,
      Math.round(
        species.baseCharacteristics.inteligencia +
          individualOffsets.inteligencia +
          species.growthPerLevel.inteligencia * levelsGained
      )
    ),
    percepcion: Math.max(
      1,
      Math.round(
        species.baseCharacteristics.percepcion +
          individualOffsets.percepcion +
          species.growthPerLevel.percepcion * levelsGained
      )
    ),
    afinidadMagica: Math.max(
      1,
      Math.round(
        species.baseCharacteristics.afinidadMagica +
          individualOffsets.afinidadMagica +
          species.growthPerLevel.afinidadMagica * levelsGained
      )
    ),
  };
}

export interface ExperienceCalculationResult {
  newLevel: number;
  newExperience: number;
  levelsGained: number;
}

/** Calcula de forma pura el nuevo nivel y experiencia restante tras sumar `amount`. */
export function computeExperienceGain(
  currentLevel: number,
  currentExperience: number,
  amount: number
): ExperienceCalculationResult {
  let level = Math.max(PROGRESSION_CONFIG.minLevel, Math.floor(currentLevel));
  let xp = Math.max(0, Math.floor(currentExperience) + Math.max(0, Math.floor(amount)));
  let levelsGained = 0;

  while (level < PROGRESSION_CONFIG.maxLevel) {
    const needed = getXpRequiredForNextLevel(level);
    if (xp < needed) break;
    xp -= needed;
    level += 1;
    levelsGained += 1;
  }

  if (level >= PROGRESSION_CONFIG.maxLevel) {
    level = PROGRESSION_CONFIG.maxLevel;
    xp = 0;
  }

  return { newLevel: level, newExperience: xp, levelsGained };
}
