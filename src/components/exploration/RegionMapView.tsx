import { useState, type CSSProperties } from 'react';
import { ArrowLeft, Compass, Eye, Footprints, MapPin, RefreshCw, Sparkles } from 'lucide-react';
import type { WorldRegion } from '@/core/types';
import { BOSQUE_ZONES, getZoneById } from '@/data/exploration';
import { getSpeciesById } from '@/data/creatures';
import { useExplorationStore } from '@/state/useExplorationStore';
import { useGameStore } from '@/state/useGameStore';
import { EncounterModal } from './EncounterModal';

interface RegionMapViewProps {
  region: WorldRegion;
  onBack: () => void;
}

const ZONE_CONNECTIONS: readonly [string, string][] = [
  ['claro-linternas', 'arboleda-antigua'],
  ['claro-linternas', 'sendero-raices'],
  ['arboleda-antigua', 'lago-escondido'],
  ['sendero-raices', 'gruta-musgosa'],
  ['lago-escondido', 'gruta-musgosa'],
];

export function RegionMapView({ region, onBack }: RegionMapViewProps) {
  const [selectedZoneId, setSelectedZoneId] = useState(BOSQUE_ZONES[0].id);
  const ownerId = useGameStore((state) => state.profile.ownerId);

  const discoveredZoneIds = useExplorationStore((state) => state.discoveredZoneIds);
  const foundClueIds = useExplorationStore((state) => state.foundClueIds);
  const investigatedClueIds = useExplorationStore((state) => state.investigatedClueIds);
  const discoveredSecretIds = useExplorationStore((state) => state.discoveredSecretIds);
  const explorationsCount = useExplorationStore((state) => state.explorationsCount);
  const demoToolsInventory = useExplorationStore((state) => state.demoToolsInventory);
  const activeEncounter = useExplorationStore((state) => state.activeEncounter);
  const lastCapturedCreature = useExplorationStore((state) => state.lastCapturedCreature);
  const recentLogs = useExplorationStore((state) => state.recentLogs);

  const selectZone = useExplorationStore((state) => state.selectZone);
  const exploreZone = useExplorationStore((state) => state.exploreZone);
  const investigateClue = useExplorationStore((state) => state.investigateClue);
  const triggerDemoEncounter = useExplorationStore((state) => state.triggerDemoEncounter);
  const attemptCapture = useExplorationStore((state) => state.attemptCapture);
  const dismissEncounter = useExplorationStore((state) => state.dismissEncounter);
  const refillDemoTools = useExplorationStore((state) => state.refillDemoTools);

  const selectedZone = getZoneById(selectedZoneId) ?? BOSQUE_ZONES[0];
  const secretDiscovered = discoveredSecretIds.includes(selectedZone.secretPlace.id);

  const handleSelectZone = (zoneId: string) => {
    setSelectedZoneId(zoneId);
    void selectZone(zoneId);
  };

  return (
    <div>
      <div className="section-heading-row" style={{ alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn-ghost-arcane" onClick={onBack}>
            <ArrowLeft size={15} />
            Regiones
          </button>
          <div>
            <h2 className="section-heading">{region.name}</h2>
            <p className="section-caption">{region.subtitle}</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="status-pill gold">
            Zonas: {discoveredZoneIds.length}/{BOSQUE_ZONES.length}
          </span>
          <span className="status-pill">
            Pistas investigadas: {investigatedClueIds.length}
          </span>
          <span className="status-pill">
            Exploraciones: {explorationsCount}
          </span>
        </div>
      </div>

      {/* Mapa ilustrado interactivo */}
      <div className="interactive-map-shell">
        <img
          className="interactive-map-bg"
          src={region.illustrationSrc ?? `${import.meta.env.BASE_URL}assets/exploration-backdrop.jpg`}
          alt={`Mapa ilustrado de ${region.name}`}
        />
        <div className="interactive-map-scrim" />

        <svg className="map-paths-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {ZONE_CONNECTIONS.map(([fromId, toId]) => {
            const from = getZoneById(fromId);
            const to = getZoneById(toId);
            if (!from || !to) return null;
            return (
              <line
                key={`${fromId}-${toId}`}
                x1={from.mapX}
                y1={from.mapY}
                x2={to.mapX}
                y2={to.mapY}
                stroke="rgba(242, 217, 152, 0.45)"
                strokeWidth="0.45"
                strokeDasharray="1.4 1.2"
              />
            );
          })}
        </svg>

        {BOSQUE_ZONES.map((zone) => {
          const isActive = zone.id === selectedZone.id;
          const pinStyle = {
            left: `${zone.mapX}%`,
            top: `${zone.mapY}%`,
            '--pin-color': zone.accentColor,
          } as CSSProperties;

          return (
            <button
              key={zone.id}
              type="button"
              className={isActive ? 'map-zone-pin active' : 'map-zone-pin'}
              style={pinStyle}
              onClick={() => handleSelectZone(zone.id)}
              aria-label={`Seleccionar zona ${zone.name}`}
            >
              <span className="map-pin-orb">
                <MapPin size={16} />
              </span>
              <span className="map-pin-label">{zone.name}</span>
            </button>
          );
        })}
      </div>

      {/* Detalle de la zona seleccionada + Rastreo */}
      <div className="zone-detail-grid">
        <article className="arcane-card" style={{ borderColor: selectedZone.accentColor }}>
          <div className="arcane-card-top">
            <span className="arcane-card-title" style={{ fontSize: 18 }}>
              {selectedZone.name}
            </span>
            <span className="badge-phase gold">Dificultad: {selectedZone.difficultyLabel}</span>
          </div>
          <p className="arcane-card-text">{selectedZone.description}</p>

          <div className="detail-item-box">
            <strong>Recursos observables</strong>
            <span>{selectedZone.resourceNames.join(' · ')}</span>
          </div>

          <div className="detail-item-box">
            <strong>Lugar secreto</strong>
            <span>
              {secretDiscovered
                ? `${selectedZone.secretPlace.name}: ${selectedZone.secretPlace.description}`
                : 'Todavía oculto — explora esta zona para descubrirlo.'}
            </span>
          </div>

          {selectedZone.nestNote && (
            <div className="detail-item-box">
              <strong>Nidos y refugios</strong>
              <span>{selectedZone.nestNote}</span>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 6 }}>
            <button
              type="button"
              className="btn-arcane"
              onClick={() => void exploreZone(selectedZone.id)}
            >
              <Compass size={16} />
              Explorar zona
            </button>

            <button
              type="button"
              className="btn-ghost-arcane"
              onClick={() => void triggerDemoEncounter(selectedZone.id)}
            >
              <Eye size={15} />
              Forzar encuentro (prueba)
            </button>

            <button
              type="button"
              className="btn-ghost-arcane"
              onClick={() =>
                void triggerDemoEncounter(
                  selectedZone.id,
                  selectedZone.encounterPool[0].speciesId,
                  true
                )
              }
            >
              <Sparkles size={15} />
              Encuentro variocolor (prueba)
            </button>
          </div>
        </article>

        <article className="arcane-card">
          <div className="arcane-card-top">
            <span className="arcane-card-title">Rastreo y Pistas</span>
            <Footprints size={16} color="var(--accent-teal)" />
          </div>

          <div className="detail-chip-list">
            {selectedZone.clues.map((clue) => {
              const isFound = foundClueIds.includes(clue.id);
              const isInvestigated = investigatedClueIds.includes(clue.id);
              const hinted = getSpeciesById(clue.hintedSpeciesId);

              return (
                <div
                  key={clue.id}
                  className={isInvestigated ? 'clue-card investigated' : 'clue-card'}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>
                      {isFound ? clue.title : 'Pista sin localizar'}
                    </strong>
                    <span className="badge-phase" style={{ fontSize: 10 }}>
                      {isInvestigated ? 'Investigada' : isFound ? 'Encontrada' : 'Oculta'}
                    </span>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {isInvestigated
                      ? `${clue.investigatedText} (Relacionada con ${hinted?.name ?? 'especie desconocida'}).`
                      : isFound
                        ? clue.discoveryText
                        : 'Explora esta zona para encontrar indicios de las criaturas cercanas.'}
                  </p>
                  {isFound && !isInvestigated && (
                    <button
                      type="button"
                      className="btn-arcane"
                      style={{ width: 'fit-content', padding: '5px 11px', fontSize: 12, marginTop: 4 }}
                      onClick={() => void investigateClue(selectedZone.id, clue.id)}
                    >
                      Investigar pista
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
            <button
              type="button"
              className="btn-ghost-arcane"
              style={{ padding: '6px 10px', fontSize: 12 }}
              onClick={() => void refillDemoTools()}
            >
              <RefreshCw size={13} />
              Rellenar útiles demo
            </button>
          </div>
        </article>
      </div>

      {/* Registro reciente de exploración */}
      {recentLogs.length > 0 && (
        <article className="arcane-card">
          <div className="arcane-card-top">
            <span className="arcane-card-title">Diario reciente de exploración</span>
            <span className="section-caption">Persistente en StorageAdapter</span>
          </div>
          <div className="detail-chip-list">
            {recentLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="detail-item-box">
                <strong>{log.title}</strong>
                <span>{log.detail}</span>
              </div>
            ))}
          </div>
        </article>
      )}

      {activeEncounter && (
        <EncounterModal
          encounter={activeEncounter}
          demoToolsInventory={demoToolsInventory}
          capturedCreature={lastCapturedCreature}
          onAttempt={(methodId, toolId) =>
            void attemptCapture(methodId, toolId, ownerId)
          }
          onDismiss={() => void dismissEncounter()}
        />
      )}
    </div>
  );
}
