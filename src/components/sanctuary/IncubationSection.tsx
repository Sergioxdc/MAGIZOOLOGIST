import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';
import { Clock3, FastForward, Lock, Play, Search, Sparkles, UserMinus, X } from 'lucide-react';
import { RuneEggIcon } from '@/components/icons/MagizoologistIcons';
import { RARITY_META, getSpeciesById } from '@/data/creatures';
import { CONDITION_LABELS } from '@/data/incubation/incubationConfig';
import {
  calculateCaretakerBonus,
  evaluateIncubationEnvironment,
} from '@/engines/incubation';
import { isCreatureAvailableForIdle } from '@/engines/idle';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { useGameStore } from '@/state/useGameStore';
import { useIncubationStore } from '@/state/useIncubationStore';
import { VariocolorSparkles } from '@/components/creatures/VariocolorSparkles';

function formatSecs(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function IncubationSection() {
  const ownerId = useGameStore((state) => state.profile.ownerId);
  const collection = useCreaturesStore((state) => state.collection);

  const eggs = useIncubationStore((state) => state.eggs);
  const incubators = useIncubationStore((state) => state.incubators);
  const offlineCapHours = useIncubationStore((state) => state.offlineCapHours);
  const lastOfflineSummary = useIncubationStore((state) => state.lastOfflineSummary);
  const lastFeedback = useIncubationStore((state) => state.lastFeedback);
  const lastHatchedCreature = useIncubationStore((state) => state.lastHatchedCreature);

  const tickIncubation = useIncubationStore((state) => state.tickIncubation);
  const simulateOfflineTime = useIncubationStore((state) => state.simulateOfflineTime);
  const identifyEgg = useIncubationStore((state) => state.identifyEgg);
  const placeEggInIncubator = useIncubationStore((state) => state.placeEggInIncubator);
  const assignCaretaker = useIncubationStore((state) => state.assignCaretaker);
  const removeCaretaker = useIncubationStore((state) => state.removeCaretaker);
  const startIncubation = useIncubationStore((state) => state.startIncubation);
  const hatchEgg = useIncubationStore((state) => state.hatchEgg);
  const discoverEgg = useIncubationStore((state) => state.discoverEgg);
  const clearHatchedModal = useIncubationStore((state) => state.clearHatchedModal);

  const [selectedEggByIncubator, setSelectedEggByIncubator] = useState<Record<string, string>>({});
  const [selectedCaretakerByIncubator, setSelectedCaretakerByIncubator] = useState<Record<string, string>>({});

  useEffect(() => {
    const timer = window.setInterval(() => {
      void tickIncubation();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [tickIncubation]);

  const placedEggIds = new Set(incubators.map((i) => i.eggId).filter(Boolean));
  const availableEggs = eggs.filter(
    (e) => e.incubationStatus === 'disponible_incubar' && !placedEggIds.has(e.id)
  );
  const hatchedCount = eggs.filter((e) => e.incubationStatus === 'eclosionado').length;
  const readyCount = eggs.filter((e) => e.incubationStatus === 'listo_eclosionar').length;
  const busyCaretakerIds = new Set(
    incubators.map((i) => i.caretakerCreatureId).filter(Boolean)
  );

  return (
    <section style={{ marginTop: 12, marginBottom: 28 }}>
      <div className="section-heading-row">
        <div>
          <h2 className="section-heading">Incubadoras del Santuario</h2>
          <p className="section-caption">
            Sistema independiente de las colas Idle · Tope offline: {offlineCapHours} h
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-ghost-arcane"
            style={{ padding: '6px 11px', fontSize: 12 }}
            onClick={() => void simulateOfflineTime(12 * 3600)}
          >
            <FastForward size={13} />
            Simular +12 h (tope 8 h)
          </button>
          <button
            type="button"
            className="btn-ghost-arcane"
            style={{ padding: '6px 11px', fontSize: 12 }}
            onClick={() =>
              void discoverEgg({
                speciesId: 'lunacorno',
                originRegionId: 'bosque-susurros',
                originZoneId: 'lago-escondido',
                originLabel: 'Lago Escondido · Bosque de los Susurros',
                isIdentified: false,
                isVariocolor: true,
              })
            }
          >
            <Sparkles size={13} />
            Hallar huevo demo variocolor
          </button>
        </div>
      </div>

      {lastFeedback && (
        <div className={lastFeedback.ok ? 'feedback-banner' : 'feedback-banner error'}>
          {lastFeedback.message}
        </div>
      )}

      {lastOfflineSummary && (
        <div className="detail-item-box" style={{ marginBottom: 14, borderColor: 'var(--border-teal)' }}>
          <strong>Último progreso offline de incubación</strong>
          <span>
            Transcurrido: {formatSecs(lastOfflineSummary.elapsedSeconds)} · Contabilizado:{' '}
            {formatSecs(lastOfflineSummary.effectiveSeconds)}
            {lastOfflineSummary.wasCappedAtEightHours ? ` (limitado a ${lastOfflineSummary.capHours} h)` : ''} ·
            Huevos listos: {lastOfflineSummary.readyEggs}
          </span>
        </div>
      )}

      <div className="sanctuary-stats-strip" style={{ marginBottom: 16 }}>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Huevos disponibles</span>
          <span className="sanctuary-stat-value">{availableEggs.length}</span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Listos para eclosionar</span>
          <span className="sanctuary-stat-value">{readyCount}</span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Eclosionados</span>
          <span className="sanctuary-stat-value">{hatchedCount}</span>
        </div>
      </div>

      {/* Incubadoras */}
      <div className="card-grid-3">
        {incubators.map((inc) => {
          const egg = inc.eggId ? eggs.find((e) => e.id === inc.eggId) : undefined;
          const species = egg ? getSpeciesById(egg.speciesId) : undefined;
          const env = egg ? evaluateIncubationEnvironment(inc, egg.speciesId) : null;
          const caretaker = inc.caretakerCreatureId
            ? collection.find((c) => c.id === inc.caretakerCreatureId)
            : undefined;
          const careBonus = calculateCaretakerBonus(caretaker, species);

          const progressPct = egg
            ? Math.min(
                100,
                Math.round(
                  (egg.elapsedIncubationSeconds / Math.max(1, egg.effectiveIncubationSeconds)) *
                    100
                )
              )
            : 0;
          const remaining = egg
            ? Math.max(0, egg.effectiveIncubationSeconds - egg.elapsedIncubationSeconds)
            : 0;

          const draftEggId = selectedEggByIncubator[inc.id] ?? availableEggs[0]?.id ?? '';
          const availableCaretakers = collection.filter(
            (c) =>
              isCreatureAvailableForIdle(c) &&
              (!busyCaretakerIds.has(c.id) || c.id === inc.caretakerCreatureId)
          );
          const draftCaretakerId =
            selectedCaretakerByIncubator[inc.id] ?? availableCaretakers[0]?.id ?? '';

          return (
            <article
              key={inc.id}
              className="arcane-card"
              style={{
                borderColor:
                  egg?.incubationStatus === 'listo_eclosionar'
                    ? 'var(--accent-gold)'
                    : inc.isUnlocked
                      ? 'var(--border-teal)'
                      : 'var(--border-subtle)',
                opacity: inc.isUnlocked ? 1 : 0.72,
              }}
            >
              <div className="arcane-card-top">
                <span className="arcane-card-title">{inc.name}</span>
                {inc.isUnlocked ? (
                  <RuneEggIcon width={18} height={18} color="var(--accent-teal)" />
                ) : (
                  <Lock size={16} color="var(--text-muted)" />
                )}
              </div>
              <p className="arcane-card-text">{inc.description}</p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, fontSize: 10.5, color: 'var(--text-muted)' }}>
                {CONDITION_LABELS.map((c) => (
                  <span key={c.key} className="discovery-chip">
                    {c.label}: {inc.conditions[c.key]}/5
                  </span>
                ))}
              </div>

              {!inc.isUnlocked ? (
                <span className="badge-phase gold" style={{ width: 'fit-content' }}>
                  Bloqueada · Progresión gratuita futura
                </span>
              ) : !egg ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <select
                      className="filter-select"
                      style={{ flex: 1, minWidth: 110 }}
                      aria-label={`Seleccionar huevo para ${inc.name}`}
                      value={draftEggId}
                      disabled={availableEggs.length === 0}
                      onChange={(e) =>
                        setSelectedEggByIncubator((prev) => ({ ...prev, [inc.id]: e.target.value }))
                      }
                    >
                      {availableEggs.length === 0 ? (
                        <option value="">Sin huevos disponibles</option>
                      ) : (
                        availableEggs.map((e) => {
                          const sp = getSpeciesById(e.speciesId);
                          return (
                            <option key={e.id} value={e.id}>
                              {e.isIdentified ? `Huevo de ${sp?.name ?? e.speciesId}` : 'Huevo sin identificar'} ({RARITY_META[e.rarity].label})
                            </option>
                          );
                        })
                      )}
                    </select>
                    <button
                      type="button"
                      className="btn-arcane"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      disabled={!draftEggId}
                      onClick={() => void placeEggInIncubator(inc.id, draftEggId)}
                    >
                      Introducir
                    </button>
                  </div>
                </div>
              ) : (
                <div className="detail-item-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong className={egg.isIdentified && egg.isVariocolor ? 'variocolor-name' : ''}>
                      {egg.isIdentified ? `Huevo de ${species?.name ?? egg.speciesId}` : 'Huevo misterioso'}
                    </strong>
                    <span className="badge-phase">
                      {egg.incubationStatus === 'listo_eclosionar'
                        ? 'Listo'
                        : egg.incubationStatus === 'en_incubacion'
                          ? `${progressPct}%`
                          : 'Preparado'}
                    </span>
                  </div>

                  <span style={{ fontSize: 11.5 }}>
                    {env?.label} · {egg.originLabel}
                  </span>

                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${progressPct}%` }} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)' }}>
                    <span>
                      {egg.incubationStatus === 'listo_eclosionar'
                        ? '¡Listo para eclosionar!'
                        : egg.incubationStatus === 'en_incubacion'
                          ? `Restante: ${formatSecs(remaining)}`
                          : `Duración base: ${egg.requiredIncubationSeconds} s`}
                    </span>
                    {careBonus > 0 && <span>+{Math.round(careBonus * 100)}% cuidadora</span>}
                  </div>

                  {/* Criatura cuidadora opcional */}
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    {caretaker ? (
                      <>
                        <span style={{ fontSize: 11.5, color: 'var(--accent-teal)' }}>
                          Cuida: {caretaker.nickname ?? caretaker.speciesName}
                        </span>
                        <button
                          type="button"
                          className="btn-ghost-arcane"
                          style={{ padding: '4px 8px', fontSize: 11 }}
                          onClick={() => void removeCaretaker(inc.id)}
                        >
                          <UserMinus size={12} /> Retirar
                        </button>
                      </>
                    ) : (
                      <>
                        <select
                          className="filter-select"
                          style={{ flex: 1, minWidth: 110, fontSize: 11.5, padding: '5px 8px' }}
                          aria-label={`Criatura cuidadora para ${inc.name}`}
                          value={draftCaretakerId}
                          disabled={availableCaretakers.length === 0}
                          onChange={(e) =>
                            setSelectedCaretakerByIncubator((prev) => ({
                              ...prev,
                              [inc.id]: e.target.value,
                            }))
                          }
                        >
                          {availableCaretakers.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nickname ?? c.speciesName}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn-ghost-arcane"
                          style={{ padding: '5px 9px', fontSize: 11.5 }}
                          disabled={!draftCaretakerId}
                          onClick={() => void assignCaretaker(inc.id, draftCaretakerId, ownerId)}
                        >
                          Asignar cuidadora
                        </button>
                      </>
                    )}
                  </div>

                  {egg.incubationStatus === 'disponible_incubar' && (
                    <button
                      type="button"
                      className="btn-arcane"
                      style={{ justifyContent: 'center', padding: '7px 12px', fontSize: 12.5 }}
                      onClick={() => void startIncubation(inc.id)}
                    >
                      <Play size={14} /> Comenzar incubación
                    </button>
                  )}

                  {egg.incubationStatus === 'listo_eclosionar' && (
                    <button
                      type="button"
                      className="btn-arcane"
                      style={{ justifyContent: 'center', padding: '8px 12px', fontSize: 13 }}
                      onClick={() => void hatchEgg(inc.id, ownerId)}
                    >
                      <Sparkles size={15} /> ¡Eclosionar huevo!
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Lista de huevos descubiertos / sin identificar */}
      <div className="section-heading-row">
        <h3 className="section-heading" style={{ fontSize: 16 }}>
          Nidal de Huevos ({eggs.length})
        </h3>
        <span className="section-caption">
          Los huevos sin identificar pueden analizarse para revelar su especie
        </span>
      </div>

      <div className="card-grid-3">
        {eggs.map((egg) => {
          const sp = getSpeciesById(egg.speciesId);
          return (
            <article key={egg.id} className="arcane-card">
              <div className="arcane-card-top">
                <span className={`arcane-card-title ${egg.isIdentified && egg.isVariocolor ? 'variocolor-name' : ''}`}>
                  {egg.isIdentified ? `Huevo de ${sp?.name ?? egg.speciesId}` : 'Huevo sin identificar'}
                </span>
                <span className="badge-phase gold">
                  {egg.incubationStatus === 'eclosionado'
                    ? 'Eclosionado'
                    : egg.incubationStatus === 'listo_eclosionar'
                      ? 'Listo'
                      : egg.incubationStatus === 'en_incubacion'
                        ? 'Incubando'
                        : 'Disponible'}
                </span>
              </div>
              <p className="arcane-card-text">{egg.hintDescription}</p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, fontSize: 11.5, color: 'var(--text-muted)' }}>
                <span>
                  <Clock3 size={11} style={{ display: 'inline', verticalAlign: '-1px' }} />{' '}
                  {egg.requiredIncubationSeconds} s · {RARITY_META[egg.rarity].label}
                </span>
                {!egg.isIdentified && (
                  <button
                    type="button"
                    className="btn-ghost-arcane"
                    style={{ padding: '4px 9px', fontSize: 11.5 }}
                    onClick={() => void identifyEgg(egg.id)}
                  >
                    <Search size={12} /> Identificar
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Modal de celebración de eclosión */}
      {lastHatchedCreature &&
        createPortal(
          <div
            className="creature-modal-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Nueva criatura nacida"
            onClick={clearHatchedModal}
          >
            <div
              className="creature-modal"
              style={{ maxWidth: 460, textAlign: 'center', padding: 26 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="icon-btn" onClick={clearHatchedModal} aria-label="Cerrar">
                  <X size={18} />
                </button>
              </div>
              <div className="creature-art-wrap" style={{ borderRadius: 16, marginBottom: 16, maxWidth: 260, marginInline: 'auto' }}>
                {(() => {
                  const sp = getSpeciesById(lastHatchedCreature.speciesId);
                  return sp ? (
                    <img
                      className="creature-art-img"
                      src={sp.illustrationSrc}
                      alt={lastHatchedCreature.speciesName}
                      style={lastHatchedCreature.isVariocolor ? { filter: sp.variocolorFilter } : undefined}
                    />
                  ) : null;
                })()}
                {lastHatchedCreature.isVariocolor && <VariocolorSparkles />}
              </div>
              <span className="badge-phase" style={{ marginBottom: 8 }}>
                {lastHatchedCreature.isVariocolor ? '¡Nacimiento Variocolor ×2!' : '¡Nuevo Nacimiento!'}
              </span>
              <h2
                className={lastHatchedCreature.isVariocolor ? 'variocolor-name' : ''}
                style={{ fontSize: 28, marginBottom: 6 }}
              >
                {lastHatchedCreature.speciesName}
              </h2>
              <p className="arcane-card-text" style={{ marginBottom: 16 }}>
                Nv. {lastHatchedCreature.level} · Personalidad: <strong>{lastHatchedCreature.personality.name}</strong>
                <br />
                {lastHatchedCreature.obtainedLocationLabel}
              </p>
              <button type="button" className="btn-arcane" style={{ justifyContent: 'center', width: '100%' }} onClick={clearHatchedModal}>
                ¡Bienvenido al Santuario!
              </button>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
