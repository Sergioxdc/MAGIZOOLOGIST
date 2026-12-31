import type { DepartmentId } from '@/core/types';

export interface WeeklyMissionDefinition {
  id: string;
  title: string;
  description: string;
  departmentId?: DepartmentId;
  targetCount: number;
  difficulty: 'accesible' | 'moderada' | 'exigente';
  currencyReward: number;
  xpReward: number;
}

export interface AchievementDefinition {
  id: string;
  category: 'coleccion' | 'exploracion' | 'santuario' | 'cooperacion';
  title: string;
  description: string;
  targetCount: number;
  currencyReward: number;
}

export interface GameEventMeta {
  id: string;
  name: string;
  kind: 'periodico' | 'especial' | 'tematico';
  description: string;
  exclusiveTitleId?: string;
  isTradeableReward: false;
}

/**
 * Misiones semanales (entre 3 y 5, SIN misiones diarias — Documento Maestro v1.0 §15.3 y §20.10).
 * No exigen iniciar sesión todos los días.
 */
export const WEEKLY_MISSIONS_CATALOG: readonly WeeklyMissionDefinition[] = [
  {
    id: 'wm-exploracion-3',
    title: 'Senderos del Bosque',
    description: 'Completa 3 actividades del departamento de Exploración durante la semana.',
    departmentId: 'EXPLORATION',
    targetCount: 3,
    difficulty: 'accesible',
    currencyReward: 80,
    xpReward: 70,
  },
  {
    id: 'wm-botanica-2',
    title: 'Reserva de Flora',
    description: 'Completa 2 recolecciones en Botánica.',
    departmentId: 'BOTANY',
    targetCount: 2,
    difficulty: 'accesible',
    currencyReward: 65,
    xpReward: 55,
  },
  {
    id: 'wm-processing-2',
    title: 'Estaciones en Marcha',
    description: 'Procesa o fabrica 2 recetas en el departamento de Procesamiento.',
    departmentId: 'PROCESSING',
    targetCount: 2,
    difficulty: 'moderada',
    currencyReward: 95,
    xpReward: 85,
  },
  {
    id: 'wm-expedicion-1',
    title: 'Incursión en Equipo',
    description: 'Completa 1 expedición individual o cooperativa con hasta 5 criaturas por jugador.',
    departmentId: 'EXPEDITIONS',
    targetCount: 1,
    difficulty: 'exigente',
    currencyReward: 140,
    xpReward: 120,
  },
];

/** Logros permanentes (§15.4). */
export const ACHIEVEMENTS_CATALOG: readonly AchievementDefinition[] = [
  {
    id: 'ach-primera-especie',
    category: 'coleccion',
    title: 'Primer Registro del Códice',
    description: 'Descubre tu primera especie en el bestiario.',
    targetCount: 1,
    currencyReward: 50,
  },
  {
    id: 'ach-cinco-especies',
    category: 'coleccion',
    title: 'Colección Inicial',
    description: 'Registra 5 especies distintas en tu bestiario.',
    targetCount: 5,
    currencyReward: 150,
  },
  {
    id: 'ach-variocolor',
    category: 'coleccion',
    title: 'Destello Excepcional',
    description: 'Obtén tu primera criatura variocolor (×2).',
    targetCount: 1,
    currencyReward: 200,
  },
  {
    id: 'ach-coop-boveda',
    category: 'cooperacion',
    title: 'Aliados de la Bóveda',
    description: 'Completa la mazmorra cooperativa Bóveda del Musgo Profundo.',
    targetCount: 1,
    currencyReward: 180,
  },
];

/** Eventos temáticos iniciales (§15.1–15.2). Las recompensas exclusivas no son intercambiables. */
export const EVENTS_CATALOG: readonly GameEventMeta[] = [
  {
    id: 'evt-despertar-musgo',
    name: 'Despertar del Musgo Antiguo',
    kind: 'tematico',
    description: 'Evento cooperativo vinculado a la Bóveda del Musgo Profundo.',
    exclusiveTitleId: 'title-eco-musgo',
    isTradeableReward: false,
  },
];
