import { useEffect, useState } from 'react';
import { CheckCircle2, Clock3, FastForward, Play, Sparkles } from 'lucide-react';
import { PhaseNotice } from '@/components/ui/PhaseNotice';
import { LanternIdleIcon, RuneEggIcon } from '@/components/icons/MagizoologistIcons';
import {
  GAME_DEPARTMENTS,
  type IdleActivityDefinition,
  type IdleQueueDepartmentId,
} from '@/core/types';
import { getActivitiesByDepartment } from '@/data/idle/activitiesCatalog';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { useGameStore } from '@/state/useGameStore';
import { useIdleStore } from '@/state/useIdleStore';
import { ActivityLaunchModal } from '@/components/idle/ActivityLaunchModal';

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function ActivitiesPage() {
  const ownerId = useGameStore((state) => state.profile.ownerId);
  const collection = useCreaturesStore((state) => state.collection);

  const queues = useIdleStore((state) => state.queues);
  const ledger = useIdleStore((state) => state.ledger);
  const history = useIdleStore((state) => state.history);
  const offlineCapHours = useIdleStore((state) => state.offlineCapHours);
  const lastOfflineSummary = useIdleStore((state) => state.lastOfflineSummary);
  const lastFeedback = useIdleStore((state) => state.lastFeedback);

  const tickProgress = useIdleStore((state) => state.tickProgress);
  const simulateOfflineTime = useIdleStore((state) => state.simulateOfflineTime);
  const startActivity = useIdleStore((state) => state.startActivity);
  const claimRewards = useIdleStore((state) => state.claimRewards);

  const [launchingActivity, setLaunchingActivity] =
    useState<IdleActivityDefinition | null>(null);

  // Actualización visual suave cada segundo (la verdad siempre viene del motor y marcas de tiempo)
  useEffect(() => {
    const timer = window.setInterval(() => {
      void tickProgress();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [tickProgress]);

  const activeCount = Object.values(queues).filter(
    (q) => q.activeSlot?.status === 'en_curso'
  ).length;
  const pendingClaimCount = Object.values(queues).filter(
    (q) =>
      q.activeSlot?.status === 'recompensas_pendientes' ||
      q.activeSlot?.status === 'completada'
  ).length;

  const ledgerItems = Object.entries(ledger.itemsByLabel);

  return (
    <div>
      <PhaseNotice
        title="Fase 5 activa — Motor Idle y Departamentos Independientes"
        description={`Los 7 departamentos convencionales permiten actividades simultáneas con límite inicial offline de ${offlineCapHours} h. INCUBATION permanece completamente independiente de las colas Idle. Las criaturas alojadas en el santuario pueden trabajar si no están reservadas.`}
      />

      {lastFeedback && (
        <div className={lastFeedback.ok ? 'feedback-banner' : 'feedback-banner error'}>
          {lastFeedback.message}
        </div>
      )}

      {/* Barra de resumen y simulación offline */}
      <div className="idle-toolbar">
        <span className="status-pill gold">En curso: {activeCount}</span>
        <span className="status-pill">Pendientes de reclamar: {pendingClaimCount}</span>
        <span className="status-pill">
          <Clock3 size={13} />
          Tope offline: {offlineCapHours} h
        </span>
        <span className="status-pill">XP jugador (prov.): {ledger.playerXp}</span>
        <span className="status-pill">Conocimiento (prov.): {ledger.knowledgePoints}</span>

        <button
          type="button"
          className="btn-ghost-arcane"
          style={{ marginLeft: 'auto', padding: '7px 12px', fontSize: 12.5 }}
          onClick={() => void simulateOfflineTime(30)}
        >
          <FastForward size={14} />
          Simular +30 s offline
        </button>
        <button
          type="button"
          className="btn-ghost-arcane"
          style={{ padding: '7px 12px', fontSize: 12.5 }}
          onClick={() => void simulateOfflineTime(12 * 3600)}
        >
          <FastForward size={14} />
          Simular +12 h (tope 8 h)
        </button>
      </div>

      {lastOfflineSummary && (
        <div className="detail-item-box" style={{ marginBottom: 18, borderColor: 'var(--border-teal)' }}>
          <strong>Último cálculo offline</strong>
          <span>
            Transcurrido: {formatSeconds(lastOfflineSummary.elapsedSeconds)} · Contabilizado:{' '}
            {formatSeconds(lastOfflineSummary.effectiveSeconds)}
            {lastOfflineSummary.wasCappedAtEightHours
              ? ` (limitado a ${lastOfflineSummary.capHours} h)`
              : ''}{' '}
            · Progresaron: {lastOfflineSummary.progressedCount} · Completadas:{' '}
            {lastOfflineSummary.completedCount} · Recompensas pendientes:{' '}
            {lastOfflineSummary.pendingRewardsCount}
          </span>
        </div>
      )}

      {/* Los 8 departamentos */}
      <div className="idle-dept-grid">
        {GAME_DEPARTMENTS.map((dept) => {
          if (!dept.usesConventionalIdleQueue) {
            return (
              <article key={dept.id} className="idle-dept-card incubation-card">
                <div className="arcane-card-top">
                  <span className="arcane-card-title">{dept.label}</span>
                  <RuneEggIcon width={18} height={18} color="var(--accent-teal)" />
                </div>
                <p className="arcane-card-text">{dept.description}</p>
                <div className="detail-item-box">
                  <strong>Departamento independiente (Sin cola Idle)</strong>
                  <span>
                    Reservado para la futura fase de Huevos e Incubación con sus propios temporizadores independientes.
                  </span>
                </div>
                <span className="badge-phase" style={{ width: 'fit-content' }}>
                  Independiente · {dept.id}
                </span>
              </article>
            );
          }

          const queueDeptId = dept.id as IdleQueueDepartmentId;
          const queue = queues[queueDeptId];
          const activeSlot = queue.activeSlot;
          const activities = getActivitiesByDepartment(queueDeptId);
          const isRunning = activeSlot?.status === 'en_curso';
          const isPending =
            activeSlot?.status === 'recompensas_pendientes' ||
            activeSlot?.status === 'completada';
          const progressPct = activeSlot
            ? Math.min(
                100,
                Math.round(
                  (activeSlot.elapsedSeconds / Math.max(1, activeSlot.effectiveDurationSeconds)) *
                    100
                )
              )
            : 0;
          const remainingSeconds = activeSlot
            ? Math.max(0, activeSlot.effectiveDurationSeconds - activeSlot.elapsedSeconds)
            : 0;

          return (
            <article
              key={dept.id}
              className={`idle-dept-card ${isPending ? 'pending-claim' : isRunning ? 'active-run' : ''}`}
            >
              <div className="arcane-card-top">
                <span className="arcane-card-title">{dept.label}</span>
                <LanternIdleIcon width={18} height={18} color="var(--accent-gold)" />
              </div>
              <p className="arcane-card-text">{dept.description}</p>

              {activeSlot ? (
                <div className="idle-activity-box" style={{ borderColor: isPending ? 'var(--accent-teal)' : 'var(--border-gold)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 13.5 }}>{activeSlot.name}</strong>
                    <span className={isPending ? 'badge-phase' : 'badge-phase gold'}>
                      {isPending ? 'Lista para reclamar' : 'En curso'}
                    </span>
                  </div>

                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${progressPct}%` }} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    <span>
                      {isPending ? 'Completada (100%)' : `Restante: ${formatSeconds(remainingSeconds)}`}
                    </span>
                    <span>Eficiencia ×{activeSlot.estimatedEfficiency}</span>
                  </div>

                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    Criaturas:{' '}
                    {activeSlot.assignedCreatureIds
                      .map((id) => {
                        const c = collection.find((item) => item.id === id);
                        return c ? `${c.nickname ?? c.speciesName}${c.isVariocolor ? ' ★' : ''}` : id;
                      })
                      .join(', ')}
                  </div>

                  {isPending && (
                    <button
                      type="button"
                      className="btn-arcane"
                      style={{ marginTop: 6, justifyContent: 'center', padding: '7px 12px', fontSize: 12.5 }}
                      onClick={() => void claimRewards(queueDeptId)}
                    >
                      <CheckCircle2 size={15} />
                      Reclamar recompensas
                    </button>
                  )}
                </div>
              ) : (
                <div className="detail-chip-list">
                  {activities.map((activity) => (
                    <div key={activity.id} className="idle-activity-box">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <strong style={{ fontSize: 13 }}>{activity.name}</strong>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {activity.baseDurationSeconds} s
                        </span>
                      </div>
                      <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        {activity.description}
                      </span>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {activity.minCreatures}–{activity.maxCreatures} criaturas
                        </span>
                        <button
                          type="button"
                          className="btn-arcane"
                          style={{ padding: '4px 10px', fontSize: 11.5 }}
                          onClick={() => setLaunchingActivity(activity)}
                        >
                          <Play size={12} />
                          Preparar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Registro provisional de recompensas e historial */}
      <div className="card-grid">
        <article className="arcane-card">
          <div className="arcane-card-top">
            <span className="arcane-card-title">Registro provisional de recompensas</span>
            <Sparkles size={15} color="var(--accent-gold)" />
          </div>
          {ledgerItems.length === 0 ? (
            <p className="arcane-card-text">
              Completa y reclama actividades Idle para acumular materiales, ingredientes y conocimientos aquí (se conectará con el inventario definitivo en fases futuras).
            </p>
          ) : (
            <div className="detail-chip-list">
              {ledgerItems.map(([label, qty]) => (
                <div key={label} className="detail-item-box" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{label}</strong>
                  <span>×{qty}</span>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="arcane-card">
          <div className="arcane-card-top">
            <span className="arcane-card-title">Historial de actividades</span>
            <span className="section-caption">{history.length} completadas</span>
          </div>
          {history.length === 0 ? (
            <p className="arcane-card-text">Aún no hay actividades reclamadas.</p>
          ) : (
            <div className="detail-chip-list">
              {history.slice(0, 5).map((entry) => (
                <div key={entry.id} className="detail-item-box">
                  <strong>
                    {entry.name} · {entry.departmentId}
                  </strong>
                  <span>
                    {entry.rewards.map((r) => `${r.quantity} ${r.label}`).join(' · ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>

      {launchingActivity && (
        <ActivityLaunchModal
          activity={launchingActivity}
          onClose={() => setLaunchingActivity(null)}
          onStart={(creatureIds) => {
            void startActivity(launchingActivity.id, creatureIds, ownerId).then((ok) => {
              if (ok) setLaunchingActivity(null);
            });
          }}
        />
      )}
    </div>
  );
}
