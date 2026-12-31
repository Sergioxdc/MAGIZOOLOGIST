import { create } from 'zustand';
import type { InternalNotification } from '@/core/types';
import {
  cancelCoopExpeditionRunRpc,
  claimCoopExpeditionRewardRpc,
  commitCoopRunCreaturesRpc,
  createCoopExpeditionRunRpc,
  createCoopGroupRpc,
  fetchFriendSanctuarySnapshot,
  fetchLatestGroupCoopRun,
  fetchMyActiveGroup,
  fetchMyCoopInvitations,
  fetchMyNotifications,
  inviteFriendToGroupRpc,
  leaveOrDissolveGroupRpc,
  listMyFriendships,
  markNotificationRead,
  removeFriendship,
  respondCoopInvitationRpc,
  respondFriendRequest,
  searchPlayersByUsername,
  sendFriendRequestRpc,
  startCoopExpeditionRunRpc,
  submitCoopDungeonDecisionRpc,
  type ActiveGroupInfo,
  type CoopInvitationRow,
  type CoopRunStateDto,
  type FriendSanctuarySnapshotDto,
  type FriendshipListRow,
  type PublicSearchPlayer,
} from '@/core/backend/socialService';
import { useInventoryStore } from './useInventoryStore';

export interface SocialState {
  searchQuery: string;
  searchResults: PublicSearchPlayer[];
  friendships: FriendshipListRow[];
  visitedSanctuary: FriendSanctuarySnapshotDto | null;
  activeGroup: ActiveGroupInfo | null;
  activeCoopRun: CoopRunStateDto | null;
  invitations: CoopInvitationRow[];
  notifications: InternalNotification[];
  unreadCount: number;
  isLoading: boolean;
  feedback: { ok: boolean; text: string } | null;

  setSearchQuery: (q: string) => void;
  clearFeedback: () => void;
  resetSocialState: () => void;

  loadSocialOverview: (userId: string) => Promise<void>;
  searchPlayers: (query: string) => Promise<void>;
  sendFriendRequest: (addresseeId: string, userId: string) => Promise<boolean>;
  acceptFriendRequest: (friendshipId: string, userId: string) => Promise<boolean>;
  rejectOrCancelFriendRequest: (
    friendshipId: string,
    status: 'rechazada' | 'cancelada',
    userId: string
  ) => Promise<boolean>;
  removeFriend: (friendshipId: string, userId: string) => Promise<boolean>;

  visitFriendSanctuary: (ownerId: string) => Promise<boolean>;
  clearVisitedSanctuary: () => void;

  createGroup: (name: string, userId: string) => Promise<boolean>;
  inviteFriendToGroup: (groupId: string, friendId: string, userId: string) => Promise<boolean>;
  respondInvitation: (inviteId: string, accept: boolean, userId: string) => Promise<boolean>;
  leaveOrDissolveGroup: (groupId: string, userId: string) => Promise<boolean>;

  createCoopDungeonRun: (groupId: string, expeditionId: string, isDungeon: boolean, userId: string) => Promise<boolean>;
  commitCoopCreatures: (runId: string, creatureIds: readonly string[], confirm: boolean, userId: string) => Promise<boolean>;
  startCoopRun: (runId: string, userId: string) => Promise<boolean>;
  submitDungeonDecision: (runId: string, stageIndex: number, optionId: string, userId: string) => Promise<boolean>;
  claimCoopReward: (runId: string, userId: string) => Promise<boolean>;
  cancelCoopRun: (runId: string, userId: string) => Promise<boolean>;

  markNotificationAsRead: (notificationId: string) => Promise<void>;
}

const INITIAL_SOCIAL_DATA = {
  searchQuery: '',
  searchResults: [] as PublicSearchPlayer[],
  friendships: [] as FriendshipListRow[],
  visitedSanctuary: null as FriendSanctuarySnapshotDto | null,
  activeGroup: null as ActiveGroupInfo | null,
  activeCoopRun: null as CoopRunStateDto | null,
  invitations: [] as CoopInvitationRow[],
  notifications: [] as InternalNotification[],
  unreadCount: 0,
  isLoading: false,
  feedback: null as { ok: boolean; text: string } | null,
};

