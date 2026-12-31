import type { DepartmentId } from '@/core/types';

export interface PlayerTitleDefinition {
  id: string;
  name: string;
  description: string;
  bonusLabel: string;
  eventOriginLabel: string;
}

export interface PlayerSpecializationDefinition {
  id: string;
  departmentId: DepartmentId;
  name: string;
  description: string;
  bonusSummary: string;
  resetCurrencyCost: number;
}

/**
 * Títulos exclusivos de eventos (Documento Maestro v1.0 §12.5 y §20.16).
 * Solo puede equiparse UN título simultáneamente.
 */
export const EVENT_TITLES_CATALOG: readonly PlayerTitleDefinition[] = [
  {
    id: 'title-pionero-santuario',
    name: 'Pionero del Santuario',
    description: 'Otorgado por inaugurar el santuario en la etapa fundacional.',
    bonusLabel: '+3% XP de jugador',
    eventOriginLabel: 'Apertura del Santuario',
  },
  {
    id: 'title-eco-musgo',
    name: 'Custodio del Musgo',
    description: 'Recompensa exclusiva por completar el evento de la Bóveda del Musgo Profundo.',
    bonusLabel: '+4% recolección en expediciones',
    eventOriginLabel: 'Evento de la Bóveda',
  },
];

/**
 * Especializaciones opcionales y reconfigurables mediante moneda (§12.2).
 */
export const PLAYER_SPECIALIZATIONS_CATALOG: readonly PlayerSpecializationDefinition[] = [
  {
    id: 'spec-exploracion',
    departmentId: 'EXPLORATION',
    name: 'Cartografía de Campo',
    description: 'Optimiza la eficiencia en exploraciones y descubrimientos de zonas.',
    bonusSummary: '+6% velocidad de exploración',
    resetCurrencyCost: 100,
  },
  {
    id: 'spec-magizoologia',
    departmentId: 'MAGIZOOLOGY',
    name: 'Estudio de Especies',
    description: 'Potencia el registro de especies y el descubrimiento de habilidades naturales.',
    bonusSummary: '+8% conocimiento en Magizoología',
    resetCurrencyCost: 100,
  },
  {
    id: 'spec-procesamiento',
    departmentId: 'PROCESSING',
    name: 'Maestría de Estaciones',
    description: 'Mejora el aprovechamiento y la calidad en procesamiento y fabricación.',
    bonusSummary: '+6% calidad de recetas',
    resetCurrencyCost: 100,
  },
];
