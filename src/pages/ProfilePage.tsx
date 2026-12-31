import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Clock3,
  CloudOff,
  Database,
  LogOut,
  ShieldCheck,
  UploadCloud,
  UserRound,
} from 'lucide-react';
import { PhaseNotice } from '@/components/ui/PhaseNotice';
import { getBackendEnvConfig } from '@/core/backend/supabaseConfig';
import { COOP_DUNGEONS_CATALOG } from '@/data/social/coopDungeonsCatalog';
import {
  EVENT_TITLES_CATALOG,
  PLAYER_SPECIALIZATIONS_CATALOG,
} from '@/data/player/titlesAndSpecializations';
import {
  buildLocalMigrationSnapshot,
  summarizeMigrationSnapshot,
} from '@/engines/social';
import { useAuthStore } from '@/state/useAuthStore';
import { useGameStore } from '@/state/useGameStore';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { useInventoryStore } from '@/state/useInventoryStore';
import { useIncubationStore } from '@/state/useIncubationStore';
import { useExplorationStore } from '@/state/useExplorationStore';
import { useIdleStore } from '@/state/useIdleStore';
import { useExpeditionsStore } from '@/state/useExpeditionsStore';

export function ProfilePage() {
  const profile = useGameStore((state) => state.profile);
  const isHydrated = useGameStore((state) => state.isHydrated);
  const updateProfileNames = useGameStore((state) => state.updateProfileNames);
  const setActiveTitle = useGameStore((state) => state.setActiveTitle);
  const setActiveSpecialization = useGameStore((state) => state.setActiveSpecialization);

  const user = useAuthStore((state) => state.user);
  const cloudProfile = useAuthStore((state) => state.cloudProfile);
  const serverTimeIso = useAuthStore((state) => state.serverTimeIso);
  const hasRemoteSave = useAuthStore((state) => state.hasRemoteSave);
  const remoteLatestUpdatedAt = useAuthStore((state) => state.remoteLatestUpdatedAt);
  const cloudRestorePreview = useAuthStore((state) => state.cloudRestorePreview);
  const lastSyncedAt = useAuthStore((state) => state.lastSyncedAt);
  const authLoading = useAuthStore((state) => state.isLoading);
  const statusMessage = useAuthStore((state) => state.statusMessage);
  const signUp = useAuthStore((state) => state.signUp);
  const signIn = useAuthStore((state) => state.signIn);
  const signOut = useAuthStore((state) => state.signOut);
  const requestPasswordReset = useAuthStore((state) => state.requestPasswordReset);
  const refreshServerTime = useAuthStore((state) => state.refreshServerTime);
  const saveCloudProfile = useAuthStore((state) => state.saveCloudProfile);
  const syncLocalToCloud = useAuthStore((state) => state.syncLocalToCloud);
  const previewCloudSave = useAuthStore((state) => state.previewCloudSave);
  const restoreCloudToLocal = useAuthStore((state) => state.restoreCloudToLocal);

  const creaturesState = useCreaturesStore((state) => ({
    collection: state.collection,
    bestiary: state.bestiary,
  }));
  const inventoryState = useInventoryStore();
  const incubationState = useIncubationStore();
  const explorationState = useExplorationStore();
  const idleState = useIdleStore();
  const expeditionsState = useExpeditionsStore();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [sanctuaryName, setSanctuaryName] = useState(profile.sanctuaryName);
  const [savedFeedback, setSavedFeedback] = useState<'idle' | 'saved' | 'error'>('idle');
  const [migrationNote, setMigrationNote] = useState<string | null>(null);

  const [authTab, setAuthTab] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const backendConfig = getBackendEnvConfig();

  useEffect(() => {
    setDisplayName(cloudProfile?.display_name ?? profile.displayName);
    setSanctuaryName(cloudProfile?.sanctuary_name ?? profile.sanctuaryName);
  }, [isHydrated, cloudProfile, profile.displayName, profile.sanctuaryName]);

  const handleSaveIdentity = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ok = await updateProfileNames(displayName, sanctuaryName);
    if (user) {
      await saveCloudProfile(displayName, sanctuaryName);
    }
    setSavedFeedback(ok ? 'saved' : 'error');
    window.setTimeout(() => setSavedFeedback('idle'), 2600);
  };

  const handleAuthSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (authTab === 'login') {
      await signIn(email.trim(), password);
    } else if (authTab === 'register') {
      await signUp(email.trim(), password, displayName.trim());
    } else {
      await requestPasswordReset(email.trim());
    }
  };

  const handlePreviewMigration = () => {
    const snapshot = buildLocalMigrationSnapshot({
      sourceOwnerId: user?.id ?? profile.ownerId,
      creatures: creaturesState,
      sanctuary: null,
      inventory: inventoryState,
      exploration: explorationState,
      idle: idleState,
      incubation: incubationState,
      expeditions: expeditionsState,
    });
    const summary = summarizeMigrationSnapshot(snapshot);
    setMigrationNote(
      `Vista previa (no se ha sobrescrito nada): ${summary.totalCreatures} criaturas (${summary.variocolorCount} variocolor), ${summary.eggsCount} huevos, ${summary.equipmentCount} equipables, ${summary.materialStacksCount} pilas de materiales, ${summary.discoveredZonesCount} zonas. ${summary.containsDemoIds ? 'Incluye datos demo.' : 'Solo datos propios.'}`
    );
  };

  return (
    <div>
      <PhaseNotice
        title={
          user
            ? 'Sesión real conectada a Supabase'
            : backendConfig.isConfigured
              ? 'Fase 9.1 — Supabase conectado y listo para iniciar sesión'
              : 'Supabase no configurado en .env.local'
        }
        description={
          user
            ? `Autenticado como ${user.email}. Las consultas de perfil, criaturas y módulos están protegidas por RLS en PostgreSQL y la autoridad temporal usa la RPC get_server_time().`
            : 'Inicia sesión o regístrate con tu correo para guardar y sincronizar tu partida en el proyecto real MAGIZOOLOGIST de Supabase.'
        }
      />

      {statusMessage && (
        <div className={statusMessage.ok ? 'feedback-banner' : 'feedback-banner error'}>
          {statusMessage.text}
        </div>
      )}

      <div className="card-grid">
        {/* Cuenta real de Supabase Auth */}
        <article className="arcane-card" style={{ borderColor: user ? 'var(--accent-teal)' : 'var(--border-gold)' }}>
          <div className="arcane-card-top">
            <span className="arcane-card-title">
              {user ? 'Cuenta Conectada (Supabase Auth)' : 'Acceso a tu Cuenta'}
            </span>
            {user ? (
              <ShieldCheck size={17} color="var(--accent-teal)" />
            ) : (
              <CloudOff size={17} color="var(--accent-gold)" />
            )}
          </div>

          {user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p className="arcane-card-text">
                Email: <strong>{user.email}</strong>
              </p>
              <p className="arcane-card-text">
                Usuario único: <code>{cloudProfile?.username ?? 'Pendiente'}</code>
              </p>
              <p className="arcane-card-text">
                Hora servidor (RPC):{' '}
                <strong>
                  {serverTimeIso ? new Date(serverTimeIso).toLocaleString('es-ES') : 'Sin consultar'}
                </strong>
              </p>
              <p className="arcane-card-text" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Partida remota: {hasRemoteSave ? 'Sí existe' : 'Sin guardar aún'}
                {lastSyncedAt ? ` · Última sincronización: ${new Date(lastSyncedAt).toLocaleTimeString('es-ES')}` : ''}
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                <button
                  type="button"
                  className="btn-ghost-arcane"
                  style={{ padding: '7px 12px', fontSize: 12.5 }}
                  onClick={() => void refreshServerTime()}
                >
                  <Clock3 size={14} /> Consultar hora servidor
                </button>
                <button
                  type="button"
                  className="btn-ghost-arcane"
                  style={{ padding: '7px 12px', fontSize: 12.5 }}
                  onClick={() => void signOut()}
                >
                  <LogOut size={14} /> Cerrar sesión
                </button>
              </div>
            </div>
          ) : (
            <form className="profile-form" onSubmit={(e) => void handleAuthSubmit(e)}>
              <div className="method-pill-row" style={{ marginBottom: 4 }}>
                <button
                  type="button"
                  className={authTab === 'login' ? 'method-pill active' : 'method-pill'}
                  onClick={() => setAuthTab('login')}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  className={authTab === 'register' ? 'method-pill active' : 'method-pill'}
                  onClick={() => setAuthTab('register')}
                >
                  Registrarse
                </button>
                <button
                  type="button"
                  className={authTab === 'reset' ? 'method-pill active' : 'method-pill'}
                  onClick={() => setAuthTab('reset')}
                >
                  Recuperar
                </button>
              </div>

              <div className="field-group">
                <label htmlFor="auth-email" className="field-label">
                  Correo electrónico
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  className="field-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              {authTab !== 'reset' && (
                <div className="field-group">
                  <label htmlFor="auth-password" className="field-label">
                    Contraseña
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    className="field-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              )}

              <button type="submit" className="btn-arcane" disabled={authLoading}>
                {authLoading
                  ? 'Procesando...'
                  : authTab === 'login'
                    ? 'Entrar'
                    : authTab === 'register'
                      ? 'Crear cuenta'
                      : 'Enviar recuperación'}
              </button>
            </form>
          )}
        </article>

        {/* Identidad del jugador (local + sincronizada si hay sesión) */}
        <article className="arcane-card">
          <div className="arcane-card-top">
            <span className="arcane-card-title">Identidad del Magizoologista</span>
            <UserRound size={16} color="var(--accent-gold)" />
          </div>

          <form className="profile-form" onSubmit={(e) => void handleSaveIdentity(e)}>
            <div className="field-group">
              <label htmlFor="displayName" className="field-label">
                Nombre del jugador
              </label>
              <input
                id="displayName"
                className="field-input"
                type="text"
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label htmlFor="sanctuaryName" className="field-label">
                Nombre del santuario
              </label>
              <input
                id="sanctuaryName"
                className="field-input"
                type="text"
                maxLength={48}
                value={sanctuaryName}
                onChange={(e) => setSanctuaryName(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button type="submit" className="btn-arcane">
                {user ? 'Guardar y sincronizar perfil' : 'Guardar identidad local'}
              </button>
              {savedFeedback === 'saved' && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, color: 'var(--accent-teal)' }}>
                  <Check size={15} /> Guardado
                </span>
              )}
            </div>
          </form>
        </article>
      </div>

      {/* Sincronización y migración segura local -> nube */}
      <article className="arcane-card" style={{ marginBottom: 22, borderColor: 'var(--border-gold)' }}>
        <div className="arcane-card-top">
          <span className="arcane-card-title">Sincronización y Migración Local → Supabase</span>
          <UploadCloud size={17} color="var(--accent-teal)" />
        </div>
        <p className="arcane-card-text">
          Nunca se sobrescribe una partida remota automáticamente. Primero previsualiza tu partida local y luego confirma la subida si deseas sincronizarla en tu cuenta.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
          <button type="button" className="btn-ghost-arcane" onClick={handlePreviewMigration}>
            <Database size={15} /> Previsualizar partida local
          </button>
          {user && (
            <>
              <button
                type="button"
                className="btn-arcane"
                disabled={authLoading}
                onClick={() => void syncLocalToCloud(Boolean(hasRemoteSave))}
              >
                <UploadCloud size={15} />
                {hasRemoteSave ? 'Confirmar subida y sobrescribir nube' : 'Subir partida local a mi cuenta'}
              </button>
              <button
                type="button"
                className="btn-ghost-arcane"
                disabled={authLoading}
                onClick={() => void previewCloudSave()}
              >
                <Database size={15} /> Previsualizar nube
              </button>
            </>
          )}
        </div>
        {cloudRestorePreview && (
          <div className="detail-item-box" style={{ marginTop: 12, borderColor: 'var(--accent-teal)' }}>
            <strong>Vista previa de partida remota (Supabase)</strong>
            <span>
              {cloudRestorePreview.creatures.length} criaturas · {cloudRestorePreview.moduleKeysPresent.length} módulos ({cloudRestorePreview.moduleKeysPresent.join(', ')})
              {remoteLatestUpdatedAt ? ` · Último guardado: ${new Date(remoteLatestUpdatedAt).toLocaleString('es-ES')}` : ''}
            </span>
            <div style={{ marginTop: 8 }}>
              <button
                type="button"
                className="btn-arcane"
                disabled={authLoading}
                onClick={() => void restoreCloudToLocal(true)}
              >
                Confirmar restauración y sobrescribir local
              </button>
            </div>
          </div>
        )}
        {migrationNote && (
          <div className="feedback-banner" style={{ marginTop: 10, marginBottom: 0 }}>
            {migrationNote}
          </div>
        )}
      </article>

      {/* Títulos (máx. 1 equipado) y Especializaciones opcionales (§12.2 y §12.5) */}
      <div className="section-heading-row" style={{ marginTop: 24 }}>
        <h2 className="section-heading">Títulos y Especializaciones</h2>
        <span className="section-caption">
          Máximo 1 título equipado simultáneamente · moneda disponible: {inventoryState.currency ?? 0}
        </span>
      </div>

      <div className="card-grid" style={{ marginBottom: 20 }}>
        <article className="arcane-card">
          <div className="arcane-card-top">
            <span className="arcane-card-title">Títulos de eventos</span>
            <span className="badge-phase gold">1 máx. equipado</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {EVENT_TITLES_CATALOG.map((t) => {
              const isActive = profile.activeTitleId === t.id;
              return (
                <div
                  key={t.id}
                  className="detail-item-box"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                >
                  <div>
                    <strong>{t.name}</strong>
                    <span>{t.bonusLabel} · {t.eventOriginLabel}</span>
                  </div>
                  <button
                    type="button"
                    className={isActive ? 'btn-ghost-arcane' : 'btn-arcane'}
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    onClick={() => void setActiveTitle(isActive ? null : t.id)}
                  >
                    {isActive ? 'Equipado' : 'Equipar'}
                  </button>
                </div>
              );
            })}
          </div>
        </article>

        <article className="arcane-card">
          <div className="arcane-card-top">
            <span className="arcane-card-title">Especialización departamental</span>
            <span className="badge-phase">Opcional</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {PLAYER_SPECIALIZATIONS_CATALOG.map((spec) => {
              const isActive = profile.activeSpecializationId === spec.id;
              const switchingPaid = Boolean(profile.activeSpecializationId && !isActive);
              return (
                <div
                  key={spec.id}
                  className="detail-item-box"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                >
                  <div>
                    <strong>{spec.name}</strong>
                    <span>{spec.bonusSummary}</span>
                  </div>
                  <button
                    type="button"
                    className={isActive ? 'btn-ghost-arcane' : 'btn-arcane'}
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    disabled={isActive}
                    onClick={async () => {
                      if (switchingPaid) {
                        const paid = await inventoryState.adjustCurrency(-spec.resetCurrencyCost);
                        if (!paid) return;
                      }
                      await setActiveSpecialization(spec.id);
                    }}
                  >
                    {isActive ? 'Activa' : switchingPaid ? `Cambiar (${spec.resetCurrencyCost})` : 'Elegir'}
                  </button>
                </div>
              );
            })}
          </div>
        </article>
      </div>

      {/* Mazmorra cooperativa definida */}
      <div className="section-heading-row">
        <h2 className="section-heading">Primera Mazmorra Cooperativa Definida</h2>
        <span className="section-caption">
          Catálogo listo para futuras sesiones multijugador en vivo
        </span>
      </div>

      <div className="card-grid">
        {COOP_DUNGEONS_CATALOG.map((dungeon) => (
          <article key={dungeon.id} className="arcane-card">
            <div className="arcane-card-top">
              <span className="arcane-card-title">{dungeon.name}</span>
              <span className="badge-phase gold">
                {dungeon.minPlayers}–{dungeon.maxPlayers} jugadores · {dungeon.stages.length} etapas
              </span>
            </div>
            <p className="arcane-card-text">{dungeon.description}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
