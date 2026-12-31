import { create } from 'zustand';
import { getStorageAdapter } from '@/core/persistence/localStorageAdapter';
import type { DepartmentId } from '@/core/types';
import {
  ACHIEVEMENTS_CATALOG,
  WEEKLY_MISSIONS_CATALOG,
} from '@/data/progression/weeklyAndAchievements';
import { useInventoryStore } from './useInventoryStore';

const PROGRESSION_STORAGE_KEY = 'progression-module-v1';

function getCurrentIsoWeekKey(now: Date = new Date()): string {
  const temp = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export interface ProgressionPersistedState {
  weekKey: string;
  weeklyCountsByDept: Partial<Record<DepartmentId, number>>;
  claimedWeeklyMissionIds: string[];
  claimedAchievementIds: string[];
}

interface ProgressionStoreState extends ProgressionPersistedState {
  isHydrated: boolean;
  lastFeedback: { ok: boolean; message: string } | null;

  hydrate: () => Promise<void>;
  recordDepartmentActivity: (departmentId: DepartmentId) => Promise<void>;
  claimWeeklyMission: (missionId: string) => Promise<boolean>;
  claimAchievement: (achievementId: string, currentCount: number) => Promise<boolean>;
  clearFeedback: () => void;
}

function makeFreshState(weekKey: string = getCurrentIsoWeekKey()): ProgressionPersistedState {
  return {
    weekKey,
    weeklyCountsByDept: {},
    claimedWeeklyMissionIds: [],
    claimedAchievementIds: [],
  };
}

function extractPersistable(state: ProgressionStoreState): ProgressionPersistedState {
  return {
    weekKey: state.weekKey,
    weeklyCountsByDept: state.weeklyCountsByDept,
    claimedWeeklyMissionIds: state.claimedWeeklyMissionIds,
    claimedAchievementIds: state.claimedAchievementIds,
  };
}

export const useProgressionStore = create<ProgressionStoreState>((set, get) => ({
  ...makeFreshState(),
  isHydrated: false,
  lastFeedback: null,

  hydrate: async () => {
    const adapter = getStorageAdapter();
    const currentWeek = getCurrentIsoWeekKey();
    const saved = await adapter.getItem<ProgressionPersistedState>(PROGRESSION_STORAGE_KEY);

    if (saved) {
      // Reinicio semanal automático si cambió la semana ISO (sin misiones diarias)
      if (saved.weekKey !== currentWeek) {
        const rolled: ProgressionPersistedState = {
          weekKey: currentWeek,
          weeklyCountsByDept: {},
          claimedWeeklyMissionIds: [],
          claimedAchievementIds: Array.isArray(saved.claimedAchievementIds)
            ? saved.claimedAchievementIds
            : [],
        };
        await adapter.setItem(PROGRESSION_STORAGE_KEY, rolled);
        set({ ...rolled, isHydrated: true });
        return;
      }
      set({
        weekKey: saved.weekKey,
        weeklyCountsByDept: saved.weeklyCountsByDept ?? {},
        claimedWeeklyMissionIds: Array.isArray(saved.claimedWeeklyMissionIds)
          ? saved.claimedWeeklyMissionIds
          : [],
        claimedAchievementIds: Array.isArray(saved.claimedAchievementIds)
          ? saved.claimedAchievementIds
          : [],
        isHydrated: true,
      });
      return;
    }

    const fresh = makeFreshState(currentWeek);
    await adapter.setItem(PROGRESSION_STORAGE_KEY, fresh);
    set({ ...fresh, isHydrated: true });
  },

  recordDepartmentActivity: async (departmentId) => {
    const currentWeek = getCurrentIsoWeekKey();
    const cur = get();
    const base =
      cur.weekKey === currentWeek
        ? extractPersistable(cur)
        : {
            ...makeFreshState(currentWeek),
            claimedAchievementIds: cur.claimedAchievementIds,
          };

    const next: ProgressionPersistedState = {
      ...base,
      weeklyCountsByDept: {
        ...base.weeklyCountsByDept,
        [departmentId]: (base.weeklyCountsByDept[departmentId] ?? 0) + 1,
      },
    };
    set(next);
    await getStorageAdapter().setItem(PROGRESSION_STORAGE_KEY, next);
  },

  claimWeeklyMission: async (missionId) => {
    const mission = WEEKLY_MISSIONS_CATALOG.find((m) => m.id === missionId);
    if (!mission) return false;

    const state = get();
    if (state.claimedWeeklyMissionIds.includes(missionId)) {
      set({ lastFeedback: { ok: false, message: 'Esta misión semanal ya fue reclamada.' } });
      return false;
    }

    const progress = mission.departmentId
      ? state.weeklyCountsByDept[mission.departmentId] ?? 0
      : 0;
    if (progress < mission.targetCount) {
      set({
        lastFeedback: {
          ok: false,
          message: `Progreso insuficiente (${progress}/${mission.targetCount}).`,
        },
      });
      return false;
    }

    const next: ProgressionPersistedState = {
      ...extractPersistable(state),
      claimedWeeklyMissionIds: [...state.claimedWeeklyMissionIds, missionId],
    };
    const ok = await getStorageAdapter().setItem(PROGRESSION_STORAGE_KEY, next);
    if (!ok) return false;

    const inv = useInventoryStore.getState();
    await inv.adjustCurrency(mission.currencyReward);
    await inv.grantPlayerProgression(
      mission.xpReward,
      0,
      `weekly:${state.weekKey}:${missionId}`
    );

    set({
      ...next,
      lastFeedback: {
        ok: true,
        message: `Misión semanal «${mission.title}» reclamada (+${mission.currencyReward} monedas, +${mission.xpReward} XP).`,
      },
    });
    return true;
  },

  claimAchievement: async (achievementId, currentCount) => {
    const ach = ACHIEVEMENTS_CATALOG.find((a) => a.id === achievementId);
    if (!ach) return false;

    const state = get();
    if (state.claimedAchievementIds.includes(achievementId)) return false;
    if (currentCount < ach.targetCount) {
      set({
        lastFeedback: {
          ok: false,
          message: `Aún no cumples el requisito (${currentCount}/${ach.targetCount}).`,
        },
      });
      return false;
    }

    const next: ProgressionPersistedState = {
      ...extractPersistable(state),
      claimedAchievementIds: [...state.claimedAchievementIds, achievementId],
    };
    const ok = await getStorageAdapter().setItem(PROGRESSION_STORAGE_KEY, next);
    if (!ok) return false;

    await useInventoryStore.getState().adjustCurrency(ach.currencyReward);
    set({
      ...next,
      lastFeedback: {
        ok: true,
        message: `Logro «${ach.title}» reclamado (+${ach.currencyReward} monedas).`,
      },
    });
    return true;
  },

  clearFeedback: () => set({ lastFeedback: null }),
}));
