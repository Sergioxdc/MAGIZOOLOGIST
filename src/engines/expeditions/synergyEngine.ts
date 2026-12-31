import type {
  CreatureInstance,
  CreatureSpecies,
  ExpeditionDefinition,
  TeamCompatibilityPair,
  TeamSynergyReport,
} from '@/core/types';
import { getEffectiveCharacteristics } from '@/engines/creatures';

/**
 * Configuración equilibrada del motor centralizado de sinergias (Documento Maestro v1.0 §13.2).
 * - Sin elementos, sin roles/clases fijas de combate y SIN personalidad ni comportamiento (§20.3).
 * - Integra características, habilidades naturales, especialidades y compatibilidades entre especies.
 * - No penaliza automáticamente tener 2 ejemplares de la misma especie; aplica rendimientos
 *   decrecientes leves únicamente a partir del 3.º ejemplar idéntico.
 * - Acota las bonificaciones para que ninguna combinación garantice el 100 %.
 */
export const SYNERGY_CONFIG = {
  HARMONY_PAIR_BONUS: 0.06,
  CAUTION_PAIR_PENALTY: -0.04,
  ABILITY_MATCH_BONUS: 0.05,
  MAX_ABILITY_MATCHES: 4,
  SPECIALTY_MATCH_BONUS: 0.04,
  MAX_SPECIALTY_MATCHES: 2,
  DIVERSITY_BONUS_PER_SPECIES: 0.025,
  /** Penalización suave solo a partir de 3+ ejemplares de la misma especie. */
  EXTRA_DUPLICATE_PENALTY: 0.04,
  MIN_SYNERGY_BONUS: -0.15,
  MAX_SYNERGY_BONUS: 0.32,
  BASELINE_TEAM_STAT: 22,
} as const;

const SPECIALTY_KEYWORDS_BY_EXPEDITION_TYPE: Record<string, string[]> = {
  exploracion_territorio: ['búsqueda', 'terreno', 'alerta'],
  busqueda_criaturas: ['percepción', 'vegetal', 'rastreo', 'vigilancia'],
  investigacion_anomalias: ['mágica', 'percepción', 'sensibilidad'],
  recuperacion_objetos: ['terreno', 'pesada', 'búsqueda', 'muestras'],
  reconocimiento_lugares: ['búsqueda', 'oscuridad', 'terreno'],
  investigacion_rastros: ['rastreo', 'oscuridad', 'percepción', 'alerta'],
  especial: ['terreno', 'mágica', 'rastreo', 'percepción'],
};

