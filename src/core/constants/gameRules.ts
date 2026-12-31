/**
 * Reglas definitivas de diseño de MAGIZOOLOGIST.
 * Constantes inmutables que gobiernan los contratos de todos los motores futuros.
 * No modificar sin validación explícita de diseño.
 */
export const GAME_RULES = {
  /** Máximo de criaturas permitidas en un mismo equipo. */
  MAX_TEAM_SIZE: 5,

  /** Límite inicial de progreso Idle sin conexión (8 horas). */
  MAX_OFFLINE_PROGRESS_HOURS: 8,
  MAX_OFFLINE_PROGRESS_SECONDS: 8 * 60 * 60,

  /** Multiplicador de características y rendimiento en trabajos para criaturas variocolor. */
  VARIOCOLOR_MULTIPLIER: 2,

  /** Restricción explícita: las criaturas nunca equipan objetos. */
  CREATURES_CAN_EQUIP_ITEMS: false,

  /** Restricción explícita: no existen afinidades ni ventajas elementales. */
  HAS_ELEMENTAL_SYSTEM: false,

  /** Restricción explícita: no existen clases ni roles fijos de combate. */
  HAS_FIXED_CLASSES_OR_ROLES: false,

  /** Restricción explícita: la incubación de huevos es independiente de las colas Idle. */
  INCUBATION_IS_INDEPENDENT_OF_IDLE: true,

  /** Modelo económico definitivo: completamente gratuito, sin micropagos. */
  IS_FREE_TO_PLAY_WITHOUT_MONETIZATION: true,

  /** Reglas consolidadas del Documento Maestro v1.0 (§20). */
  HAS_BREEDING_SYSTEM: false,
  HAS_GENETIC_INHERITANCE: false,
  HAS_PERSONALITY_OR_BEHAVIOR_SYSTEM: false,
  HAS_INDEPENDENT_TRACKING_DEPARTMENT: false,
  HAS_WELLBEING_SYSTEM: false,
  HAS_FREE_SANCTUARY_DECORATION: false,
  HAS_DAILY_QUESTS: false,
  MAX_EQUIPPED_TITLES: 1,
  /** Número fijo de espacios de habilidades para todas las criaturas (§3.8). */
  MAX_CREATURE_ABILITY_SLOTS: 4,

  /** Versión del esquema de datos para futuras migraciones seguras. */
  SCHEMA_VERSION: 2,
} as const;
