import type { EntityId, IsoTimestamp, SyncMetadata } from './common';

/**
 * Las 8 ranuras de equipamiento exclusivas del jugador (el magizoologista).
 * Las criaturas nunca pueden equiparse objetos.
 */
export type PlayerEquipmentSlot =
  | 'amuleto'
  | 'cabeza'
  | 'cuerpo'
  | 'manos'
  | 'accesorio'
  | 'herramienta'
  | 'mochila'
  | 'calzado';

export type PlayerLoadout = Partial<Record<PlayerEquipmentSlot, EntityId>>;

export interface PlayerProfile extends SyncMetadata {
  id: EntityId;
  displayName: string;
  title: string;
  sanctuaryName: string;
  createdAt: IsoTimestamp;
  lastActiveAt: IsoTimestamp;
  rank: number;
  /** Nivel general independiente de los departamentos (Documento Maestro §12.1). */
  playerLevel?: number;
  /** Título de evento equipado actualmente (máximo 1 según §20.16). */
  activeTitleId?: EntityId | null;
  unlockedTitleIds?: EntityId[];
  /** Especialización opcional reconfigurable/reiniciable con moneda (§12.2). */
  activeSpecializationId?: EntityId | null;
  discoveryCount: number;
  equipment: PlayerLoadout;
}
