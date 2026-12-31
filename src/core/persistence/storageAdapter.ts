/**
 * Contrato abstracto de persistencia.
 * Permite comenzar con almacenamiento local y sustituirlo o complementarlo
 * con un backend remoto/multijugador en fases posteriores sin reescribir la UI.
 */
export interface StorageAdapter {
  readonly id: string;
  getItem<T>(key: string): Promise<T | null>;
  setItem<T>(key: string, value: T): Promise<boolean>;
  removeItem(key: string): Promise<boolean>;
}
