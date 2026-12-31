import { createPortal } from 'react-dom';
import { useState, type CSSProperties } from 'react';
import { CheckCircle2, Eye, Sparkles, X } from 'lucide-react';
import type { CaptureMethodId, CreatureInstance, WildEncounter } from '@/core/types';
import { RARITY_META, getSpeciesById } from '@/data/creatures';
import {
  CAPTURE_METHODS,
  DEMO_CAPTURE_TOOLS,
  getCaptureToolById,
  getZoneById,
} from '@/data/exploration';
import {
  BEHAVIOR_LABELS,
  computeCaptureProbability,
} from '@/engines/exploration';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { VariocolorSparkles } from '@/components/creatures/VariocolorSparkles';

interface EncounterModalProps {
  encounter: WildEncounter;
  demoToolsInventory: Record<string, number>;
  capturedCreature: CreatureInstance | null;
  onAttempt: (methodId: CaptureMethodId, toolId: string | null) => void;
  onDismiss: () => void;
}

export function EncounterModal({
  encounter,
  demoToolsInventory,
  capturedCreature,
  onAttempt,
  onDismiss,
}: EncounterModalProps) {
  const bestiary = useCreaturesStore((state) => state.bestiary);
  const [selectedMethod, setSelectedMethod] = useState<CaptureMethodId>(
    encounter.preferredMethods[0] ?? 'aproximacion_suave'
  );
  const [selectedToolId, setSelectedToolId] = useState<string | null>(
    encounter.preferredToolIds[0] ?? null
  );

  const species = getSpeciesById(encounter.speciesId);
  const zone = getZoneById(encounter.zoneId);
  if (!species) return null;

  const isSpeciesKnown = Boolean(bestiary[species.id]?.speciesDiscovered);
  const rarity = RARITY_META[species.rarity];
  const selectedTool = selectedToolId ? getCaptureToolById(selectedToolId) : undefined;
  const availableToolQty = selectedTool ? (demoToolsInventory[selectedTool.id] ?? 0) : 0;
  const effectiveTool = selectedTool && availableToolQty > 0 ? selectedTool : undefined;
  const estimatedChance = Math.round(
    computeCaptureProbability(encounter, selectedMethod, effectiveTool) * 100
  );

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
      aria-label={`Encuentro salvaje en ${zone?.name ?? 'el bosque'}`}
      onClick={encounter.status === 'activo' ? undefined : onDismiss}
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
                alt={species.name}
                style={encounter.isVariocolor ? { filter: species.variocolorFilter } : undefined}
              />
              {encounter.isVariocolor && <VariocolorSparkles />}
              <div className="creature-art-overlay" />
              <div className="creature-badges-top">
                <span className="rarity-pill">{rarity.label}</span>
                {encounter.isVariocolor && (
                  <span className="shiny-pill">
                    <Sparkles size={11} />
                    Variocolor ×2
                  </span>
                )}
              </div>
            </div>

            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="detail-item-box">
                <strong>Comportamiento: {BEHAVIOR_LABELS[encounter.behavior]}</strong>
                <span>{encounter.behaviorNote}</span>
              </div>

              <div className="detail-item-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <strong>Estado de alerta</strong>
                  <span>{encounter.alertLevel}%</span>
                </div>
                <div className="alert-meter-track">
                  <div
                    className="alert-meter-fill"
                    style={{ width: `${encounter.alertLevel}%` }}
                  />
                </div>
              </div>

              {encounter.clueBonus > 0 && (
                <div className="detail-item-box">
                  <strong>Bono por rastreo previo</strong>
                  <span>+{Math.round(encounter.clueBonus * 100)}% de probabilidad por pistas investigadas.</span>
                </div>
              )}
            </div>
          </div>

          <div className="creature-modal-content">
            <div className="creature-modal-header">
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--accent-teal)', marginBottom: 4 }}>
                  <Eye size={12} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 4 }} />
                  {zone?.name ?? encounter.zoneId} · Intento #{encounter.attemptCount}
                </div>
                <h2
                  className={encounter.isVariocolor ? 'variocolor-name' : ''}
                  style={{ fontSize: 28, lineHeight: 1.15 }}
                >
                  {isSpeciesKnown || encounter.status === 'capturada'
                    ? species.name
                    : 'Criatura desconocida'}
                </h2>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {species.title}
                </div>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={onDismiss}
                aria-label="Cerrar encuentro"
              >
                <X size={18} />
              </button>
            </div>

            <div className="detail-item-box" style={{ borderColor: 'var(--border-gold)' }}>
              <strong>Observación de campo</strong>
              <span>{encounter.lastMessage}</span>
            </div>

            {encounter.status === 'capturada' && (
              <div
                className="arcane-card"
                style={{
                  borderColor: 'var(--accent-teal)',
                  background: 'linear-gradient(135deg, rgba(16, 48, 44, 0.9), rgba(14, 28, 28, 0.9))',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent-teal)' }}>
                  <CheckCircle2 size={20} />
                  <h3 style={{ fontSize: 17, color: 'var(--accent-gold-bright)' }}>
                    ¡Captura registrada con éxito!
                  </h3>
                </div>
                {capturedCreature ? (
                  <>
                    <p className="arcane-card-text">
                      Ejemplar generado mediante el motor de criaturas (Fase 2) y añadido sin duplicados a tu colección y al bestiario.
                    </p>
                    <p className="arcane-card-text">
                      <strong>{capturedCreature.speciesName}</strong> · Nv. {capturedCreature.level} ·{' '}
                      Personalidad: <strong>{capturedCreature.personality.name}</strong> ·{' '}
                      {capturedCreature.isVariocolor ? 'Variocolor (características y trabajo ×2)' : 'Normal'}
                    </p>
                    <p className="arcane-card-text" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Lugar: {capturedCreature.obtainedLocationLabel} · ID: <code>{capturedCreature.id}</code>
                    </p>
                  </>
                ) : (
                  <p className="arcane-card-text">
                    Esta captura ya fue reclamada anteriormente (protección anti-duplicados activa).
                  </p>
                )}
                <div style={{ marginTop: 6 }}>
                  <button type="button" className="btn-arcane" onClick={onDismiss}>
                    Volver a explorar
                  </button>
                </div>
              </div>
            )}

            {encounter.status === 'huida' && (
              <div className="arcane-card" style={{ borderColor: '#d98a6c' }}>
                <h3 style={{ fontSize: 16, color: '#f2b194' }}>
                  La criatura ha huido
                </h3>
                <p className="arcane-card-text">
                  El avistamiento permanece registrado en el bestiario, aunque no se haya completado la captura.
                </p>
                <div style={{ marginTop: 6 }}>
                  <button type="button" className="btn-ghost-arcane" onClick={onDismiss}>
                    Regresar al mapa
                  </button>
                </div>
              </div>
            )}

            {encounter.status === 'activo' && (
              <>
                <div>
                  <div className="detail-section-title">1. Método de aproximación</div>
                  <div className="method-pill-row">
                    {CAPTURE_METHODS.map((method) => (
                      <button
                        key={method.id}
                        type="button"
                        className={selectedMethod === method.id ? 'method-pill active' : 'method-pill'}
                        onClick={() => setSelectedMethod(method.id)}
                      >
                        {method.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="detail-section-title">
                    2. Herramienta temporal de demostración (opcional)
                  </div>
                  <div className="tool-selector-grid">
                    <button
                      type="button"
                      className={selectedToolId === null ? 'tool-btn active' : 'tool-btn'}
                      onClick={() => setSelectedToolId(null)}
                    >
                      <strong>Sin herramienta</strong>
                      <span>Solo técnica</span>
                    </button>
                    {DEMO_CAPTURE_TOOLS.map((tool) => {
                      const qty = demoToolsInventory[tool.id] ?? 0;
                      const isPreferred = encounter.preferredToolIds.includes(tool.id);
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          disabled={qty <= 0}
                          className={selectedToolId === tool.id ? 'tool-btn active' : 'tool-btn'}
                          onClick={() => setSelectedToolId(tool.id)}
                        >
                          <strong>
                            {tool.name} {isPreferred ? '★' : ''}
                          </strong>
                          <span>Disponibles: {qty}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    paddingTop: 6,
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    {selectedMethod === 'preparacion_entorno' ? (
                      <span>Acción de calma: reduce la alerta y mejora el próximo intento (+12%).</span>
                    ) : (
                      <span>
                        Probabilidad estimada:{' '}
                        <strong style={{ color: 'var(--accent-gold-bright)', fontSize: 16 }}>
                          {estimatedChance}%
                        </strong>
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn-arcane"
                    onClick={() =>
                      onAttempt(selectedMethod, effectiveTool ? effectiveTool.id : null)
                    }
                  >
                    {selectedMethod === 'preparacion_entorno'
                      ? 'Preparar entorno'
                      : 'Intentar captura'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
