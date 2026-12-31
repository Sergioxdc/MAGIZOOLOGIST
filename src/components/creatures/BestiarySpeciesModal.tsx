import { createPortal } from 'react-dom';
import { useState, type CSSProperties } from 'react';
import { Lock, Sparkles, X } from 'lucide-react';
import type { BestiaryDiscoveryEntry, CreatureSpecies } from '@/core/types';
import { CHARACTERISTIC_META, RARITY_META, getSpeciesById } from '@/data/creatures';
import { applyVariocolorToCharacteristics } from '@/engines/creatures';
import { VariocolorSparkles } from './VariocolorSparkles';

interface BestiarySpeciesModalProps {
  species: CreatureSpecies;
  discovery: BestiaryDiscoveryEntry;
  onClose: () => void;
}

export function BestiarySpeciesModal({
  species,
  discovery,
  onClose,
}: BestiarySpeciesModalProps) {
  const initialMode: 'normal' | 'variocolor' =
    discovery.normalDiscovered || !discovery.variocolorDiscovered
      ? 'normal'
      : 'variocolor';
  const [variant, setVariant] = useState<'normal' | 'variocolor'>(initialMode);

  const rarity = RARITY_META[species.rarity];
  const isShowingShiny = variant === 'variocolor';
  const stats = applyVariocolorToCharacteristics(species.baseCharacteristics, isShowingShiny);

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
      aria-label={`Entrada del bestiario: ${species.name}`}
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
              <img
                className="creature-art-img"
                src={species.illustrationSrc}
                alt={`${species.name}${isShowingShiny ? ' variocolor' : ''}`}
                style={isShowingShiny ? { filter: species.variocolorFilter } : undefined}
              />
              {isShowingShiny && <VariocolorSparkles />}
              <div className="creature-art-overlay" />
              <div className="creature-badges-top">
                <span className="rarity-pill">{rarity.label}</span>
                {isShowingShiny && (
                  <span className="shiny-pill">
                    <Sparkles size={11} />
                    Variocolor ×2
                  </span>
                )}
              </div>
            </div>

            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="detail-section-title" style={{ marginBottom: 2 }}>
                Variante del registro
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={variant === 'normal' ? 'btn-arcane' : 'btn-ghost-arcane'}
                  style={{ flex: 1, justifyContent: 'center', padding: '8px 10px', fontSize: 12.5 }}
                  disabled={!discovery.normalDiscovered}
                  onClick={() => setVariant('normal')}
                >
                  {discovery.normalDiscovered ? 'Normal' : <><Lock size={13} /> Normal</>}
                </button>
                <button
                  type="button"
                  className={variant === 'variocolor' ? 'btn-arcane' : 'btn-ghost-arcane'}
                  style={{ flex: 1, justifyContent: 'center', padding: '8px 10px', fontSize: 12.5 }}
                  disabled={!discovery.variocolorDiscovered}
                  onClick={() => setVariant('variocolor')}
                >
                  {discovery.variocolorDiscovered ? (
                    <>
                      <Sparkles size={13} /> Variocolor
                    </>
                  ) : (
                    <>
                      <Lock size={13} /> Variocolor
                    </>
                  )}
                </button>
              </div>
              {!discovery.variocolorDiscovered && (
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Variante variocolor todavía no descubierta.
                </div>
              )}
            </div>
          </div>

          <div className="creature-modal-content">
            <div className="creature-modal-header">
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 4 }}>
                  Códice #{String(species.codexNumber).padStart(3, '0')} · {species.habitatLabel}
                </div>
                <h2
                  className={isShowingShiny ? 'variocolor-name' : ''}
                  style={{ fontSize: 28, lineHeight: 1.15 }}
                >
                  {species.name}
                </h2>
                <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                  {species.title}
                </div>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={onClose}
                aria-label="Cerrar entrada"
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.55 }}>
              {isShowingShiny ? species.variocolorNote : species.description}
            </p>

            <div>
              <div className="detail-section-title">
                Características base (Nv. 1){isShowingShiny ? ' — Variocolor ×2' : ''}
              </div>
              <div className="stat-bars">
                {CHARACTERISTIC_META.map((meta) => {
                  const value = stats[meta.key];
                  const pct = Math.min(100, Math.round((value / 55) * 100));
                  return (
                    <div key={meta.key} className="stat-bar-row">
                      <span>{meta.label}</span>
                      <div className="stat-bar-track">
                        <div className="stat-bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <strong style={{ textAlign: 'right' }}>{value}</strong>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card-grid" style={{ marginBottom: 0 }}>
              <div>
                <div className="detail-section-title">Habilidades naturales</div>
                <div className="detail-chip-list">
                  {species.naturalAbilities.map((ab) => (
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
                  {species.specialties.map((sp) => (
                    <div key={sp.id} className="detail-item-box">
                      <strong>{sp.name}</strong>
                      <span>{sp.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="detail-section-title">Comportamiento y personalidades</div>
              <div className="detail-chip-list">
                {species.possiblePersonalities.map((per) => (
                  <div key={per.id} className="detail-item-box">
                    <strong>
                      {per.name} — {per.temperament}
                    </strong>
                    <span>{per.behavioralNote}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="detail-section-title">Compatibilidades conocidas</div>
              <div className="detail-chip-list">
                {species.compatibilities.map((comp) => {
                  const other = getSpeciesById(comp.speciesId);
                  return (
                    <div key={comp.speciesId} className="detail-item-box">
                      <strong>{other?.name ?? comp.speciesId}</strong>
                      <span>{comp.reason}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
