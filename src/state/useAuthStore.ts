import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/core/backend/supabaseClient';
import {
  checkCloudSaveExists,
  ensurePlayerProfile,
  fetchFullCloudSave,
  fetchServerTimeIso,
  syncCreaturesToCloud,
  updateCloudProfileNames,
  upsertCloudModuleState,
  type CloudProfileRow,
  type FullCloudSavePayload,
} from '@/core/backend/cloudSyncService';
import { getStorageAdapter } from '@/core/persistence/localStorageAdapter';
import { setTimeAuthorityProvider } from '@/engines/idle';
import { createServerTimeAuthorityProvider } from '@/engines/social';
import { useGameStore } from './useGameStore';
import { useCreaturesStore } from './useCreaturesStore';
import { useSanctuaryStore } from './useSanctuaryStore';
import { useInventoryStore } from './useInventoryStore';
import { useExplorationStore } from './useExplorationStore';
import { useIdleStore } from './useIdleStore';
import { useIncubationStore } from './useIncubationStore';
import { useExpeditionsStore } from './useExpeditionsStore';
import { useSocialStore } from './useSocialStore';

interface AuthSyncState {
  session: Session | null;
  user: User | null;
  cloudProfile: CloudProfileRow | null;
  serverTimeIso: string | null;
  hasRemoteSave: boolean | null;
  remoteLatestUpdatedAt: string | null;
  cloudRestorePreview: FullCloudSavePayload | null;
  lastSyncedAt: string | null;
  authInitialized: boolean;
  isLoading: boolean;
  statusMessage: { ok: boolean; text: string } | null;

  initializeAuth: () => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<boolean>;
  refreshServerTime: () => Promise<string | null>;
  saveCloudProfile: (displayName: string, sanctuaryName: string) => Promise<boolean>;
  syncLocalToCloud: (allowOverwriteExisting: boolean) => Promise<boolean>;
  previewCloudSave: () => Promise<boolean>;
  restoreCloudToLocal: (confirmed: boolean) => Promise<boolean>;
  clearStatusMessage: () => void;
}

let authSubscriptionBound = false;

function resetToLocalTimeAuthority(): void {
  setTimeAuthorityProvider({
    source: 'local_device',
    getNowIso: () => new Date().toISOString(),
  });
}

function getAuthRedirectUrl(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const base = import.meta.env.BASE_URL || '/';
  return new URL(base, window.location.origin).toString();
}

