import { useEffect, useState, type FormEvent } from 'react';
import {
  Bell,
  Check,
  Crown,
  Eye,
  LogOut,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PhaseNotice } from '@/components/ui/PhaseNotice';
import {
  buyMarketListingRpc,
  cancelMarketListingRpc,
  createGuildRpc,
  createMarketListingRpc,
  fetchCoopRunMessages,
  fetchGuildMessages,
  joinGuildRpc,
  listActiveMarketListings,
  listGuilds,
  sendCoopRunMessage,
  sendGuildMessage,
  type ChatMessageDto,
  type GuildRowDto,
  type MarketListingRowDto,
} from '@/core/backend/socialService';
import { getItemDefinitionById } from '@/data/inventory/itemsCatalog';
import { COOP_DUNGEONS_CATALOG } from '@/data/social/coopDungeonsCatalog';
import { useAuthStore } from '@/state/useAuthStore';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { useInventoryStore } from '@/state/useInventoryStore';
import { useSocialStore } from '@/state/useSocialStore';

type SocialTab = 'amigos' | 'visita' | 'grupos' | 'gremios' | 'mercado' | 'notificaciones';

export function SocialPage() {
  const user = useAuthStore((state) => state.user);

  const {
    searchQuery,
    searchResults,
    friendships,
    visitedSanctuary,
    activeGroup,
    activeCoopRun,
    invitations,
    notifications,
    unreadCount,
    isLoading,
    feedback,
    setSearchQuery,
    clearFeedback,
    loadSocialOverview,
    searchPlayers,
    sendFriendRequest,
    acceptFriendRequest,
    rejectOrCancelFriendRequest,
    removeFriend,
    visitFriendSanctuary,
    clearVisitedSanctuary,
    createGroup,
    inviteFriendToGroup,
    respondInvitation,
    leaveOrDissolveGroup,
    createCoopDungeonRun,
    commitCoopCreatures,
    startCoopRun,
    submitDungeonDecision,
    claimCoopReward,
    cancelCoopRun,
    markNotificationAsRead,
  } = useSocialStore();

  const localCreatures = useCreaturesStore((state) => state.collection);
  const grantedRewardKeys = useInventoryStore((state) => state.grantedRewardKeys);

  const [tab, setTab] = useState<SocialTab>('amigos');
  const [groupName, setGroupName] = useState('');
  const [selectedCreatureIds, setSelectedCreatureIds] = useState<string[]>([]);

  const [guilds, setGuilds] = useState<GuildRowDto[]>([]);
  const [guildName, setGuildName] = useState('');
  const [guildDesc, setGuildDesc] = useState('');
  const [guildNote, setGuildNote] = useState<string | null>(null);

  const [listings, setListings] = useState<MarketListingRowDto[]>([]);
  const [listingItemId, setListingItemId] = useState('mat-musgo-runico');
  const [listingQty, setListingQty] = useState(1);
  const [listingPrice, setListingPrice] = useState(25);
  const [marketNote, setMarketNote] = useState<string | null>(null);

  const [coopChatMessages, setCoopChatMessages] = useState<ChatMessageDto[]>([]);
  const [coopChatDraft, setCoopChatDraft] = useState('');
  const [activeGuildChatId, setActiveGuildChatId] = useState<string | null>(null);
  const [guildChatMessages, setGuildChatMessages] = useState<ChatMessageDto[]>([]);
  const [guildChatDraft, setGuildChatDraft] = useState('');

  const refreshCoopChat = async (runId: string) => {
    const res = await fetchCoopRunMessages(runId);
    if (res.ok && res.data) setCoopChatMessages(res.data);
  };

  const refreshGuildChat = async (guildId: string) => {
    const res = await fetchGuildMessages(guildId);
    if (res.ok && res.data) setGuildChatMessages(res.data);
  };

  useEffect(() => {
    if (activeCoopRun?.run.id && tab === 'grupos') {
      void refreshCoopChat(activeCoopRun.run.id);
    }
  }, [activeCoopRun?.run.id, tab]);

  useEffect(() => {
    if (activeGuildChatId && tab === 'gremios') {
      void refreshGuildChat(activeGuildChatId);
    }
  }, [activeGuildChatId, tab]);

  const refreshGuilds = async () => {
    const res = await listGuilds();
    if (res.ok && res.data) setGuilds(res.data);
  };

  const refreshMarket = async () => {
    const res = await listActiveMarketListings();
    if (res.ok && res.data) setListings(res.data);
  };

  useEffect(() => {
    if (!user?.id) return;
    if (tab === 'gremios') void refreshGuilds();
    if (tab === 'mercado') void refreshMarket();
  }, [tab, user?.id]);

  const toggleSelectedCreature = (creatureId: string) => {
    setSelectedCreatureIds((prev) => {
      if (prev.includes(creatureId)) return prev.filter((id) => id !== creatureId);
      if (prev.length >= 5) return prev;
      return [...prev, creatureId];
    });
  };

  useEffect(() => {
    if (user?.id) {
      void loadSocialOverview(user.id);
    }
  }, [user?.id, loadSocialOverview]);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await searchPlayers(searchQuery);
  };

  const handleCreateGroup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user?.id || !groupName.trim()) return;
    const ok = await createGroup(groupName.trim(), user.id);
    if (ok) setGroupName('');
  };

  const handleVisit = async (friendId: string) => {
    const ok = await visitFriendSanctuary(friendId);
    if (ok) setTab('visita');
  };

  if (!user) {
    return (
      <div>
        <PhaseNotice
          title="Sistema Social y Cooperación · Requiere sesión"
          description="Inicia sesión en la sección Perfil para conectar con amigos, visitar santuarios en modo solo lectura, crear grupos cooperativos (2–4 jugadores) y recibir notificaciones persistentes desde Supabase."
        />
        <div className="panel" style={{ padding: '1.5rem', maxWidth: 640 }}>
          <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={20} /> Inicia sesión para jugar en línea
          </h2>
          <p className="panel-subtitle" style={{ marginTop: '0.5rem', marginBottom: '1rem' }}>
            Conecta tu cuenta para añadir amigos, visitar santuarios, unirte a gremios, comerciar en el mercado y formar grupos cooperativos.
          </p>
          <Link to="/perfil" className="btn-arcane" style={{ textDecoration: 'none', width: 'fit-content' }}>
            Iniciar sesión o crear cuenta
          </Link>
        </div>
      </div>
    );
  }

  const incomingRequests = friendships.filter(
    (f) => f.status === 'pendiente' && f.addressee_id === user.id
  );
  const outgoingRequests = friendships.filter(
    (f) => f.status === 'pendiente' && f.requester_id === user.id
  );
  const acceptedFriends = friendships.filter((f) => f.status === 'aceptada');

  const getFriendId = (f: { requester_id: string; addressee_id: string }) =>
    f.requester_id === user.id ? f.addressee_id : f.requester_id;

  const getRelationWithPlayer = (playerId: string) => {
    const row = friendships.find(
      (f) =>
        (f.status === 'pendiente' || f.status === 'aceptada') &&
        (f.requester_id === playerId || f.addressee_id === playerId)
    );
    if (!row) return 'none' as const;
    if (row.status === 'aceptada') return 'accepted' as const;
    return row.requester_id === user.id ? ('sent' as const) : ('received' as const);
  };

  return (
    <div>
      <PhaseNotice
        title="Fase 9.2 · Sistema Social Real y Cooperación Multijugador"
        description="Amigos, visitas de solo lectura, grupos cooperativos (2–4 jugadores), notificaciones y la mazmorra «Bóveda del Musgo Profundo» están conectados a Supabase con RPCs autoritativas, reservas atómicas de criaturas y reclamaciones individuales idempotentes."
      />

      {feedback && (
        <div
          className="panel"
          style={{
            padding: '0.75rem 1rem',
            marginBottom: '1rem',
            borderColor: feedback.ok ? 'var(--accent-emerald)' : '#d96b6b',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <span style={{ fontSize: '0.92rem' }}>{feedback.text}</span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={clearFeedback}
            aria-label="Cerrar aviso"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem',
          marginBottom: '1rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            className={`btn ${tab === 'amigos' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('amigos')}
          >
            <UserCheck size={16} /> Amigos ({acceptedFriends.length})
          </button>
          <button
            type="button"
            className={`btn ${tab === 'visita' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('visita')}
          >
            <Eye size={16} /> Visita de santuario
          </button>
          <button
            type="button"
            className={`btn ${tab === 'grupos' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('grupos')}
          >
            <Users size={16} /> Grupos y mazmorras ({invitations.length})
          </button>
          <button
            type="button"
            className={`btn ${tab === 'gremios' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('gremios')}
          >
            <Shield size={16} /> Gremios
          </button>
          <button
            type="button"
            className={`btn ${tab === 'mercado' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('mercado')}
          >
            <Store size={16} /> Mercado
          </button>
          <button
            type="button"
            className={`btn ${tab === 'notificaciones' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('notificaciones')}
          >
            <Bell size={16} /> Notificaciones {unreadCount > 0 ? `(${unreadCount})` : ''}
          </button>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          disabled={isLoading}
          onClick={() => void loadSocialOverview(user.id)}
        >
          <RefreshCw size={15} /> Actualizar
        </button>
      </div>

      {tab === 'amigos' && (
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))' }}>
          <section className="panel" style={{ padding: '1.25rem' }}>
            <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Search size={18} /> Buscar magizoologistas
            </h2>
            <p className="panel-subtitle" style={{ marginTop: '0.25rem', marginBottom: '0.85rem' }}>
              Busca por nombre de usuario público (mínimo 2 caracteres).
            </p>
            <form onSubmit={(e) => void handleSearch(e)} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <input
                type="text"
                className="input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ej. albus, iris..."
                style={{ flex: 1 }}
              />
              <button type="submit" className="btn btn-primary" disabled={isLoading}>
                Buscar
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {searchResults.map((player) => {
                const rel = player.id === user.id ? 'self' : getRelationWithPlayer(player.id);
                return (
                  <div
                    key={player.id}
                    className="panel"
                    style={{
                      padding: '0.75rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>
                        {player.display_name}{' '}
                        <span style={{ opacity: 0.7, fontWeight: 400 }}>@{player.username}</span>
                      </div>
                      <div style={{ fontSize: '0.82rem', opacity: 0.75 }}>
                        {player.sanctuary_name} · {player.discovery_count} descubrimientos
                      </div>
                    </div>

                    <div>
                      {rel === 'self' && <span className="status-pill">Tú</span>}
                      {rel === 'accepted' && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => void handleVisit(player.id)}
                        >
                          <Eye size={14} /> Visitar
                        </button>
                      )}
                      {rel === 'sent' && <span className="status-pill gold">Solicitud enviada</span>}
                      {rel === 'received' && <span className="status-pill gold">Solicitud recibida</span>}
                      {rel === 'none' && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={isLoading || !player.allow_friend_requests}
                          onClick={() => void sendFriendRequest(player.id, user.id)}
                        >
                          <UserPlus size={14} /> {player.allow_friend_requests ? 'Añadir' : 'Cerrado'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel" style={{ padding: '1.25rem' }}>
            <h2 className="panel-title">Solicitudes pendientes</h2>
            <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {incomingRequests.length === 0 && outgoingRequests.length === 0 && (
                <p style={{ opacity: 0.7, fontSize: '0.9rem' }}>No tienes solicitudes pendientes.</p>
              )}

              {incomingRequests.map((req) => (
                <div
                  key={req.id}
                  className="panel"
                  style={{ padding: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Solicitud recibida</div>
                    <div style={{ fontSize: '0.78rem', opacity: 0.7 }}>ID: {req.requester_id.slice(0, 8)}…</div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={isLoading}
                      onClick={() => void acceptFriendRequest(req.id, user.id)}
                    >
                      <Check size={14} /> Aceptar
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={isLoading}
                      onClick={() => void rejectOrCancelFriendRequest(req.id, 'rechazada', user.id)}
                    >
                      <X size={14} /> Rechazar
                    </button>
                  </div>
                </div>
              ))}

              {outgoingRequests.map((req) => (
                <div
                  key={req.id}
                  className="panel"
                  style={{ padding: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Solicitud enviada</div>
                    <div style={{ fontSize: '0.78rem', opacity: 0.7 }}>ID: {req.addressee_id.slice(0, 8)}…</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={isLoading}
                    onClick={() => void rejectOrCancelFriendRequest(req.id, 'cancelada', user.id)}
                  >
                    Cancelar
                  </button>
                </div>
              ))}
            </div>

            <h2 className="panel-title" style={{ marginTop: '1.25rem' }}>
              Lista de amigos ({acceptedFriends.length})
            </h2>
            <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {acceptedFriends.length === 0 && (
                <p style={{ opacity: 0.7, fontSize: '0.9rem' }}>
                  Aún no tienes amigos añadidos. Usa el buscador para enviar una solicitud.
                </p>
              )}

              {acceptedFriends.map((f) => {
                const friendId = getFriendId(f);
                const canInvite = activeGroup && activeGroup.leader_id === user.id;
                return (
                  <div
                    key={f.id}
                    className="panel"
                    style={{ padding: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>Amigo</div>
                      <div style={{ fontSize: '0.78rem', opacity: 0.7 }}>ID: {friendId.slice(0, 8)}…</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={isLoading}
                        onClick={() => void handleVisit(friendId)}
                      >
                        <Eye size={14} /> Visitar
                      </button>
                      {canInvite && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={isLoading}
                          onClick={() => void inviteFriendToGroup(activeGroup.id, friendId, user.id)}
                        >
                          <Users size={14} /> Invitar
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={isLoading}
                        onClick={() => void removeFriend(f.id, user.id)}
                        aria-label="Eliminar amigo"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {tab === 'visita' && (
        <section className="panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div>
              <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldCheck size={18} /> Visita de santuario (solo lectura)
              </h2>
              <p className="panel-subtitle">
                Los visitantes nunca pueden modificar criaturas, instalaciones, inventario ni progreso del propietario.
              </p>
            </div>
            {visitedSanctuary && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={clearVisitedSanctuary}
              >
                Cerrar visita
              </button>
            )}
          </div>

          {!visitedSanctuary ? (
            <p style={{ marginTop: '1rem', opacity: 0.75 }}>
              Selecciona «Visitar» junto a cualquier amigo aceptado en la pestaña Amigos. El acceso respeta la preferencia de privacidad <code>allow_sanctuary_visits</code>.
            </p>
          ) : (
            <div style={{ marginTop: '1rem', display: 'grid', gap: '1rem' }}>
              <div className="panel" style={{ padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                      {visitedSanctuary.owner.sanctuary_name}
                    </div>
                    <div style={{ fontSize: '0.88rem', opacity: 0.75 }}>
                      Propietario: {visitedSanctuary.owner.display_name} (@{visitedSanctuary.owner.username}) · {visitedSanctuary.owner.discovery_count} descubrimientos
                    </div>
                  </div>
                  <span className="status-pill gold">Solo lectura</span>
                </div>
              </div>

              <div>
                <h3 className="panel-title" style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>
                  Hábitats ({visitedSanctuary.sanctuary?.habitats?.length ?? 0})
                </h3>
                <div style={{ display: 'grid', gap: '0.6rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                  {(visitedSanctuary.sanctuary?.habitats ?? []).map((hab) => (
                    <div key={hab.id} className="panel" style={{ padding: '0.8rem' }}>
                      <div style={{ fontWeight: 600 }}>{hab.name}</div>
                      <div style={{ fontSize: '0.82rem', opacity: 0.75 }}>
                        Nivel {hab.upgradeLevel ?? 1} · {hab.residentCreatureIds?.length ?? 0}/{hab.capacity ?? 0} criaturas
                      </div>
                    </div>
                  ))}
                  {(!visitedSanctuary.sanctuary?.habitats ||
                    visitedSanctuary.sanctuary.habitats.length === 0) && (
                    <p style={{ opacity: 0.7, fontSize: '0.9rem' }}>
                      Este jugador aún no ha sincronizado hábitats.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="panel-title" style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>
                  Criaturas alojadas ({visitedSanctuary.creatures.length})
                </h3>
                <div style={{ display: 'grid', gap: '0.6rem', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
                  {visitedSanctuary.creatures.map((creature) => (
                    <div key={creature.id} className="panel" style={{ padding: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{ fontWeight: 600 }}>
                          {creature.nickname ?? creature.species_id}
                        </span>
                        {creature.is_variocolor && (
                          <span className="status-pill gold" style={{ fontSize: '0.7rem' }}>
                            <Sparkles size={11} /> Variocolor
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.8rem', opacity: 0.75, marginTop: '0.2rem' }}>
                        Especie: {creature.species_id} · Nv. {creature.level} · {creature.rarity}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {tab === 'grupos' && (
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))' }}>
          <section className="panel" style={{ padding: '1.25rem' }}>
            <h2 className="panel-title">Grupo cooperativo activo</h2>
            <p className="panel-subtitle" style={{ marginTop: '0.25rem', marginBottom: '0.85rem' }}>
              Grupos de 2 a 4 jugadores. Cada jugador solo puede pertenecer a un grupo activo y puede aportar hasta 5 criaturas.
            </p>

            {!activeGroup ? (
              <form onSubmit={(e) => void handleCreateGroup(e)} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="input"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Nombre del grupo (2–40 car.)"
                  style={{ flex: 1, minWidth: 180 }}
                />
                <button type="submit" className="btn btn-primary" disabled={isLoading || groupName.trim().length < 2}>
                  Crear grupo
                </button>
              </form>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div className="panel" style={{ padding: '0.9rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{activeGroup.name}</div>
                      <div style={{ fontSize: '0.8rem', opacity: 0.75 }}>
                        Estado: {activeGroup.status} · {activeGroup.members.length}/{activeGroup.max_members} jugadores
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={isLoading}
                      onClick={() => void leaveOrDissolveGroup(activeGroup.id, user.id)}
                    >
                      <LogOut size={14} />{' '}
                      {activeGroup.leader_id === user.id ? 'Disolver grupo' : 'Abandonar'}
                    </button>
                  </div>
                </div>

                {activeGroup.members.map((member) => (
                  <div
                    key={member.player_id}
                    className="panel"
                    style={{ padding: '0.65rem 0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      {member.role === 'lider' && <Crown size={14} color="var(--accent-gold)" />}
                      <span style={{ fontSize: '0.88rem' }}>
                        {member.player_id === user.id ? 'Tú' : `Jugador ${member.player_id.slice(0, 8)}…`}
                      </span>
                    </div>
                    <span className="status-pill" style={{ fontSize: '0.72rem' }}>
                      {member.role}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <h3 className="panel-title" style={{ marginTop: '1.25rem', fontSize: '1rem' }}>
              Invitaciones recibidas ({invitations.length})
            </h3>
            <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {invitations.length === 0 && (
                <p style={{ opacity: 0.7, fontSize: '0.88rem' }}>No tienes invitaciones pendientes.</p>
              )}
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="panel"
                  style={{ padding: '0.7rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}
                >
                  <div style={{ fontSize: '0.85rem' }}>
                    Grupo: {inv.group_id.slice(0, 8)}…
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={isLoading}
                      onClick={() => void respondInvitation(inv.id, true, user.id)}
                    >
                      <Check size={14} /> Aceptar
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={isLoading}
                      onClick={() => void respondInvitation(inv.id, false, user.id)}
                    >
                      <X size={14} /> Rechazar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel" style={{ padding: '1.25rem' }}>
            <h2 className="panel-title">Mazmorra cooperativa · Estado real en servidor</h2>
            <p className="panel-subtitle" style={{ marginTop: '0.25rem', marginBottom: '0.85rem' }}>
              Ejecución autoritativa mediante RPCs en PostgreSQL: reservas atómicas, decisiones por etapa (sin elementos ni roles fijos) y reclamaciones idempotentes.
            </p>

            {activeCoopRun ? (() => {
              const run = activeCoopRun.run;
              const dungeon = COOP_DUNGEONS_CATALOG.find((d) => d.id === run.expedition_id) ?? COOP_DUNGEONS_CATALOG[0];
              const isLeader = activeGroup?.leader_id === user.id;
              const confirmedCount = activeCoopRun.participants.filter((p) => p.is_confirmed).length;
              const myVote = activeCoopRun.current_stage_votes.find((v) => v.player_id === user.id);
              const currentStage = dungeon.stages[run.current_stage_index] ?? dungeon.stages[0];

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div className="panel" style={{ padding: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>{dungeon.name}</div>
                        <div style={{ fontSize: '0.8rem', opacity: 0.75 }}>
                          Estado: <strong>{run.status}</strong> · Confirmados: {confirmedCount} · Etapa {run.current_stage_index + 1}/{dungeon.stages.length}
                        </div>
                      </div>
                      <span className="status-pill gold">{run.status}</span>
                    </div>

                    <div style={{ marginTop: '0.6rem', display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {activeCoopRun.participants.map((p) => (
                        <span key={p.player_id} className="status-pill" style={{ fontSize: '0.72rem' }}>
                          {p.player_id === user.id ? 'Tú' : p.player_id.slice(0, 6)} · {p.creature_ids.length}/5 · {p.is_confirmed ? 'Listo' : 'Pendiente'}
                        </span>
                      ))}
                    </div>
                  </div>

                  {run.status === 'preparando' && (
                    <div className="panel" style={{ padding: '0.9rem' }}>
                      <div style={{ fontWeight: 600, marginBottom: '0.4rem' }}>
                        Selecciona tus criaturas (1–5) para reservar
                      </div>
                      <p style={{ fontSize: '0.78rem', opacity: 0.75, marginBottom: '0.6rem' }}>
                        Solo se aceptan criaturas de tu propiedad ya sincronizadas en Supabase y en estado disponible.
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem' }}>
                        {localCreatures.map((c) => {
                          const selected = selectedCreatureIds.includes(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              className={`btn ${selected ? 'btn-primary' : 'btn-secondary'}`}
                              style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}
                              onClick={() => toggleSelectedCreature(c.id)}
                            >
                              {c.nickname ?? c.speciesName} {c.isVariocolor ? '★' : ''}
                            </button>
                          );
                        })}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={isLoading || selectedCreatureIds.length < 1}
                          onClick={() => void commitCoopCreatures(run.id, selectedCreatureIds, true, user.id)}
                        >
                          Confirmar ({selectedCreatureIds.length}/5)
                        </button>
                        {isLeader && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={isLoading || confirmedCount < 2}
                            onClick={() => void startCoopRun(run.id, user.id)}
                          >
                            Iniciar mazmorra ({confirmedCount}/2+)
                          </button>
                        )}
                        {isLeader && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={isLoading}
                            onClick={() => void cancelCoopRun(run.id, user.id)}
                          >
                            Cancelar
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {run.status === 'en_curso' && currentStage && (
                    <div className="panel" style={{ padding: '0.9rem' }}>
                      <div style={{ fontWeight: 700 }}>
                        Etapa {currentStage.order}: {currentStage.name}
                      </div>
                      <p style={{ fontSize: '0.84rem', opacity: 0.82, margin: '0.35rem 0 0.7rem' }}>
                        {currentStage.narrative}
                      </p>
                      <div style={{ fontSize: '0.78rem', opacity: 0.75, marginBottom: '0.6rem' }}>
                        Votos recibidos: {activeCoopRun.current_stage_votes.length}/{confirmedCount}
                        {myVote ? ` · Tu voto: ${myVote.option_id}` : ''}
                      </div>
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        {currentStage.options.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`btn ${myVote?.option_id === opt.id ? 'btn-primary' : 'btn-secondary'}`}
                            disabled={isLoading}
                            style={{ textAlign: 'left', justifyContent: 'flex-start', padding: '0.65rem 0.8rem' }}
                            onClick={() => void submitDungeonDecision(run.id, run.current_stage_index, opt.id, user.id)}
                          >
                            <div>
                              <div style={{ fontWeight: 600 }}>{opt.label}</div>
                              <div style={{ fontSize: '0.76rem', opacity: 0.8 }}>{opt.description}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                      {isLeader && (
                        <div style={{ marginTop: '0.65rem' }}>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={isLoading}
                            onClick={() => void cancelCoopRun(run.id, user.id)}
                          >
                            Cancelar y liberar criaturas
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {run.stage_decisions.length > 0 && (
                    <div className="panel" style={{ padding: '0.85rem' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.45rem' }}>
                        Etapas resueltas por el servidor
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        {run.stage_decisions.map((d) => (
                          <div key={d.stageIndex} style={{ fontSize: '0.8rem', opacity: 0.85 }}>
                            Etapa {d.stageIndex + 1} ({d.stageName}): <strong>{d.outcome}</strong> · Puntuación {d.score}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Chat contextual exclusivo de la expedición cooperativa (§14.4) */}
                  <div className="panel" style={{ padding: '0.85rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                      <strong style={{ fontSize: '0.9rem' }}>Chat de la expedición</strong>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
                        onClick={() => void refreshCoopChat(run.id)}
                      >
                        Refrescar
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: 150, overflowY: 'auto', marginBottom: '0.5rem' }}>
                      {coopChatMessages.length === 0 && (
                        <span style={{ fontSize: '0.78rem', opacity: 0.65 }}>Sin mensajes todavía.</span>
                      )}
                      {coopChatMessages.map((msg) => (
                        <div key={msg.id} style={{ fontSize: '0.8rem' }}>
                          <strong>{msg.sender_id === user.id ? 'Tú' : msg.sender_id.slice(0, 6)}:</strong> {msg.body}
                        </div>
                      ))}
                    </div>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const res = await sendCoopRunMessage(run.id, user.id, coopChatDraft);
                        if (res.ok) {
                          setCoopChatDraft('');
                          await refreshCoopChat(run.id);
                        }
                      }}
                      style={{ display: 'flex', gap: '0.4rem' }}
                    >
                      <input
                        type="text"
                        className="input"
                        value={coopChatDraft}
                        onChange={(e) => setCoopChatDraft(e.target.value)}
                        placeholder="Coordinar decisión..."
                        style={{ flex: 1 }}
                      />
                      <button type="submit" className="btn btn-primary">
                        Enviar
                      </button>
                    </form>
                  </div>

                  {run.status === 'completada' && (
                    <div className="panel" style={{ padding: '0.9rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>Mazmorra completada</div>
                        <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>
                          Resultado: {run.shared_results.overallOutcome ?? 'completada'} · Éxitos completos: {run.shared_results.fullSuccessStages ?? 0}/3
                        </div>
                      </div>
                      {(() => {
                        const expectedKey = `coop:${run.id}:${user.id}`;
                        const expectedMatKeys = [
                          `${expectedKey}:mat-musgo-runico`,
                          `${expectedKey}:mat-fragmento-pizarra`,
                        ];
                        const hasAllLocal =
                          grantedRewardKeys.includes(expectedKey) &&
                          expectedMatKeys.every((k) => grantedRewardKeys.includes(k));
                        if (activeCoopRun.caller_claimed && hasAllLocal) {
                          return <span className="status-pill gold">Recompensa reclamada</span>;
                        }
                        if (activeCoopRun.caller_claimed && !hasAllLocal) {
                          return (
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={isLoading}
                              onClick={() => void claimCoopReward(run.id, user.id)}
                            >
                              Recuperar recompensa local
                            </button>
                          );
                        }
                        return (
                          <button
                            type="button"
                            className="btn btn-primary"
                            disabled={isLoading}
                            onClick={() => void claimCoopReward(run.id, user.id)}
                          >
                            Reclamar recompensa individual
                          </button>
                        );
                      })()}
                    </div>
                  )}
                </div>
              );
            })() : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {COOP_DUNGEONS_CATALOG.map((dung) => (
                  <div key={dung.id} className="panel" style={{ padding: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <div style={{ fontWeight: 700 }}>{dung.name}</div>
                      <span className="status-pill gold">
                        {dung.minPlayers}–{dung.maxPlayers} jug. · {dung.stages.length} etapas
                      </span>
                    </div>
                    <p style={{ fontSize: '0.84rem', opacity: 0.8, marginTop: '0.35rem' }}>
                      {dung.description}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.6rem' }}>
                      <span style={{ fontSize: '0.78rem', opacity: 0.7 }}>
                        Máx. {dung.maxCreaturesPerPlayer} criaturas por jugador · Sin elementos ni roles fijos.
                      </span>
                      {activeGroup && activeGroup.leader_id === user.id && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={isLoading}
                          onClick={() => void createCoopDungeonRun(activeGroup.id, dung.id, true, user.id)}
                        >
                          Preparar mazmorra
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'gremios' && (
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))' }}>
          <section className="panel" style={{ padding: '1.25rem' }}>
            <h2 className="panel-title">Crear gremio (máx. 30 jugadores)</h2>
            <p className="panel-subtitle" style={{ marginTop: '0.25rem', marginBottom: '0.85rem' }}>
              Rangos: líder, oficial, veterano y miembro. Sin guerras ni clasificaciones competitivas obligatorias (§14.3).
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await createGuildRpc(guildName, guildDesc);
                if (!res.ok) {
                  setGuildNote(res.error ?? 'No se pudo crear el gremio.');
                  return;
                }
                setGuildName('');
                setGuildDesc('');
                setGuildNote('Gremio creado en Supabase correctamente.');
                await refreshGuilds();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}
            >
              <input
                type="text"
                className="input"
                value={guildName}
                onChange={(e) => setGuildName(e.target.value)}
                placeholder="Nombre del gremio (3–40 caracteres)"
              />
              <input
                type="text"
                className="input"
                value={guildDesc}
                onChange={(e) => setGuildDesc(e.target.value)}
                placeholder="Descripción breve (opcional)"
              />
              <button type="submit" className="btn btn-primary" disabled={guildName.trim().length < 3}>
                Crear gremio
              </button>
            </form>
            {guildNote && <p style={{ fontSize: '0.84rem', marginTop: '0.6rem', opacity: 0.85 }}>{guildNote}</p>}
          </section>

          <section className="panel" style={{ padding: '1.25rem' }}>
            <h2 className="panel-title">Gremios registrados ({guilds.length})</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.75rem' }}>
              {guilds.length === 0 && (
                <p style={{ opacity: 0.7, fontSize: '0.9rem' }}>Todavía no hay gremios creados.</p>
              )}
              {guilds.map((g) => (
                <div
                  key={g.id}
                  className="panel"
                  style={{ padding: '0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{g.name}</div>
                    <div style={{ fontSize: '0.8rem', opacity: 0.75 }}>
                      Nv. {g.level} · Máx. {g.max_members} miembros {g.description ? `· ${g.description}` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setActiveGuildChatId(g.id)}
                    >
                      Chat
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={async () => {
                        const res = await joinGuildRpc(g.id);
                        setGuildNote(res.ok ? `Te uniste a «${g.name}».` : (res.error ?? 'No se pudo unir.'));
                        if (res.ok) setActiveGuildChatId(g.id);
                        await refreshGuilds();
                      }}
                    >
                      Unirse
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {activeGuildChatId && (
              <div className="panel" style={{ padding: '0.85rem', marginTop: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                  <strong style={{ fontSize: '0.9rem' }}>Chat del gremio (solo miembros)</strong>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
                    onClick={() => void refreshGuildChat(activeGuildChatId)}
                  >
                    Refrescar
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: 150, overflowY: 'auto', marginBottom: '0.5rem' }}>
                  {guildChatMessages.length === 0 && (
                    <span style={{ fontSize: '0.78rem', opacity: 0.65 }}>Sin mensajes o acceso restringido a miembros.</span>
                  )}
                  {guildChatMessages.map((msg) => (
                    <div key={msg.id} style={{ fontSize: '0.8rem' }}>
                      <strong>{msg.sender_id === user.id ? 'Tú' : msg.sender_id.slice(0, 6)}:</strong> {msg.body}
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await sendGuildMessage(activeGuildChatId, user.id, guildChatDraft);
                    if (res.ok) {
                      setGuildChatDraft('');
                      await refreshGuildChat(activeGuildChatId);
                    } else {
                      setGuildNote(res.error ?? 'No se pudo enviar el mensaje.');
                    }
                  }}
                  style={{ display: 'flex', gap: '0.4rem' }}
                >
                  <input
                    type="text"
                    className="input"
                    value={guildChatDraft}
                    onChange={(e) => setGuildChatDraft(e.target.value)}
                    placeholder="Mensaje para el gremio..."
                    style={{ flex: 1 }}
                  />
                  <button type="submit" className="btn btn-primary">
                    Enviar
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'mercado' && (
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))' }}>
          <section className="panel" style={{ padding: '1.25rem' }}>
            <h2 className="panel-title">Publicar en Mercado Público</h2>
            <p className="panel-subtitle" style={{ marginTop: '0.25rem', marginBottom: '0.85rem' }}>
              Comisión 5% en materiales (importe neto visible). Objetos exclusivos y huevos no son intercambiables (§11).
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await createMarketListingRpc({
                  itemId: listingItemId,
                  category: 'material',
                  quality: 'normal',
                  quantity: Math.max(1, listingQty),
                  unitPrice: Math.max(1, listingPrice),
                });
                if (!res.ok) {
                  setMarketNote(res.error ?? 'No se pudo publicar.');
                  return;
                }
                setMarketNote('Publicación creada en Supabase.');
                await refreshMarket();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}
            >
              <select
                className="input"
                value={listingItemId}
                onChange={(e) => setListingItemId(e.target.value)}
              >
                <option value="mat-musgo-runico">Musgo rúnico</option>
                <option value="mat-corteza-plateada">Corteza plateada</option>
                <option value="mat-fragmento-pizarra">Fragmento de pizarra</option>
                <option value="mat-esencia-suave">Esencia suave</option>
              </select>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="number"
                  min={1}
                  className="input"
                  value={listingQty}
                  onChange={(e) => setListingQty(Number(e.target.value))}
                  placeholder="Cantidad"
                  style={{ flex: 1 }}
                />
                <input
                  type="number"
                  min={1}
                  className="input"
                  value={listingPrice}
                  onChange={(e) => setListingPrice(Number(e.target.value))}
                  placeholder="Precio/u"
                  style={{ flex: 1 }}
                />
              </div>
              <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>
                Neto estimado por unidad (tras 5% comisión): <strong>{Math.floor(Math.max(0, listingPrice) * 0.95)} monedas</strong>
              </div>
              <button type="submit" className="btn btn-primary">
                Publicar oferta
              </button>
            </form>
            {marketNote && <p style={{ fontSize: '0.84rem', marginTop: '0.6rem', opacity: 0.85 }}>{marketNote}</p>}
          </section>

          <section className="panel" style={{ padding: '1.25rem' }}>
            <h2 className="panel-title">Publicaciones activas ({listings.length})</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.75rem' }}>
              {listings.length === 0 && (
                <p style={{ opacity: 0.7, fontSize: '0.9rem' }}>No hay publicaciones activas en este momento.</p>
              )}
              {listings.map((row) => {
                const def = getItemDefinitionById(row.item_id);
                return (
                  <div key={row.id} className="panel" style={{ padding: '0.8rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <strong>{def?.name ?? row.item_id} ×{row.quantity}</strong>
                      <span className="status-pill gold">{row.unit_price} monedas/u</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', opacity: 0.75, marginTop: '0.2rem' }}>
                      Calidad: {row.quality} · Comisión: {Math.round(Number(row.commission_rate) * 100)}% · Neto vendedor: {Math.floor(row.unit_price * (1 - Number(row.commission_rate)))}/u
                    </div>
                    {row.seller_id === user.id ? (
                      <div style={{ marginTop: '0.5rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={async () => {
                            const res = await cancelMarketListingRpc(row.id);
                            setMarketNote(
                              res.ok
                                ? 'Publicación retirada del mercado.'
                                : (res.error ?? 'No se pudo retirar la publicación.')
                            );
                            await refreshMarket();
                          }}
                        >
                          Retirar publicación
                        </button>
                      </div>
                    ) : (
                      <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={async () => {
                            const inv = useInventoryStore.getState();
                            const availCurrency = inv.currency ?? 0;
                            if (availCurrency < row.unit_price) {
                              setMarketNote(`Moneda insuficiente (${availCurrency}/${row.unit_price}).`);
                              return;
                            }
                            const res = await buyMarketListingRpc(row.id, 1);
                            if (!res.ok || !res.data) {
                              setMarketNote(res.error ?? 'No se pudo comprar.');
                              return;
                            }
                            await inv.adjustCurrency(-res.data.total_price);
                            await inv.grantStackReward(
                              res.data.item_id,
                              res.data.quantity,
                              'Compra en Mercado Público',
                              `market:${res.data.purchase_id}`
                            );
                            setMarketNote(
                              `Comprado ×${res.data.quantity} ${def?.name ?? res.data.item_id} por ${res.data.total_price} monedas.`
                            );
                            await refreshMarket();
                          }}
                        >
                          Comprar 1 ({row.unit_price} monedas)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {tab === 'notificaciones' && (
        <section className="panel" style={{ padding: '1.25rem' }}>
          <h2 className="panel-title">Notificaciones internas ({notifications.length})</h2>
          <p className="panel-subtitle" style={{ marginTop: '0.25rem', marginBottom: '0.85rem' }}>
            Eventos persistidos en la tabla <code>notifications</code> con RLS estricto por usuario.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {notifications.length === 0 && (
              <p style={{ opacity: 0.7, fontSize: '0.9rem' }}>No tienes notificaciones registradas.</p>
            )}
            {notifications.map((notif) => (
              <div
                key={notif.id}
                className="panel"
                style={{
                  padding: '0.85rem',
                  borderColor: notif.isRead ? undefined : 'var(--accent-gold)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {notif.title}{' '}
                    {!notif.isRead && (
                      <span className="status-pill gold" style={{ marginLeft: '0.35rem', fontSize: '0.7rem' }}>
                        Nueva
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.86rem', opacity: 0.85, marginTop: '0.2rem' }}>
                    {notif.message}
                  </div>
                  <div style={{ fontSize: '0.74rem', opacity: 0.6, marginTop: '0.25rem' }}>
                    {new Date(notif.createdAt).toLocaleString('es-ES')}
                  </div>
                </div>
                {!notif.isRead && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void markNotificationAsRead(notif.id)}
                  >
                    <Check size={14} /> Marcar leída
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
