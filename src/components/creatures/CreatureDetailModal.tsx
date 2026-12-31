import { createPortal } from 'react-dom';
import type { CSSProperties } from 'react';
import { Heart, Sparkles, X } from 'lucide-react';
import type { CreatureInstance } from '@/core/types';
import { CHARACTERISTIC_META, RARITY_META, getSpeciesById } from '@/data/creatures';
import {
  getEffectiveCharacteristics,
  getEffectiveWorkOutput,
  getTotalCharacteristics,
  getXpRequiredForNextLevel,
} from '@/engines/creatures';
import { VariocolorSparkles } from './VariocolorSparkles';

interface CreatureDetailModalProps {
  creature: CreatureInstance;
  onClose: () => void;
  onGrantXp: (creatureId: string, amount: number) => void;
}

const MAX_DISPLAY_STAT = 100;

export function CreatureDetailModal({
  creature,
  onClose,
  onGrantXp,
}: CreatureDetailModalProps) {
  const species = getSpeciesById(creature.speciesId);
  const rarity = RARITY_META[creature.rarity];
  const effectiveStats = getEffectiveCharacteristics(creature);
  const totalEffective = getTotalCharacteristics(effectiveStats);
  const totalBase = getTotalCharacteristics(creature.baseCharacteristics);
  const xpNeeded = getXpRequiredForNextLevel(creature.level);
  const xpPercent = xpNeeded > 0 ? Math.min(100, Math.round((creature.experience / xpNeeded) * 100)) : 100;

  const sampleNormalWork = 10;
  const sampleEffectiveWork = getEffectiveWorkOutput(sampleNormalWork, creature.isVariocolor);

  const modalStyle = {
    '--rarity-border': rarity.borderColor,
    '--rarity-glow': rarity.glowColor,
    '--rarity-color': rarity.color,
  } as CSSProperties;

  return createPortal(
    <div
      className="creature-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha de ${creature.nickname ?? creature.speciesName}`}
      onClick={onClose}
    >
      <div
        className="creature-modal"
        style={modalStyle}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="creature-modal-grid">
          <div className="creature-modal-art-col">
            <div className="creature-art-wrap">
              {species && (
                <img
                  className="creature-art-img"
                  src={species.illustrationSrc}
                  alt={`${creature.speciesName}${creature.isVariocolor ? ' variocolor' : ''}`}
                  style={creature.isVariocolor ? { filter: species.variocolorFilter } : undefined}
                />
              )}
              {creature.isVariocolor && <VariocolorSparkles />}
              <div className="creature-art-overlay" />
              <div className="creature-badges-top">
                <span className="rarity-pill">{rarity.label}</span>
                {creature.isVariocolor && (
                  <span className="shiny-pill">
                    <Sparkles size={11} />
                    Variocolor ×2
                  </span>
                )}
              </div>
            </div>

            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="detail-item-box">
                <strong>Personalidad: {creature.personality.name}</strong>
                <span>{creature.personality.temperament}. {creature.personality.behavioralNote}</span>
              </div>

              <div className="detail-item-box">
                <strong>Rendimiento de trabajo (ejemplo)</strong>
                <span>
                  Base {sampleNormalWork} u. →{' '}
                  <b style={{ color: creature.isVariocolor ? 'var(--accent-gold-bright)' : 'var(--text-primary)' }}>
                    {sampleEffectiveWork} u.
                  </b>
                  {creature.isVariocolor ? ' (×2 aplicado una sola vez)' : ' (escala normal ×1)'}
                </span>
              </div>

              <div className="detail-item-box">
                <strong>Disponibilidad</strong>
                <span>
                  {creature.assignment.status === 'disponible'
                    ? 'Disponible en el santuario'
                    : creature.assignment.status}
                </span>
              </div>

              <div className="detail-item-box">
                <strong>Obtención</strong>
                <span>{new Date(creature.obtainedAt).toLocaleDateString('es-ES')}</span>
              </div>
            </div>
          </div>

          <div className="creature-modal-content">
            <div className="creature-modal-header">
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 4 }}>
                  Especie: {creature.speciesName} · ID: <code>{creature.id}</code>
                </div>
                <h2
                  className={creature.isVariocolor ? 'variocolor-name' : ''}
                  style={{ fontSize: 28, lineHeight: 1.15 }}
                >
                  {creature.nickname ?? creature.speciesName}
                </h2>
                <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                  Nivel {creature.level} ·{' '}
                  <Heart size={13} style={{ display: 'inline', verticalAlign: '-2px', color: 'var(--accent-teal)' }} />{' '}
                  Afinidad {creature.affinityWithKeeper}/100
                </div>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={onClose}
                aria-label="Cerrar ficha"
              >
                <X size={18} />
              </button>
            </div>

            {/* Progreso de experiencia */}
            <div className="detail-item-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <strong>
                  Experiencia: {creature.experience} / {xpNeeded > 0 ? xpNeeded : 'MAX'} XP
                </strong>
                <button
                  type="button"
                  className="btn-arcane"
                  style={{ padding: '5px 11px', fontSize: 12 }}
                  onClick={() => onGrantXp(creature.id, 60)}
                >
                  +60 XP (Prueba)
                </button>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${xpPercent}%` }} />
              </div>
            </div>

            {/* Características individuales */}
            <div>
              <div className="detail-section-title">
                Características {creature.isVariocolor ? `(Base ${totalBase} → Efectivo ${totalEffective})` : `(Total ${totalEffective})`}
              </div>
              <div className="stat-bars">
                {CHARACTERISTIC_META.map((meta) => {
                  const baseVal = creature.baseCharacteristics[meta.key];
                  const effectiveVal = effectiveStats[meta.key];
                  const pct = Math.min(100, Math.round((effectiveVal / MAX_DISPLAY_STAT) * 100));
                  return (
                    <div key={meta.key} className="stat-bar-row">
                      <span>{meta.label}</span>
                      <div className="stat-bar-track">
                        <div className="stat-bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <span style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                        <strong>{effectiveVal}</strong>
                        {creature.isVariocolor && (
                          <span style={{ color: 'var(--text-muted)', fontSize: 11 }}> ({baseVal}×2)</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Habilidades naturales y especialidades */}
            <div className="card-grid" style={{ marginBottom: 0 }}>
              <div>
                <div className="detail-section-title">Habilidades naturales</div>
                <div className="detail-chip-list">
                  {creature.naturalAbilities.map((ab) => (
                    <div key={ab.id} className="detail-item-box">
                      <strong>{ab.name}</strong>
                      <span>{ab.description}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="detail-section-title">Especialidades</div>
                <div className="detail-chip-list">
                  {creature.specialties.map((sp) => (
                    <div key={sp.id} className="detail-item-box">
                      <strong>{sp.name}</strong>
                      <span>{sp.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Compatibilidades con otras especies */}
            {species && species.compatibilities.length > 0 && (
              <div>
                <div className="detail-section-title">Compatibilidades (Futuras sinergias)</div>
                <div className="detail-chip-list">
                  {species.compatibilities.map((comp) => {
                    const other = getSpeciesById(comp.speciesId);
                    return (
                      <div key={comp.speciesId} className="detail-item-box">
                        <strong>
                          {other?.name ?? comp.speciesId} ·{' '}
                          <span style={{ color: comp.affinity === 'armonia' ? 'var(--accent-teal)' : comp.affinity === 'cautela' ? '#f2a47a' : 'var(--text-muted)' }}>
                            {comp.affinity === 'armonia' ? 'Armonía' : comp.affinity === 'cautela' ? 'Cautela' : 'Neutral'}
                          </span>
                        </strong>
                        <span>{comp.reason}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Historial básico de progresión */}
            <div>
              <div className="detail-section-title">Historial de progresión</div>
              <div className="detail-chip-list">
                {creature.progressionHistory.slice(0, 4).map((entry) => (
                  <div key={entry.id} className="detail-item-box">
                    <strong>Nivel {entry.levelAfter}</strong>
                    <span>{entry.note}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              Regla de diseño: esta criatura nunca puede equipar objetos; todo el equipamiento pertenece exclusivamente al magizoologista.
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