export const useSocialStore = create<SocialState>((set, get) => ({
  ...INITIAL_SOCIAL_DATA,

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  clearFeedback: () => set({ feedback: null }),
  resetSocialState: () => set({ ...INITIAL_SOCIAL_DATA }),

  loadSocialOverview: async (userId) => {
    set({ isLoading: true });
    try {
      const [friendsRes, groupRes, invitesRes, notifRes] = await Promise.all([
        listMyFriendships(),
        fetchMyActiveGroup(userId),
        fetchMyCoopInvitations(),
        fetchMyNotifications(),
      ]);

      const notifications = notifRes.ok && notifRes.data ? notifRes.data : [];
      const unreadCount = notifications.filter((n) => !n.isRead).length;
      const activeGroup = groupRes.ok ? groupRes.data ?? null : null;

      let activeCoopRun: CoopRunStateDto | null = null;
      if (activeGroup) {
        const runRes = await fetchLatestGroupCoopRun(activeGroup.id);
        if (runRes.ok) activeCoopRun = runRes.data ?? null;
      }

      set({
        friendships: friendsRes.ok && friendsRes.data ? friendsRes.data : [],
        activeGroup,
        activeCoopRun,
        invitations: invitesRes.ok && invitesRes.data ? invitesRes.data : [],
        notifications,
        unreadCount,
        isLoading: false,
      });

      const firstError = [friendsRes, groupRes, invitesRes, notifRes].find((r) => !r.ok);
      if (firstError && !firstError.ok) {
        set({ feedback: { ok: false, text: firstError.error ?? 'Error al cargar datos sociales.' } });
      }
    } catch {
      set({
        isLoading: false,
        feedback: { ok: false, text: 'Error inesperado al cargar los datos sociales.' },
      });
    }
  },

  searchPlayers: async (query) => {
    set({ isLoading: true, feedback: null, searchQuery: query });
    const res = await searchPlayersByUsername(query);
    if (!res.ok) {
      set({ isLoading: false, searchResults: [], feedback: { ok: false, text: res.error ?? 'Error al buscar jugadores.' } });
      return;
    }
    set({
      isLoading: false,
      searchResults: res.data ?? [],
      feedback:
        query.trim().length >= 2 && (res.data?.length ?? 0) === 0
          ? { ok: true, text: 'No se encontraron jugadores con ese nombre de usuario.' }
          : null,
    });
  },

  sendFriendRequest: async (addresseeId, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await sendFriendRequestRpc(addresseeId);
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo completar la operación.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({ feedback: { ok: true, text: 'Solicitud de amistad enviada.' } });
    return true;
  },

  acceptFriendRequest: async (friendshipId, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await respondFriendRequest(friendshipId, 'aceptada');
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo completar la operación.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({ feedback: { ok: true, text: 'Solicitud de amistad aceptada.' } });
    return true;
  },

  rejectOrCancelFriendRequest: async (friendshipId, status, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await respondFriendRequest(friendshipId, status);
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo completar la operación.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({
      feedback: {
        ok: true,
        text: status === 'cancelada' ? 'Solicitud cancelada.' : 'Solicitud rechazada.',
      },
    });
    return true;
  },

  removeFriend: async (friendshipId, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await removeFriendship(friendshipId);
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo completar la operación.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({ feedback: { ok: true, text: 'Amistad eliminada.' } });
    return true;
  },

  visitFriendSanctuary: async (ownerId) => {
    set({ isLoading: true, feedback: null });
    const res = await fetchFriendSanctuarySnapshot(ownerId);
    if (!res.ok || !res.data) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo cargar el santuario.' } });
      return false;
    }
    set({
      isLoading: false,
      visitedSanctuary: res.data,
      feedback: {
        ok: true,
        text: `Visitando santuario de ${res.data.owner.display_name} (modo solo lectura).`,
      },
    });
    return true;
  },

  clearVisitedSanctuary: () => set({ visitedSanctuary: null }),

  createGroup: async (name, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await createCoopGroupRpc(name);
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo completar la operación.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({ feedback: { ok: true, text: 'Grupo cooperativo creado correctamente.' } });
    return true;
  },

  inviteFriendToGroup: async (groupId, friendId, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await inviteFriendToGroupRpc(groupId, friendId);
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo completar la operación.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({ feedback: { ok: true, text: 'Invitación al grupo enviada.' } });
    return true;
  },

  respondInvitation: async (inviteId, accept, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await respondCoopInvitationRpc(inviteId, accept);
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo completar la operación.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({
      feedback: {
        ok: true,
        text: accept ? 'Te has unido al grupo cooperativo.' : 'Invitación rechazada.',
      },
    });
    return true;
  },

  leaveOrDissolveGroup: async (groupId, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await leaveOrDissolveGroupRpc(groupId);
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo completar la operación.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({
      feedback: {
        ok: true,
        text:
          res.data === 'disuelto'
            ? 'Has disuelto el grupo cooperativo.'
            : 'Has abandonado el grupo cooperativo.',
      },
    });
    return true;
  },

  createCoopDungeonRun: async (groupId, expeditionId, isDungeon, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await createCoopExpeditionRunRpc(groupId, expeditionId, isDungeon);
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo crear la expedición cooperativa.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({ feedback: { ok: true, text: 'Expedición cooperativa creada en el servidor. Seleccionad vuestras criaturas.' } });
    return true;
  },

  commitCoopCreatures: async (runId, creatureIds, confirm, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await commitCoopRunCreaturesRpc(runId, creatureIds, confirm);
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudieron reservar las criaturas.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({ feedback: { ok: true, text: 'Criaturas reservadas atómicamente en el servidor.' } });
    return true;
  },

  startCoopRun: async (runId, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await startCoopExpeditionRunRpc(runId);
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo iniciar la expedición.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({ feedback: { ok: true, text: '¡La expedición cooperativa ha comenzado!' } });
    return true;
  },

  submitDungeonDecision: async (runId, stageIndex, optionId, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await submitCoopDungeonDecisionRpc(runId, stageIndex, optionId);
    if (!res.ok || !res.data) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo enviar la decisión.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({
      feedback: {
        ok: true,
        text: res.data.completed
          ? '¡Mazmorra completada! Todas las criaturas fueron liberadas. Ya puedes reclamar tus recompensas.'
          : res.data.resolved
            ? 'Etapa resuelta por el servidor. Avanzando a la siguiente cámara.'
            : 'Decisión registrada. Esperando el voto del resto de participantes.',
      },
    });
    return true;
  },

  claimCoopReward: async (runId, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await claimCoopExpeditionRewardRpc(runId);
    if (!res.ok || !res.data) {
      set({
        isLoading: false,
        feedback: {
          ok: false,
          text: res.error ?? 'No se pudo reclamar la recompensa. Puedes reintentarlo con seguridad.',
        },
      });
      return false;
    }

    const { alreadyClaimed, rewardSummary } = res.data;
    const rewardKey = rewardSummary.rewardKey || `coop:${runId}:${userId}`;
    const legacyMaterialMap: Record<string, string> = {
      'mat-musgo-antiguo': 'mat-musgo-runico',
      'mat-cristal-bruma': 'mat-fragmento-pizarra',
    };

    // Aplicar siempre de forma idempotente (tanto en la primera reclamación como al recuperar
    // tras una respuesta perdida o un fallo previo de persistencia local).
    const inv = useInventoryStore.getState();
    let appliedNewLocal = false;

    const progAlreadyApplied = inv.grantedRewardKeys.includes(rewardKey);
    if (!progAlreadyApplied) {
      const progOk = await inv.grantPlayerProgression(
        rewardSummary.playerXp,
        rewardSummary.knowledgePoints,
        rewardKey
      );
      if (!progOk) {
        set({
          isLoading: false,
          feedback: {
            ok: false,
            text: 'La recompensa está segura en el servidor, pero falló el guardado local de XP. Vuelve a pulsar para recuperarla sin duplicados.',
          },
        });
        return false;
      }
      appliedNewLocal = true;
    }

    for (const [rawItemId, qty] of Object.entries(rewardSummary.materials ?? {})) {
      const itemId = legacyMaterialMap[rawItemId] ?? rawItemId;
      const itemRewardKey = `${rewardKey}:${itemId}`;
      const latestInv = useInventoryStore.getState();
      if (latestInv.grantedRewardKeys.includes(itemRewardKey)) {
        continue;
      }
      const matOk = await latestInv.grantStackReward(
        itemId,
        qty,
        'Mazmorra cooperativa',
        itemRewardKey
      );
      if (!matOk) {
        set({
          isLoading: false,
          feedback: {
            ok: false,
            text: `La recompensa está segura en el servidor, pero falló el guardado local de «${itemId}». Reintenta para completarla sin duplicados.`,
          },
        });
        return false;
      }
      appliedNewLocal = true;
    }

    await get().loadSocialOverview(userId);
    set({
      feedback: {
        ok: true,
        text: appliedNewLocal
          ? alreadyClaimed
            ? `Recompensa recuperada del servidor: +${rewardSummary.playerXp} XP, +${rewardSummary.knowledgePoints} conocimiento.`
            : `Recompensa reclamada: +${rewardSummary.playerXp} XP, +${rewardSummary.knowledgePoints} conocimiento.`
          : 'Esta recompensa ya estaba aplicada localmente y confirmada en el servidor (sin duplicados).',
      },
    });
    return true;
  },

  cancelCoopRun: async (runId, userId) => {
    set({ isLoading: true, feedback: null });
    const res = await cancelCoopExpeditionRunRpc(runId);
    if (!res.ok) {
      set({ isLoading: false, feedback: { ok: false, text: res.error ?? 'No se pudo cancelar la expedición.' } });
      return false;
    }
    await get().loadSocialOverview(userId);
    set({ feedback: { ok: true, text: 'Expedición cancelada y criaturas liberadas.' } });
    return true;
  },

  markNotificationAsRead: async (notificationId) => {
    const res = await markNotificationRead(notificationId);
    if (!res.ok) {
      set({ feedback: { ok: false, text: res.error ?? 'No se pudo marcar la notificación.' } });
      return;
    }
    set((state) => {
      const notifications = state.notifications.map((n) =>
        n.id === notificationId ? { ...n, isRead: true } : n
      );
      return {
        notifications,
        unreadCount: notifications.filter((n) => !n.isRead).length,
      };
    });
  },
}));
