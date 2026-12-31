import { useState, type CSSProperties } from 'react';
import { Lock, Sparkles } from 'lucide-react';
import type { CreatureSpecies } from '@/core/types';
import { INITIAL_SPECIES, RARITY_META } from '@/data/creatures';
import { getBestiarySummary } from '@/engines/creatures';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { VariocolorSparkles } from './VariocolorSparkles';
import { BestiarySpeciesModal } from './BestiarySpeciesModal';

export function BestiaryView() {
  const bestiary = useCreaturesStore((state) => state.bestiary);
  const summary = getBestiarySummary(INITIAL_SPECIES, bestiary);
  const [selectedSpecies, setSelectedSpecies] = useState<CreatureSpecies | null>(null);

  return (
    <div>
      {/* Resumen de progreso del bestiario */}
      <div className="bestiary-progress-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 className="section-heading">Progreso del Bestiario</h2>
            <p className="section-caption">
              Las especies desconocidas permanecen ocultas hasta que descubras tu primer ejemplar.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="status-pill gold">
              Especies: {summary.speciesDiscovered}/{summary.totalSpecies}
            </span>
            <span className="status-pill">
              Normal: {summary.normalDiscovered}/{summary.totalSpecies}
            </span>
            <span className="status-pill">
              Variocolor: {summary.variocolorDiscovered}/{summary.totalSpecies}
            </span>
          </div>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${summary.discoveryPercent}%` }} />
        </div>
      </div>

      <div className="creature-grid">
        {INITIAL_SPECIES.map((species) => {
          const entry = bestiary[species.id] ?? {
            speciesId: species.id,
            speciesDiscovered: false,
            normalDiscovered: false,
            variocolorDiscovered: false,
          };
          const isDiscovered = entry.speciesDiscovered;
          const rarity = RARITY_META[species.rarity];
          const showShinyPreview = isDiscovered && !entry.normalDiscovered && entry.variocolorDiscovered;

          const cardStyle = isDiscovered
            ? ({
                '--rarity-border': rarity.borderColor,
                '--rarity-glow': rarity.glowColor,
                '--rarity-color': rarity.color,
              } as CSSProperties)
            : ({
                '--rarity-border': 'rgba(255, 255, 255, 0.14)',
                '--rarity-glow': 'transparent',
                '--rarity-color': 'var(--text-muted)',
              } as CSSProperties);

          return (
            <button
              key={species.id}
              type="button"
              className={`creature-card ${showShinyPreview ? 'variocolor' : ''}`}
              style={cardStyle}
              disabled={!isDiscovered}
              onClick={() => isDiscovered && setSelectedSpecies(species)}
            >
              <div className="creature-art-wrap">
                <img
                  className={`creature-art-img ${!isDiscovered ? 'silhouette' : ''}`}
                  src={species.illustrationSrc}
                  alt={isDiscovered ? species.name : 'Especie desconocida'}
                  style={showShinyPreview ? { filter: species.variocolorFilter } : undefined}
                />
                {showShinyPreview && <VariocolorSparkles />}
                {!isDiscovered && <div className="creature-unknown-mark">???</div>}
                <div className="creature-art-overlay" />
                <div className="creature-badges-top">
                  <span className="rarity-pill">
                    {isDiscovered ? rarity.label : 'Desconocida'}
                  </span>
                  <span className="level-pill">
                    #{String(species.codexNumber).padStart(3, '0')}
                  </span>
                </div>
              </div>

              <div className="creature-card-body">
                <div className={`creature-card-name ${showShinyPreview ? 'variocolor-name' : ''}`}>
                  {isDiscovered ? species.name : 'Especie sin descubrir'}
                </div>
                <div className="creature-card-subtitle">
                  {isDiscovered ? species.title : 'Información oculta en el códice'}
                </div>

                <div className="discovery-indicators">
                  <span className={`discovery-chip ${entry.normalDiscovered ? 'found' : ''}`}>
                    {entry.normalDiscovered ? 'Normal ✓' : <><Lock size={9} style={{ display: 'inline' }} /> Normal</>}
                  </span>
                  <span className={`discovery-chip ${entry.variocolorDiscovered ? 'found-shiny' : ''}`}>
                    {entry.variocolorDiscovered ? (
                      <>
                        <Sparkles size={9} style={{ display: 'inline' }} /> Variocolor ✓
                      </>
                    ) : (
                      <>
                        <Lock size={9} style={{ display: 'inline' }} /> Variocolor
                      </>
                    )}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {selectedSpecies && (
        <BestiarySpeciesModal
          species={selectedSpecies}
          discovery={
            bestiary[selectedSpecies.id] ?? {
              speciesId: selectedSpecies.id,
              speciesDiscovered: true,
              normalDiscovered: true,
              variocolorDiscovered: false,
            }
          }
          onClose={() => setSelectedSpecies(null)}
        />
      )}
    </div>
  );
}
