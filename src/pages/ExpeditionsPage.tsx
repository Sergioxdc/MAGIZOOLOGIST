import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Compass, FastForward, Play, Sparkles, X } from 'lucide-react';
import { HeroScene } from '@/components/ui/HeroScene';
import { PhaseNotice } from '@/components/ui/PhaseNotice';
import { GAME_RULES } from '@/core/constants/gameRules';
import type { ExpeditionDefinition } from '@/core/types';
import { EXPEDITIONS_CATALOG } from '@/data/expeditions/expeditionsCatalog';
import { CHARACTERISTIC_META, getSpeciesById } from '@/data/creatures';
import { calculateTeamSynergy } from '@/engines/expeditions';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { useGameStore } from '@/state/useGameStore';
import { useIncubationStore } from '@/state/useIncubationStore';
import { useExpeditionsStore } from '@/state/useExpeditionsStore';

function formatSecs(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function ExpeditionsPage() {
  const ownerId = useGameStore((state) => state.profile.ownerId);
  const collection = useCreaturesStore((state) => state.collection);
  const incubators = useIncubationStore((state) => state.incubators);

  const activeRuns = useExpeditionsStore((state) => state.activeRuns);
  const history = useExpeditionsStore((state) => state.history);
  const lastFeedback = useExpeditionsStore((state) => state.lastFeedback);
  const tickExpeditions = useExpeditionsStore((state) => state.tickExpeditions);
  const simulateOfflineTime = useExpeditionsStore((state) => state.simulateOfflineTime);
  const startExpedition = useExpeditionsStore((state) => state.startExpedition);
  const claimExpedition = useExpeditionsStore((state) => state.claimExpedition);

  const [selectedExp, setSelectedExp] = useState<ExpeditionDefinition | null>(null);
  const [teamIds, setTeamIds] = useState<string[]>([]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void tickExpeditions();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [tickExpeditions]);

  const caretakerIds = useMemo(
    () =>
      new Set(
        incubators
          .map((inc) => inc.caretakerCreatureId)
          .filter((id): id is string => Boolean(id))
      ),
    [incubators]
  );

  const selectedTeam = useMemo(
    () => collection.filter((c) => teamIds.includes(c.id)),
    [collection, teamIds]
  );

  const synergy = useMemo(
    () =>
      selectedExp
        ? calculateTeamSynergy(selectedTeam, selectedExp, getSpeciesById)
        : null,
    [selectedExp, selectedTeam]
  );

  const toggleMember = (id: string) => {
    setTeamIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= GAME_RULES.MAX_TEAM_SIZE) return prev;
      return [...prev, id];
    });
  };

  const pendingRuns = activeRuns.filter((r) => r.status === 'pendiente_reclamar');
  const runningRuns = activeRuns.filter((r) => r.status === 'en_curso');

  return (
    <div>
      <HeroScene
        imageSrc={`${import.meta.env.BASE_URL}assets/exploration-backdrop.jpg`}
        imageAlt="Senderos antiguos del Bosque de los Susurros"
        eyebrow={`Fase 8 · Equipos de hasta ${GAME_RULES.MAX_TEAM_SIZE} criaturas`}
        title="Expediciones del Códice"
        description="Forma equipos equilibrados mediante características, habilidades naturales, personalidades y compatibilidades entre especies. Sin elementos ni clases fijas de combate."
        actions={
          <button
            type="button"
            className="btn-ghost-arcane"
            onClick={() => void simulateOfflineTime(120)}
          >
            <FastForward size={15} />
            Simular +2 min offline
          </button>
        }
      />

      <PhaseNotice
        title="Motor de Expediciones y Sinergias activo"
        description="Comprueba disponibilidad real entre Idle, incubadoras y otras expediciones. El progreso utiliza TimeAuthorityProvider (tope offline 8 h). La arquitectura ya incluye contratos para futuras mazmorras por etapas y cooperación entre 2–4 jugadores."
      />

      {lastFeedback && (
        <div className={lastFeedback.ok ? 'feedback-banner' : 'feedback-banner error'}>
          {lastFeedback.message}
        </div>
      )}

      {/* Expediciones en curso y pendientes */}
      {activeRuns.length > 0 && (
        <section style={{ marginBottom: 24 }}>
          <div className="section-heading-row">
            <h2 className="section-heading">
              Expediciones Activas ({runningRuns.length} en curso · {pendingRuns.length} listas)
            </h2>
          </div>

          <div className="card-grid">
            {activeRuns.map((run) => {
              const pct = Math.min(
                100,
                Math.round((run.elapsedSeconds / Math.max(1, run.durationSeconds)) * 100)
              );
              const remaining = Math.max(0, run.durationSeconds - run.elapsedSeconds);
              const isReady = run.status === 'pendiente_reclamar';

              return (
                <article
                  key={run.id}
                  className="arcane-card"
                  style={{ borderColor: isReady ? 'var(--accent-teal)' : 'var(--border-gold)' }}
                >
                  <div className="arcane-card-top">
                    <span className="arcane-card-title">{run.name}</span>
                    <span className={isReady ? 'badge-phase' : 'badge-phase gold'}>
                      {isReady ? 'Lista para reclamar' : `${pct}%`}
                    </span>
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {run.locationLabel} · Valoración equipo: {run.teamRating}/100
                  </span>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {isReady
                      ? `Resultado: ${run.outcome === 'descubrimiento_inesperado' ? 'Descubrimiento inesperado' : run.outcome === 'exito_parcial' ? 'Éxito parcial' : 'Éxito completo'}`
                      : `Tiempo restante: ${formatSecs(remaining)}`}
                  </div>
                  {isReady && (
                    <button
                      type="button"
                      className="btn-arcane"
                      style={{ justifyContent: 'center', marginTop: 6 }}
                      onClick={() => void claimExpedition(run.id)}
                    >
                      <CheckCircle2 size={15} />
                      Reclamar recompensas
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Catálogo de las 7 expediciones */}
      <div className="section-heading-row">
        <h2 className="section-heading">Expediciones Disponibles ({EXPEDITIONS_CATALOG.length})</h2>
        <span className="section-caption">Basadas en el Bosque de los Susurros</span>
      </div>

      <div className="card-grid-3">
        {EXPEDITIONS_CATALOG.map((exp) => (
          <article key={exp.id} className="arcane-card">
            <div className="arcane-card-top">
              <span className="arcane-card-title">{exp.name}</span>
              <span className="badge-phase gold">{exp.difficultyLabel}</span>
            </div>
            <p className="arcane-card-text">{exp.description}</p>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {exp.locationLabel} · {exp.durationSeconds} s · {exp.minCreatures}–{exp.maxCreatures} criaturas
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--accent-teal)' }}>
              Recomendado:{' '}
              {exp.recommendedCharacteristics
                .map((k) => CHARACTERISTIC_META.find((m) => m.key === k)?.label ?? k)
                .join(', ')}
            </div>
            {exp.futureStages && (
              <span className="discovery-chip">Preparada para futuras mazmorras y coop 2–4</span>
            )}
            <button
              type="button"
              className="btn-arcane"
              style={{ marginTop: 'auto', justifyContent: 'center' }}
              onClick={() => {
                setSelectedExp(exp);
                setTeamIds([]);
              }}
            >
              <Compass size={15} />
              Formar equipo
            </button>
          </article>
        ))}
      </div>

      {/* Historial */}
      {history.length > 0 && (
        <article className="arcane-card">
          <div className="arcane-card-top">
            <span className="arcane-card-title">Historial de Expediciones ({history.length})</span>
          </div>
          <div className="detail-chip-list">
            {history.slice(0, 6).map((entry) => (
              <div key={entry.id} className="detail-item-box">
                <strong>
                  {entry.name} · Valoración {entry.teamRating}/100
                </strong>
                <span>
                  {entry.rewards.playerXp} XP jugador · {entry.rewards.creatureXp} XP criatura ·{' '}
                  {entry.rewards.items.map((i) => `${i.quantity} ${i.label}`).join(', ')}
                </span>
              </div>
            ))}
          </div>
        </article>
      )}

      {/* Modal de selección de equipo y sinergias */}
      {selectedExp &&
        synergy &&
        createPortal(
          <div
            className="creature-modal-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`Equipo para ${selectedExp.name}`}
            onClick={() => setSelectedExp(null)}
          >
            <div
              className="creature-modal"
              style={{ maxWidth: 780 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="creature-modal-content">
                <div className="creature-modal-header">
                  <div>
                    <div style={{ fontSize: 11.5, color: 'var(--accent-teal)' }}>
                      {selectedExp.locationLabel} · {selectedExp.durationSeconds} s
                    </div>
                    <h2 style={{ fontSize: 24, color: 'var(--accent-gold-bright)' }}>
                      {selectedExp.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setSelectedExp(null)}
                    aria-label="Cerrar"
                  >
                    <X size={18} />
                  </button>
                </div>

                <p className="arcane-card-text">{selectedExp.description}</p>

                <div>
                  <div className="detail-section-title">
                    Selecciona equipo ({teamIds.length} / {GAME_RULES.MAX_TEAM_SIZE})
                  </div>
                  <div className="idle-creature-picker">
                    {collection.map((creature) => {
                      const isCaretaker = caretakerIds.has(creature.id);
                      const isBusy =
                        creature.assignment.status === 'en_actividad_idle' ||
                        creature.assignment.status === 'en_expedicion' ||
                        isCaretaker;
                      const isSelected = teamIds.includes(creature.id);
                      const species = getSpeciesById(creature.speciesId);

                      return (
                        <button
                          key={creature.id}
                          type="button"
                          disabled={isBusy && !isSelected}
                          className={
                            isSelected ? 'idle-creature-option selected' : 'idle-creature-option'
                          }
                          onClick={() => toggleMember(creature.id)}
                        >
                          {species && (
                            <img
                              src={species.illustrationSrc}
                              alt={creature.speciesName}
                              className="idle-mini-avatar"
                              style={
                                creature.isVariocolor
                                  ? { filter: species.variocolorFilter }
                                  : undefined
                              }
                            />
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div
                              className={creature.isVariocolor ? 'variocolor-name' : ''}
                              style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}
                            >
                              {creature.nickname ?? creature.speciesName}
                              {creature.isVariocolor && <Sparkles size={11} color="#ffe08a" />}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {isCaretaker
                                ? 'Cuidando incubadora'
                                : creature.assignment.status === 'en_actividad_idle'
                                  ? 'En actividad Idle'
                                  : creature.assignment.status === 'en_expedicion'
                                    ? 'En otra expedición'
                                    : `${creature.speciesName} · Nv. ${creature.level}`}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Informe de sinergias en vivo */}
                <div className="detail-item-box" style={{ borderColor: 'var(--border-gold)' }}>
                  <strong>
                    Valoración conjunta del equipo: {synergy.teamRating}/100 (Sinergia{' '}
                    {synergy.synergyBonus >= 0 ? '+' : ''}
                    {Math.round(synergy.synergyBonus * 100)}%)
                  </strong>
                  <span>
                    Especies distintas: {synergy.uniqueSpeciesCount}/{synergy.teamSize} ·
                    Cobertura recomendada: {Math.round(synergy.recommendedStatCoverage * 100)}%
                  </span>
                  {synergy.highlights.length > 0 && (
                    <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {synergy.highlights.map((note, idx) => (
                        <span key={idx} className="discovery-chip found">
                          {note}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    type="button"
                    className="btn-ghost-arcane"
                    onClick={() => setSelectedExp(null)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn-arcane"
                    disabled={teamIds.length < selectedExp.minCreatures}
                    onClick={() => {
                      void startExpedition(selectedExp.id, teamIds, ownerId).then((ok) => {
                        if (ok) {
                          setSelectedExp(null);
                          setTeamIds([]);
                        }
                      });
                    }}
                  >
                    <Play size={15} />
                    Iniciar expedición
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
