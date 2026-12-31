import { useState } from 'react';
import { Lock, Map } from 'lucide-react';
import { PhaseNotice } from '@/components/ui/PhaseNotice';
import { WORLD_REGIONS, getRegionById } from '@/data/exploration';
import { evaluateRegionUnlock } from '@/engines/exploration';
import { useExplorationStore } from '@/state/useExplorationStore';
import { RegionMapView } from '@/components/exploration/RegionMapView';

export function ExplorationPage() {
  const [activeRegionId, setActiveRegionId] = useState<string | null>(null);
  const discoveredZoneIds = useExplorationStore((state) => state.discoveredZoneIds);
  const investigatedClueIds = useExplorationStore((state) => state.investigatedClueIds);

  const activeRegion = activeRegionId ? getRegionById(activeRegionId) : undefined;

  if (activeRegion && activeRegion.isImplemented) {
    return (
      <RegionMapView
        region={activeRegion}
        onBack={() => setActiveRegionId(null)}
      />
    );
  }

  return (
    <div>
      <PhaseNotice
        title="Fase 3 activa — Exploración, Rastreo y Captura"
        description="El Bosque de los Susurros está completamente explorable con 5 zonas interactivas, pistas, encuentros y captura integrada con el motor de criaturas de la Fase 2. Las otras 5 regiones quedan registradas y bloqueadas."
      />

      <div className="section-heading-row">
        <h2 className="section-heading">Las 6 Regiones del Mundo</h2>
        <span className="section-caption">
          Selecciona el Bosque de los Susurros para abrir su mapa interactivo
        </span>
      </div>

      <div className="region-grid">
        {WORLD_REGIONS.map((region) => {
          const isUnlocked = evaluateRegionUnlock(region, {
            discoveredZoneIds,
            investigatedClueIds,
          });

          return (
            <button
              key={region.id}
              type="button"
              disabled={!isUnlocked}
              className={isUnlocked ? 'region-card unlocked' : 'region-card locked'}
              onClick={() => isUnlocked && setActiveRegionId(region.id)}
            >
              <div
                className="region-banner"
                style={{
                  backgroundImage: region.illustrationSrc
                    ? `url(${region.illustrationSrc})`
                    : region.gradientBg,
                }}
              >
                <div className="region-banner-scrim" />
                <div className="region-banner-content">
                  <span className={isUnlocked ? 'badge-phase' : 'badge-phase gold'}>
                    {isUnlocked ? (
                      <>
                        <Map size={11} /> Explorable
                      </>
                    ) : (
                      <>
                        <Lock size={11} /> Bloqueada
                      </>
                    )}
                  </span>
                  <span className="level-pill">{region.difficultyLabel}</span>
                </div>
              </div>

              <div className="region-card-body">
                <span className="arcane-card-title">{region.name}</span>
                <p className="arcane-card-text">{region.description}</p>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 'auto' }}>
                  {isUnlocked
                    ? `Zonas descubiertas: ${discoveredZoneIds.length}/5`
                    : `Requisito: ${region.unlockRequirement?.label ?? 'Próximas fases'}`}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
