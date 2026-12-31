import { GAME_RULES } from '@/core/constants/gameRules';
import type {
  DiscoveryRarity,
  IncubationConditions,
  IncubatorSlot,
} from '@/core/types';

/**
 * Configuración centralizada y equilibrable del sistema de huevos e incubación (Fase 6).
 */
export const INCUBATION_CONFIG = {
  /** Probabilidad configurable de encontrar un huevo al explorar una zona. */
  EGG_DISCOVERY_CHANCE: 0.28,
  /** Probabilidad base variocolor centralizada (no se infla artificialmente al incubar). */
  VARIOCOLOR_BASE_CHANCE: 0.12,
  /** Tope inicial de progreso offline para incubación (8 horas). */
  OFFLINE_CAP_HOURS: GAME_RULES.MAX_OFFLINE_PROGRESS_HOURS,
  /** Duraciones demo por rareza (segundos) para validar el ciclo completo. */
  BASE_INCUBATION_SECONDS_BY_RARITY: {
    comun: 20,
    poco_comun: 30,
    rara: 45,
    epica: 60,
    legendaria: 90,
    secreta: 120,
  } as Record<DiscoveryRarity, number>,
} as const;

export const SPECIES_INCUBATION_CONDITIONS: Record<string, IncubationConditions> = {
  brillin: { temperature: 4, humidity: 2, light: 5, calm: 2, vegetation: 3, magicEnergy: 3 },
  ramafiel: { temperature: 3, humidity: 4, light: 3, calm: 5, vegetation: 5, magicEnergy: 3 },
  velumbrio: { temperature: 2, humidity: 3, light: 1, calm: 5, vegetation: 3, magicEnergy: 4 },
  rocadraco: { temperature: 4, humidity: 2, light: 3, calm: 3, vegetation: 1, magicEnergy: 2 },
  lunacorno: { temperature: 3, humidity: 4, light: 4, calm: 5, vegetation: 3, magicEnergy: 5 },
};

export function createInitialIncubators(): IncubatorSlot[] {
  return [
    {
      id: 'inc-nido-1',
      name: 'Nido Rúnico I',
      description: 'Cuna luminosa y cálida cercana a los arcos del claro.',
      level: 1,
      isUnlocked: true,
      conditions: { temperature: 4, humidity: 3, light: 4, calm: 4, vegetation: 4, magicEnergy: 3 },
      eggId: null,
      caretakerCreatureId: null,
      startedAt: null,
      completedAt: null,
    },
    {
      id: 'inc-nido-2',
      name: 'Nido Rúnico II',
      description: 'Alcobilla silenciosa en penumbra ideal para huevos reservados o místicos.',
      level: 1,
      isUnlocked: true,
      conditions: { temperature: 2, humidity: 4, light: 2, calm: 5, vegetation: 3, magicEnergy: 4 },
      eggId: null,
      caretakerCreatureId: null,
      startedAt: null,
      completedAt: null,
    },
    {
      id: 'inc-nido-3',
      name: 'Nido Rúnico III',
      description: 'Tercera incubadora desbloqueable mediante progresión gratuita futura.',
      level: 1,
      isUnlocked: false,
      conditions: { temperature: 3, humidity: 3, light: 3, calm: 4, vegetation: 3, magicEnergy: 5 },
      eggId: null,
      caretakerCreatureId: null,
      startedAt: null,
      completedAt: null,
    },
  ];
}

export const CONDITION_LABELS: readonly { key: keyof IncubationConditions; label: string }[] = [
  { key: 'temperature', label: 'Temperatura' },
  { key: 'humidity', label: 'Humedad' },
  { key: 'light', label: 'Luminosidad' },
  { key: 'calm', label: 'Tranquilidad' },
  { key: 'vegetation', label: 'Vegetación' },
  { key: 'magicEnergy', label: 'Energía mágica' },
];