export function calculateTeamSynergy(
  team: readonly CreatureInstance[],
  expedition: ExpeditionDefinition,
  speciesLookup: (speciesId: string) => CreatureSpecies | undefined
): TeamSynergyReport {
  if (team.length === 0) {
    return {
      teamSize: 0,
      uniqueSpeciesCount: 0,
      totalEffectiveStats: 0,
      recommendedStatCoverage: 0,
      abilityMatches: 0,
      compatibilityPairs: [],
      harmoniousPairs: 0,
      cautionPairs: 0,
      duplicatePenalty: 0,
      synergyBonus: 0,
      teamRating: 0,
      highlights: [],
    };
  }

  const speciesCounts = new Map<string, number>();
  let totalEffectiveStats = 0;
  let recommendedSum = 0;
  let abilityMatches = 0;
  let specialtyMatches = 0;

  const specialtyHints = SPECIALTY_KEYWORDS_BY_EXPEDITION_TYPE[expedition.type] ?? [];

  for (const creature of team) {
    speciesCounts.set(creature.speciesId, (speciesCounts.get(creature.speciesId) ?? 0) + 1);
    const stats = getEffectiveCharacteristics(creature);

    totalEffectiveStats +=
      stats.fuerza +
      stats.resistencia +
      stats.velocidad +
      stats.inteligencia +
      stats.percepcion +
      stats.afinidadMagica;

    const recAvg =
      expedition.recommendedCharacteristics.reduce((sum, key) => sum + stats[key], 0) /
      Math.max(1, expedition.recommendedCharacteristics.length);
    recommendedSum += recAvg;

    for (const ability of creature.naturalAbilities) {
      if (expedition.preferredAbilityTags.includes(ability.utilityTag)) {
        abilityMatches += 1;
      }
    }

    // Especialidades complementarias según el tipo de expedición
    const hasSpecialtyFit = creature.specialties.some((sp) => {
      const hay = `${sp.name} ${sp.description}`.toLowerCase();
      return specialtyHints.some((kw) => hay.includes(kw));
    });
    if (hasSpecialtyFit) specialtyMatches += 1;
  }

  const compatibilityPairs: TeamCompatibilityPair[] = [];
  let harmoniousPairs = 0;
  let cautionPairs = 0;

  for (let i = 0; i < team.length; i += 1) {
    const memberA = team[i];
    const speciesA = speciesLookup(memberA.speciesId);
    if (!speciesA) continue;

    for (let j = i + 1; j < team.length; j += 1) {
      const memberB = team[j];
      const speciesB = speciesLookup(memberB.speciesId);
      const compat = speciesA.compatibilities.find((c) => c.speciesId === memberB.speciesId);
      const affinity = compat?.affinity ?? 'neutral';

      if (affinity === 'armonia') harmoniousPairs += 1;
      if (affinity === 'cautela') cautionPairs += 1;

      if (compat) {
        compatibilityPairs.push({
          creatureAId: memberA.id,
          creatureBId: memberB.id,
          speciesAName: speciesA.name,
          speciesBName: speciesB?.name ?? memberB.speciesName,
          affinity,
          reason: compat.reason,
        });
      }
    }
  }

  const uniqueSpeciesCount = speciesCounts.size;
  // Rendimiento decreciente leve solo cuando hay 3 o más ejemplares de la misma especie
  let excessDuplicates = 0;
  for (const count of speciesCounts.values()) {
    if (count > 2) excessDuplicates += count - 2;
  }
  const duplicatePenalty = excessDuplicates * SYNERGY_CONFIG.EXTRA_DUPLICATE_PENALTY;

  const diversityBonus =
    Math.max(0, uniqueSpeciesCount - 1) * SYNERGY_CONFIG.DIVERSITY_BONUS_PER_SPECIES;
  const pairBonus =
    harmoniousPairs * SYNERGY_CONFIG.HARMONY_PAIR_BONUS +
    cautionPairs * SYNERGY_CONFIG.CAUTION_PAIR_PENALTY;
  const abilityBonus =
    Math.min(SYNERGY_CONFIG.MAX_ABILITY_MATCHES, abilityMatches) *
    SYNERGY_CONFIG.ABILITY_MATCH_BONUS;
  const specialtyBonus =
    Math.min(SYNERGY_CONFIG.MAX_SPECIALTY_MATCHES, specialtyMatches) *
    SYNERGY_CONFIG.SPECIALTY_MATCH_BONUS;

  const rawSynergy =
    diversityBonus + pairBonus + abilityBonus + specialtyBonus - duplicatePenalty;
  const synergyBonus = Number(
    Math.max(
      SYNERGY_CONFIG.MIN_SYNERGY_BONUS,
      Math.min(SYNERGY_CONFIG.MAX_SYNERGY_BONUS, rawSynergy)
    ).toFixed(2)
  );

  const recommendedAvg = recommendedSum / team.length;
  const recommendedStatCoverage = Number(
    Math.min(1, recommendedAvg / (SYNERGY_CONFIG.BASELINE_TEAM_STAT * 1.6)).toFixed(2)
  );

  const sizeFactor = 0.52 + Math.min(team.length, 5) * 0.06;
  const rawRating =
    (recommendedStatCoverage * 62 + (synergyBonus + 0.15) * 65) * sizeFactor;
  const teamRating = Math.round(Math.max(12, Math.min(96, rawRating)));

  const highlights: string[] = [];
  if (harmoniousPairs > 0) {
    highlights.push(`${harmoniousPairs} colaboración(es) armoniosa(s) entre especies.`);
  }
  if (cautionPairs > 0) {
    highlights.push(`${cautionPairs} relación(es) de cautela en el equipo.`);
  }
  if (abilityMatches > 0) {
    highlights.push(`${abilityMatches} habilidad(es) natural(es) afín(es) a la misión.`);
  }
  if (specialtyMatches > 0) {
    highlights.push(`${specialtyMatches} especialidad(es) adecuada(s) al objetivo.`);
  }
  if (excessDuplicates > 0) {
    highlights.push(
      `3+ ejemplares de la misma especie reducen ligeramente la sinergia (-${Math.round(duplicatePenalty * 100)}%).`
    );
  }

  return {
    teamSize: team.length,
    uniqueSpeciesCount,
    totalEffectiveStats,
    recommendedStatCoverage,
    abilityMatches,
    compatibilityPairs,
    harmoniousPairs,
    cautionPairs,
    duplicatePenalty,
    synergyBonus,
    teamRating,
    highlights,
  };
}
