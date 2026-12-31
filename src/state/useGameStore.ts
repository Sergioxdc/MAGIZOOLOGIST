import { create } from 'zustand';
import { getStorageAdapter } from '@/core/persistence/localStorageAdapter';
import type { AuthSession, PlayerProfile } from '@/core/types';
import { createInitialAuthSession, createInitialPlayerProfile } from './initialShellState';

const PROFILE_STORAGE_KEY = 'player-profile';

interface GameShellState {
  profile: PlayerProfile;
  auth: AuthSession;
  isHydrated: boolean;
  lastSaveOk: boolean;
  isMobileDrawerOpen: boolean;

  hydrate: () => Promise<void>;
  updateProfileNames: (displayName: string, sanctuaryName: string) => Promise<boolean>;
  setActiveTitle: (titleId: string | null) => Promise<boolean>;
  setActiveSpecialization: (specializationId: string | null) => Promise<boolean>;
  setMobileDrawerOpen: (open: boolean) => void;
}

/**
 * Store ligero de Fase 1.
 * Mantiene únicamente el estado estructural del perfil y de la interfaz.
 * Utiliza getStorageAdapter() para poder sustituir la persistencia local por remota.
 */
export const useGameStore = create<GameShellState>((set, get) => ({
  profile: createInitialPlayerProfile(),
  auth: createInitialAuthSession(),
  isHydrated: false,
  lastSaveOk: true,
  isMobileDrawerOpen: false,

  hydrate: async () => {
    const adapter = getStorageAdapter();
    const saved = await adapter.getItem<PlayerProfile>(PROFILE_STORAGE_KEY);
    if (saved) {
      set({ profile: saved, isHydrated: true });
    } else {
      const initial = get().profile;
      const savedOk = await adapter.setItem(PROFILE_STORAGE_KEY, initial);
      set({ isHydrated: true, lastSaveOk: savedOk });
    }
  },

  updateProfileNames: async (displayName, sanctuaryName) => {
    const adapter = getStorageAdapter();
    const trimmedName = displayName.trim() || 'Guardabosques Aprendiz';
    const trimmedSanctuary = sanctuaryName.trim() || 'Claro de las Linternas';
    const next: PlayerProfile = {
      ...get().profile,
      displayName: trimmedName,
      sanctuaryName: trimmedSanctuary,
      updatedAt: new Date().toISOString(),
    };
    const ok = await adapter.setItem(PROFILE_STORAGE_KEY, next);
    set({ profile: next, lastSaveOk: ok });
    return ok;
  },

  setActiveTitle: async (titleId) => {
    const adapter = getStorageAdapter();
    const next: PlayerProfile = {
      ...get().profile,
      activeTitleId: titleId,
      updatedAt: new Date().toISOString(),
    };
    const ok = await adapter.setItem(PROFILE_STORAGE_KEY, next);
    set({ profile: next, lastSaveOk: ok });
    return ok;
  },

  setActiveSpecialization: async (specializationId) => {
    const adapter = getStorageAdapter();
    const next: PlayerProfile = {
      ...get().profile,
      activeSpecializationId: specializationId,
      updatedAt: new Date().toISOString(),
    };
    const ok = await adapter.setItem(PROFILE_STORAGE_KEY, next);
    set({ profile: next, lastSaveOk: ok });
    return ok;
  },

  setMobileDrawerOpen: (open) => set({ isMobileDrawerOpen: open }),
}));
