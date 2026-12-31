export type EntityId = string;
export type IsoTimestamp = string;

/**
 * Las 6 rarezas definitivas de MAGIZOOLOGIST.
 * No implican elementos ni clases/roles de combate.
 */
export type DiscoveryRarity =
  | 'comun'
  | 'poco_comun'
  | 'rara'
  | 'epica'
  | 'legendaria'
  | 'secreta';

/** Estado de implementación de un módulo para mantener transparencia en el desarrollo incremental. */
export type ModuleReadiness = 'shell_ready' | 'planned' | 'in_development' | 'implemented';

/** Resultado tipado para operaciones de motores y adaptadores de sincronización. */
export interface DomainResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

/** Metadatos comunes para entidades preparadas para sincronización multijugador. */
export interface SyncMetadata {
  schemaVersion: number;
  updatedAt: IsoTimestamp;
  ownerId: EntityId;
}