export const useAuthStore = create<AuthSyncState>((set, get) => ({
  session: null,
  user: null,
  cloudProfile: null,
  serverTimeIso: null,
  hasRemoteSave: null,
  remoteLatestUpdatedAt: null,
  cloudRestorePreview: null,
  lastSyncedAt: null,
  authInitialized: false,
  isLoading: false,
  statusMessage: null,

  initializeAuth: async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      set({ authInitialized: true });
      return;
    }

    set({ isLoading: true });
    try {
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      set({ session, user: session?.user ?? null });

      if (session?.user) {
        const localProfile = useGameStore.getState().profile;
        const profRes = await ensurePlayerProfile(
          session.user.id,
          localProfile.displayName,
          localProfile.sanctuaryName
        );
        if (profRes.ok && profRes.data) {
          set({ cloudProfile: profRes.data });
        }
        await get().refreshServerTime();
        const saveInfo = await checkCloudSaveExists(session.user.id);
        if (saveInfo.ok && saveInfo.data) {
          set({
            hasRemoteSave: saveInfo.data.hasSave,
            remoteLatestUpdatedAt: saveInfo.data.latestUpdatedAt,
          });
        }
      } else {
        resetToLocalTimeAuthority();
      }

      if (!authSubscriptionBound) {
        authSubscriptionBound = true;
        supabase.auth.onAuthStateChange((_event, nextSession) => {
          set({ session: nextSession, user: nextSession?.user ?? null });
          if (!nextSession?.user) {
            useSocialStore.getState().resetSocialState();
            set({
              cloudProfile: null,
              hasRemoteSave: null,
              remoteLatestUpdatedAt: null,
              serverTimeIso: null,
            });
            resetToLocalTimeAuthority();
          }
        });
      }
    } finally {
      set({ isLoading: false, authInitialized: true });
    }
  },

  signUp: async (email, password, displayName) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      set({ statusMessage: { ok: false, text: 'Supabase no está configurado.' } });
      return false;
    }

    set({ isLoading: true, statusMessage: null });
    const emailRedirectTo = getAuthRedirectUrl();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: emailRedirectTo ? { emailRedirectTo } : undefined,
    });
    if (error) {
      set({ isLoading: false, statusMessage: { ok: false, text: error.message } });
      return false;
    }

    if (data.session?.user) {
      const localSanctuary = useGameStore.getState().profile.sanctuaryName;
      const profRes = await ensurePlayerProfile(
        data.session.user.id,
        displayName || 'Guardabosques',
        localSanctuary
      );
      await get().refreshServerTime();
      set({
        session: data.session,
        user: data.session.user,
        cloudProfile: profRes.ok ? profRes.data ?? null : null,
        isLoading: false,
        statusMessage: {
          ok: true,
          text: 'Cuenta creada y sesión iniciada correctamente.',
        },
      });
      return true;
    }

    set({
      isLoading: false,
      statusMessage: {
        ok: true,
        text: 'Cuenta creada. Revisa tu correo electrónico para confirmar el registro antes de iniciar sesión.',
      },
    });
    return true;
  },

  signIn: async (email, password) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      set({ statusMessage: { ok: false, text: 'Supabase no está configurado.' } });
      return false;
    }

    set({ isLoading: true, statusMessage: null });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.session?.user) {
      set({
        isLoading: false,
        statusMessage: { ok: false, text: error?.message ?? 'No se pudo iniciar sesión.' },
      });
      return false;
    }

    const localProfile = useGameStore.getState().profile;
    const profRes = await ensurePlayerProfile(
      data.session.user.id,
      localProfile.displayName,
      localProfile.sanctuaryName
    );
    await get().refreshServerTime();
    const saveInfo = await checkCloudSaveExists(data.session.user.id);

    set({
      session: data.session,
      user: data.session.user,
      cloudProfile: profRes.ok ? profRes.data ?? null : null,
      hasRemoteSave: saveInfo.ok ? saveInfo.data?.hasSave ?? null : null,
      remoteLatestUpdatedAt: saveInfo.ok ? saveInfo.data?.latestUpdatedAt ?? null : null,
      isLoading: false,
      statusMessage: {
        ok: true,
        text: 'Sesión iniciada. Autoridad temporal conectada al servidor.',
      },
    });
    return true;
  },

  signOut: async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    resetToLocalTimeAuthority();
    useSocialStore.getState().resetSocialState();
    set({
      session: null,
      user: null,
      cloudProfile: null,
      serverTimeIso: null,
      hasRemoteSave: null,
      remoteLatestUpdatedAt: null,
      cloudRestorePreview: null,
      statusMessage: { ok: true, text: 'Sesión cerrada correctamente.' },
    });
  },

  requestPasswordReset: async (email) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      set({ statusMessage: { ok: false, text: 'Supabase no está configurado.' } });
      return false;
    }
    set({ isLoading: true, statusMessage: null });
    const redirectTo = getAuthRedirectUrl();
    const { error } = await supabase.auth.resetPasswordForEmail(
      email,
      redirectTo ? { redirectTo } : undefined
    );
    set({
      isLoading: false,
      statusMessage: error
        ? { ok: false, text: error.message }
        : { ok: true, text: 'Enlace de recuperación enviado si el correo existe.' },
    });
    return !error;
  },

  refreshServerTime: async () => {
    const res = await fetchServerTimeIso();
    if (!res.ok || !res.data) return null;
    setTimeAuthorityProvider(createServerTimeAuthorityProvider(res.data));
    set({ serverTimeIso: res.data });
    return res.data;
  },

  saveCloudProfile: async (displayName, sanctuaryName) => {
    const user = get().user;
    if (!user) return false;
    const res = await updateCloudProfileNames(user.id, displayName, sanctuaryName);
    if (!res.ok || !res.data) {
      set({ statusMessage: { ok: false, text: res.error ?? 'Error al actualizar el perfil.' } });
      return false;
    }
    set({
      cloudProfile: res.data,
      statusMessage: { ok: true, text: 'Perfil sincronizado en Supabase.' },
    });
    return true;
  },

  syncLocalToCloud: async (allowOverwriteExisting) => {
    const user = get().user;
    if (!user) {
      set({ statusMessage: { ok: false, text: 'Inicia sesión primero para sincronizar.' } });
      return false;
    }

    set({ isLoading: true, statusMessage: null });
    try {
      const check = await checkCloudSaveExists(user.id);
      if (check.ok && check.data?.hasSave && !allowOverwriteExisting) {
        set({
          hasRemoteSave: true,
          remoteLatestUpdatedAt: check.data.latestUpdatedAt,
          isLoading: false,
          statusMessage: {
            ok: false,
            text: 'Ya existe una partida guardada en la nube. Confirma explícitamente si deseas sobrescribirla con tus datos locales.',
          },
        });
        return false;
      }

      const serverNow = (await get().refreshServerTime()) ?? new Date().toISOString();

      const creaturesState = useCreaturesStore.getState();
      const sanctuaryState = useSanctuaryStore.getState();
      const inventoryState = useInventoryStore.getState();
      const explorationState = useExplorationStore.getState();
      const idleState = useIdleStore.getState();
      const incubationState = useIncubationStore.getState();
      const expeditionsState = useExpeditionsStore.getState();

      const creaturesRes = await syncCreaturesToCloud(
        user.id,
        creaturesState.collection,
        serverNow
      );
      if (!creaturesRes.ok) {
        set({ isLoading: false, statusMessage: { ok: false, text: creaturesRes.error ?? 'Error guardando criaturas.' } });
        return false;
      }

      const uploads: [
        'bestiary' | 'sanctuary' | 'inventory' | 'exploration' | 'idle' | 'incubation' | 'expeditions',
        unknown,
      ][] = [
        ['bestiary', creaturesState.bestiary],
        [
          'sanctuary',
          {
            id: sanctuaryState.id,
            ownerId: user.id,
            schemaVersion: sanctuaryState.schemaVersion,
            updatedAt: serverNow,
            name: sanctuaryState.name,
            level: sanctuaryState.level,
            habitats: sanctuaryState.habitats,
            facilities: sanctuaryState.facilities,
            wellbeingByCreature: sanctuaryState.wellbeingByCreature,
            demoFoodInventory: sanctuaryState.demoFoodInventory,
            careHistory: sanctuaryState.careHistory,
            atmosphereLevel: sanctuaryState.atmosphereLevel,
            lastVisitedAt: serverNow,
          },
        ],
        [
          'inventory',
          {
            baseCapacity: inventoryState.baseCapacity,
            equipmentInstances: inventoryState.equipmentInstances,
            stacks: inventoryState.stacks,
            equipped: inventoryState.equipped,
            grantedRewardKeys: inventoryState.grantedRewardKeys,
            playerXp: inventoryState.playerXp,
            knowledgePoints: inventoryState.knowledgePoints,
          },
        ],
        [
          'exploration',
          {
            unlockedRegionIds: explorationState.unlockedRegionIds,
            discoveredZoneIds: explorationState.discoveredZoneIds,
            foundClueIds: explorationState.foundClueIds,
            investigatedClueIds: explorationState.investigatedClueIds,
            discoveredSecretIds: explorationState.discoveredSecretIds,
            claimedEncounterIds: explorationState.claimedEncounterIds,
            explorationsCount: explorationState.explorationsCount,
            demoToolsInventory: explorationState.demoToolsInventory,
            activeEncounter: explorationState.activeEncounter,
            recentLogs: explorationState.recentLogs,
          },
        ],
        [
          'idle',
          {
            queues: idleState.queues,
            claimedInstanceIds: idleState.claimedInstanceIds,
            history: idleState.history,
            ledger: idleState.ledger,
            lastOfflineCheckAt: serverNow,
            lastOfflineSummary: idleState.lastOfflineSummary,
            offlineCapHours: idleState.offlineCapHours,
          },
        ],
        [
          'incubation',
          {
            eggs: incubationState.eggs,
            incubators: incubationState.incubators,
            hatchedEggIds: incubationState.hatchedEggIds,
            lastIncubationCheckAt: serverNow,
            lastOfflineSummary: incubationState.lastOfflineSummary,
            offlineCapHours: incubationState.offlineCapHours,
          },
        ],
        [
          'expeditions',
          {
            activeRuns: expeditionsState.activeRuns,
            claimedRunIds: expeditionsState.claimedRunIds,
            history: expeditionsState.history,
            savedTeamPresets: expeditionsState.savedTeamPresets,
            lastExpeditionCheckAt: serverNow,
            offlineCapHours: expeditionsState.offlineCapHours,
          },
        ],
      ];

      for (const [key, payload] of uploads) {
        const res = await upsertCloudModuleState(user.id, key, payload, serverNow);
        if (!res.ok) {
          set({
            isLoading: false,
            statusMessage: { ok: false, text: `Error sincronizando módulo ${key}: ${res.error}` },
          });
          return false;
        }
      }

      set({
        isLoading: false,
        hasRemoteSave: true,
        remoteLatestUpdatedAt: serverNow,
        lastSyncedAt: serverNow,
        statusMessage: {
          ok: true,
          text: `Partida sincronizada en Supabase (${creaturesRes.data} criaturas + 7 módulos).`,
        },
      });
      return true;
    } catch {
      set({
        isLoading: false,
        statusMessage: { ok: false, text: 'Error inesperado al sincronizar con Supabase.' },
      });
      return false;
    }
  },

  previewCloudSave: async () => {
    const user = get().user;
    if (!user) return false;
    set({ isLoading: true, statusMessage: null });
    const res = await fetchFullCloudSave(user.id);
    if (!res.ok || !res.data) {
      set({
        isLoading: false,
        cloudRestorePreview: null,
        statusMessage: { ok: false, text: res.error ?? 'No se pudo consultar la nube.' },
      });
      return false;
    }
    if (res.data.creatures.length === 0 && res.data.moduleKeysPresent.length === 0) {
      set({
        isLoading: false,
        hasRemoteSave: false,
        cloudRestorePreview: null,
        statusMessage: { ok: true, text: 'No hay todavía una partida guardada en tu cuenta.' },
      });
      return false;
    }
    set({
      isLoading: false,
      hasRemoteSave: true,
      remoteLatestUpdatedAt: res.data.latestUpdatedAt,
      cloudRestorePreview: res.data,
      statusMessage: {
        ok: true,
        text: `Partida remota lista para revisar: ${res.data.creatures.length} criaturas y ${res.data.moduleKeysPresent.length} módulos.`,
      },
    });
    return true;
  },

  restoreCloudToLocal: async (confirmed) => {
    const user = get().user;
    const preview = get().cloudRestorePreview;
    if (!user || !preview || !confirmed) {
      set({
        statusMessage: {
          ok: false,
          text: 'Primero previsualiza la partida remota y confirma expresamente la restauración.',
        },
      });
      return false;
    }

    set({ isLoading: true, statusMessage: null });
    try {
      const adapter = getStorageAdapter();
      // Persistir de forma explícita y actualizar los 7 stores sin mezclar cuentas previas
      const creaturesState = {
        collection: preview.creatures,
        bestiary: preview.bestiary ?? {},
      };
      await adapter.setItem('creatures-module-v2', creaturesState);
      useCreaturesStore.setState({ ...creaturesState, isHydrated: true });

      if (preview.sanctuary) {
        await adapter.setItem('sanctuary-module-v4', preview.sanctuary);
        useSanctuaryStore.setState({ ...preview.sanctuary, isHydrated: true });
      }
      if (preview.inventory) {
        await adapter.setItem('inventory-module-v7', preview.inventory);
        useInventoryStore.setState({ ...preview.inventory, isHydrated: true });
      }
      if (preview.exploration) {
        await adapter.setItem('exploration-module-v3', preview.exploration);
        useExplorationStore.setState({ ...preview.exploration, isHydrated: true });
      }
      if (preview.idle) {
        await adapter.setItem('idle-module-v5', preview.idle);
        useIdleStore.setState({ ...preview.idle, isHydrated: true });
      }
      if (preview.incubation) {
        await adapter.setItem('incubation-module-v6', preview.incubation);
        useIncubationStore.setState({ ...preview.incubation, isHydrated: true });
      }
      if (preview.expeditions) {
        await adapter.setItem('expeditions-module-v8', preview.expeditions);
        useExpeditionsStore.setState({ ...preview.expeditions, isHydrated: true });
      }

      const now = (await get().refreshServerTime()) ?? new Date().toISOString();
      set({
        isLoading: false,
        lastSyncedAt: now,
        cloudRestorePreview: null,
        statusMessage: {
          ok: true,
          text: `Partida restaurada desde Supabase (${preview.creatures.length} criaturas y ${preview.moduleKeysPresent.length} módulos).`,
        },
      });
      return true;
    } catch {
      set({
        isLoading: false,
        statusMessage: { ok: false, text: 'Error al aplicar la restauración local.' },
      });
      return false;
    }
  },

  clearStatusMessage: () => set({ statusMessage: null }),
}));
