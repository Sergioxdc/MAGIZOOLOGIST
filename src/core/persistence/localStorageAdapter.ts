import type { StorageAdapter } from './storageAdapter';

const STORAGE_PREFIX = 'magizoologist:v1:';

export class LocalStorageAdapter implements StorageAdapter {
  readonly id = 'local-storage';

  async getItem<T>(key: string): Promise<T | null> {
    try {
      const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async setItem<T>(key: string, value: T): Promise<boolean> {
    try {
      window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  async removeItem(key: string): Promise<boolean> {
    try {
      window.localStorage.removeItem(STORAGE_PREFIX + key);
      return true;
    } catch {
      return false;
    }
  }
}

let activeAdapter: StorageAdapter = new LocalStorageAdapter();

/** Permite inyectar un adaptador remoto/de pruebas sin modificar los consumidores. */
export function setStorageAdapter(adapter: StorageAdapter): void {
  activeAdapter = adapter;
}

export function getStorageAdapter(): StorageAdapter {
  return activeAdapter;
}

export const defaultStorageAdapter: StorageAdapter = activeAdapter;
