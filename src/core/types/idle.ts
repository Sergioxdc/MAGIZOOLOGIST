import type { EntityId, IsoTimestamp } from './common';
import type { CharacteristicKey } from './creature';

/**
 * Los 8 departamentos definitivos de MAGIZOOLOGIST (Documento Maestro v1.0 §7).
 * Cada departamento mantiene su propia cola y estado.
 * INCUBATION permanece explícitamente independiente de las colas Idle convencionales.
 * TRACKING y CARE quedan eliminados según §20.4 y §20.8.
 */
export type DepartmentId =
  | 'EXPLORATION'
  | 'MAGIZOOLOGY'
  | 'BOTANY'
  | 'ALCHEMY'
  | 'INCUBATION'
  | 'RESEARCH'
  | 'EXPEDITIONS'
  | 'PROCESSING';

/** Los 7 departamentos que utilizan colas de actividades Idle convencionales. */
export type IdleQueueDepartmentId = Exclude<DepartmentId, 'INCUBATION'>;

export interface DepartmentMeta {
  id: DepartmentId;
  label: string;
  description: string;
  usesConventionalIdleQueue: boolean;
}

export const GAME_DEPARTMENTS: readonly DepartmentMeta[] = [
  {
    id: 'EXPLORATION',
    label: 'Exploración',
    description: 'Exploración Idle de regiones y zonas, recursos y pistas sencillas.',
    usesConventionalIdleQueue: true,
  },
  {
    id: 'MAGIZOOLOGY',
    label: 'Magizoología',
    description: 'Captura, registro de especies, estudio de características y habilidades.',
    usesConventionalIdleQueue: true,
  },
  {
    id: 'BOTANY',
    label: 'Botánica',
    description: 'Cultivo de plantas y obtención de materias primas vegetales.',
    usesConventionalIdleQueue: true,
  },
  {
    id: 'ALCHEMY',
    label: 'Alquimia',
    description: 'Elaboración de pociones, consumibles y productos de apoyo.',
    usesConventionalIdleQueue: true,
  },
  {
    id: 'INCUBATION',
    label: 'Incubación',
    description: 'Incubación de huevos especiales en cola independiente a las colas Idle.',
    usesConventionalIdleQueue: false,
  },
  {
    id: 'RESEARCH',
    label: 'Investigación',
    description: 'Desbloqueo de conocimientos, recetas, instalaciones y mejoras.',
    usesConventionalIdleQueue: true,
  },
  {
    id: 'EXPEDITIONS',
    label: 'Expediciones',
    description: 'Misiones especiales, desafíos y expediciones individuales o cooperativas.',
    usesConventionalIdleQueue: true,
  },
  {
    id: 'PROCESSING',
    label: 'Procesamiento y Fabricación',
    description: 'Estaciones independientes de transformación de materias primas y fabricación de objetos.',
    usesConventionalIdleQueue: true,
  },
];

export type IdleActivityStatus =
  | 'disponible'
  | 'bloqueada'
  | 'preparada'
  | 'en_curso'
  | 'completada'
  | 'recompensas_pendientes';

export type IdleRewardKind =
  | 'xp_jugador'
  | 'xp_criatura'
  | 'recurso'
  | 'material'
  | 'ingrediente'
  | 'conocimiento';

export interface IdleRewardItem {
  kind: IdleRewardKind;
  label: string;
  quantity: number;
}

/** Definición estática de una actividad dentro de un departamento convencional. */
export interface IdleActivityDefinition {
  id: EntityId;
  departmentId: IdleQueueDepartmentId;
  name: string;
  description: string;
  baseDurationSeconds: number;
  minCreatures: number;
  maxCreatures: number;
  primaryCharacteristics: CharacteristicKey[];
  preferredAbilityTags: string[];
  requirementNote?: string;
  isLocked?: boolean;
  baseRewards: IdleRewardItem[];
}

/** Actividad individual en ejecución o pendiente de reclamar dentro de una cola. */
export interface IdleActivityInstance {
  id: EntityId;
  activityId: EntityId;
  departmentId: IdleQueueDepartmentId;
  name: string;
  assignedCreatureIds: EntityId[];
  startedAt: IsoTimestamp;
  durationSeconds: number;
  effectiveDurationSeconds: number;
  elapsedSeconds: number;
  estimatedEfficiency: number;
  status: IdleActivityStatus;
  rewards: IdleRewardItem[];
  completedAt?: IsoTimestamp;
  claimedAt?: IsoTimestamp;
  isPaused: boolean;
}

/** Cola independiente perteneciente a un único departamento Idle convencional. */
export interface DepartmentActivityQueue {
  departmentId: IdleQueueDepartmentId;
  maxConcurrentActivities: number;
  activeSlot: IdleActivityInstance | null;
  queuedSlots: IdleActivityInstance[];
}

export type IdleQueuesByDepartment = Record<IdleQueueDepartmentId, DepartmentActivityQueue>;

export interface IdleHistoryEntry {
  id: EntityId;
  activityInstanceId: EntityId;
  activityId: EntityId;
  departmentId: IdleQueueDepartmentId;
  name: string;
  assignedCreatureIds: EntityId[];
  rewards: IdleRewardItem[];
  completedAt: IsoTimestamp;
  claimedAt: IsoTimestamp;
}

/**
 * Registro provisional de recompensas de actividades Idle hasta que se implementen
 * los motores definitivos de Inventario, Investigación y progresión global del jugador.
 */
export interface ProvisionalRewardsLedger {
  playerXp: number;
  knowledgePoints: number;
  itemsByLabel: Record<string, number>;
}

export interface OfflineProgressSummary {
  elapsedSeconds: number;
  effectiveSeconds: number;
  capHours: number;
  wasCappedAtEightHours: boolean;
  progressedCount: number;
  completedCount: number;
  pendingRewardsCount: number;
  busyCreaturesCount: number;
  calculatedAt: IsoTimestamp;
}

export interface IdleModuleState {
  queues: IdleQueuesByDepartment;
  claimedInstanceIds: EntityId[];
  history: IdleHistoryEntry[];
  ledger: ProvisionalRewardsLedger;
  lastOfflineCheckAt: IsoTimestamp;
  lastOfflineSummary: OfflineProgressSummary | null;
  offlineCapHours: number;
}
