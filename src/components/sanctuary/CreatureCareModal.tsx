import { createPortal } from 'react-dom';
import { useState, type CSSProperties } from 'react';
import { LogOut, Sparkles, Utensils, X } from 'lucide-react';
import type {
  CreatureInstance,
  FoodTypeId,
  SanctuaryHabitat,
} from '@/core/types';
import { RARITY_META, getSpeciesById } from '@/data/creatures';
import { SANCTUARY_FOODS } from '@/data/sanctuary';
import {
  evaluateHabitatCompatibility,
  getHabitatFeedingConfig,
} from '@/engines/sanctuary';
import { useSanctuaryStore } from '@/state/useSanctuaryStore';
import { VariocolorSparkles } from '@/components/creatures/VariocolorSparkles';

interface CreatureCareModalProps {
  creature: CreatureInstance;
  habitat: SanctuaryHabitat;
  onClose: () => void;
}

export function CreatureCareModal({
  creature,
  habitat,
  onClose,
}: CreatureCareModalProps) {
  const [selectedFood, setSelectedFood] = useState<FoodTypeId>('frutas');
  const demoFoodInventory = useSanctuaryStore((state) => state.demoFoodInventory);
  const careHistory = useSanctuaryStore((state) => state.careHistory);
  const lastFeedback = useSanctuaryStore((state) => state.lastFeedback);
  const feedCreature = useSanctuaryStore((state) => state.feedCreature);
  const removeCreature = useSanctuaryStore((state) => state.removeCreature);

  const species = getSpeciesById(creature.speciesId);
  const rarity = RARITY_META[creature.rarity];
  const compat = evaluateHabitatCompatibility(habitat, creature.speciesId);
  const feedingConfig = getHabitatFeedingConfig(habitat);

  const creatureLogs = careHistory.filter((item) => item.creatureId === creature.id).slice(0, 4);

  const modalStyle = {
    '--rarity-border': rarity.borderColor,
    '--rarity-glow': rarity.glowColor,
    '--rarity-color': rarity.color,
  } as CSSProperties;

  const handleRemove = async () => {
    await removeCreature(creature.id);
    onClose();
  };

  return createPortal(
    <div
      className="creature-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Cuidados de ${creature.nickname ?? creature.speciesName}`}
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
                  alt={creature.speciesName}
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
                <strong>Hábitat actual: {habitat.name}</strong>
                <span>
                  Compatibilidad:{' '}
                  <b
                    style={{
                      color:
                        compat.level === 'ideal'
                          ? 'var(--accent-teal)'
                          : compat.level === 'compatible'
                            ? 'var(--accent-gold-bright)'
                            : '#f29e74',
                    }}
                  >
                    {compat.label}
                  </b>
                </span>
              </div>

              <div className="detail-item-box">
                <strong>Estado de alimentación</strong>
                <span>
                  {feedingConfig.isFed
                    ? 'Alimentada · gana experiencia con normalidad'
                    : 'Sin alimento suficiente · no gana XP, pero puede seguir trabajando'}
                </span>
              </div>

              <button
                type="button"
                className="btn-ghost-arcane"
                style={{ justifyContent: 'center' }}
                onClick={() => void handleRemove()}
              >
                <LogOut size={15} />
                Retirar del hábitat
              </button>
            </div>
          </div>

          <div className="creature-modal-content">
            <div className="creature-modal-header">
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 4 }}>
                  {creature.speciesName} · Nv. {creature.level}
                </div>
                <h2
                  className={creature.isVariocolor ? 'variocolor-name' : ''}
                  style={{ fontSize: 27, lineHeight: 1.15 }}
                >
                  {creature.nickname ?? creature.speciesName}
                </h2>
                <div style={{ fontSize: 12.5, color: 'var(--accent-teal)', marginTop: 3 }}>
                  {feedingConfig.isFed
                    ? 'Alimentada en su hábitat · progresión normal'
                    : 'Pendiente de alimento · continúa trabajando sin ganar XP'}
                </div>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={onClose}
                aria-label="Cerrar cuidados"
              >
                <X size={18} />
              </button>
            </div>

            {lastFeedback && (
              <div className={lastFeedback.ok ? 'feedback-banner' : 'feedback-banner error'} style={{ marginBottom: 0 }}>
                {lastFeedback.message}
              </div>
            )}

            {/* Alimentación manual o complemento al ciclo automático */}
            <div>
              <div className="detail-section-title">Alimentación (único cuidado básico · §6.4)</div>
              <div className="tool-selector-grid" style={{ marginBottom: 8 }}>
                {SANCTUARY_FOODS.map((food) => {
                  const qty = demoFoodInventory[food.id] ?? 0;
                  const preferred = food.preferredSpeciesIds.includes(creature.speciesId);
                  return (
                    <button
                      key={food.id}
                      type="button"
                      disabled={qty <= 0}
                      className={selectedFood === food.id ? 'tool-btn active' : 'tool-btn'}
                      onClick={() => setSelectedFood(food.id)}
                    >
                      <strong>
                        {food.name} {preferred ? '★' : ''}
                      </strong>
                      <span>Cant.: {qty}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                className="btn-arcane"
                disabled={(demoFoodInventory[selectedFood] ?? 0) <= 0}
                onClick={() => void feedCreature(creature.id, selectedFood)}
              >
                <Utensils size={15} />
                Alimentar ejemplar
              </button>
            </div>

            {creatureLogs.length > 0 && (
              <div>
                <div className="detail-section-title">Historial reciente</div>
                <div className="detail-chip-list">
                  {creatureLogs.map((log) => (
                    <div key={log.id} className="detail-item-box">
                      <span>{log.note}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
