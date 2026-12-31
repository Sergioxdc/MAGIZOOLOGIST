import { useState, type CSSProperties } from 'react';
import { ArrowUpCircle, RefreshCw, Sparkles, UserPlus } from 'lucide-react';
import { HeroScene } from '@/components/ui/HeroScene';
import { PhaseNotice } from '@/components/ui/PhaseNotice';
import { getSpeciesById } from '@/data/creatures';
import { SANCTUARY_FOODS } from '@/data/sanctuary';
import type { FoodTypeId } from '@/core/types';
import {
  computeHabitatEffectiveHarmony,
  evaluateHabitatCompatibility,
  getHabitatFeedingConfig,
} from '@/engines/sanctuary';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { useGameStore } from '@/state/useGameStore';
import { useSanctuaryStore } from '@/state/useSanctuaryStore';
import { CreatureCareModal } from '@/components/sanctuary/CreatureCareModal';
import { IncubationSection } from '@/components/sanctuary/IncubationSection';

export function SanctuaryPage() {
  const ownerId = useGameStore((state) => state.profile.ownerId);
  const sanctuaryName = useGameStore((state) => state.profile.sanctuaryName);
  const collection = useCreaturesStore((state) => state.collection);

  const sanctuaryLevel = useSanctuaryStore((state) => state.level);
  const habitats = useSanctuaryStore((state) => state.habitats);
  const facilities = useSanctuaryStore((state) => state.facilities);
  const demoFoodInventory = useSanctuaryStore((state) => state.demoFoodInventory);
  const lastFeedback = useSanctuaryStore((state) => state.lastFeedback);

  const assignCreature = useSanctuaryStore((state) => state.assignCreature);
  const upgradeHabitat = useSanctuaryStore((state) => state.upgradeHabitat);
  const updateHabitatFeedingConfig = useSanctuaryStore((state) => state.updateHabitatFeedingConfig);
  const processAutoFeedingCycle = useSanctuaryStore((state) => state.processAutoFeedingCycle);
  const refillDemoFoods = useSanctuaryStore((state) => state.refillDemoFoods);

  const [selectedCareCreatureId, setSelectedCareCreatureId] = useState<string | null>(null);
  const [assignDraftByHabitat, setAssignDraftByHabitat] = useState<Record<string, string>>({});

  const totalCapacity = habitats.reduce((sum, h) => sum + h.capacity, 0);
  const assignedIds = new Set(habitats.flatMap((h) => h.residentCreatureIds));
  const totalResidents = assignedIds.size;
  const availableCreatures = collection.filter((c) => !assignedIds.has(c.id));

  const fedHabitatsCount = habitats.filter((h) => getHabitatFeedingConfig(h).isFed).length;

  const selectedCreature = selectedCareCreatureId
    ? collection.find((c) => c.id === selectedCareCreatureId)
    : undefined;
  const selectedHabitat = selectedCreature
    ? habitats.find((h) => h.residentCreatureIds.includes(selectedCreature.id))
    : undefined;

  return (
    <div>
      <HeroScene
        imageSrc={`${import.meta.env.BASE_URL}assets/sanctuary-backdrop.jpg`}
        imageAlt="Panorama del santuario mágico al crepúsculo"
        eyebrow={`Nivel ${sanctuaryLevel} · Refugio Personal`}
        title={sanctuaryName}
        description="Centro principal del juego con distribución fija. Las criaturas se alojan por compatibilidad y la alimentación automatizable por hábitat es el único cuidado básico (si falta alimento, dejan de ganar XP pero continúan trabajando)."
        actions={
          <>
            <button
              type="button"
              className="btn-arcane"
              onClick={() => void processAutoFeedingCycle()}
            >
              <RefreshCw size={15} />
              Procesar alimentación
            </button>
            <button
              type="button"
              className="btn-ghost-arcane"
              onClick={() => void refillDemoFoods()}
            >
              Reponer despensa demo
            </button>
          </>
        }
      />

      <PhaseNotice
        title="Santuario · Documento Maestro v1.0 (§6)"
        description="Sin estadísticas de bienestar, felicidad ni interacciones afectivas obligatorias. La alimentación se configura automáticamente por hábitat y se procesa en tiempo real."
      />

      {lastFeedback && (
        <div className={lastFeedback.ok ? 'feedback-banner' : 'feedback-banner error'}>
          {lastFeedback.message}
        </div>
      )}

      {/* Resumen general del santuario */}
      <div className="sanctuary-stats-strip">
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Nivel del santuario</span>
          <span className="sanctuary-stat-value">Nv. {sanctuaryLevel}</span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Criaturas alojadas</span>
          <span className="sanctuary-stat-value">
            {totalResidents} / {totalCapacity}
          </span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Hábitats alimentados</span>
          <span className="sanctuary-stat-value">
            {fedHabitatsCount} / {habitats.length}
          </span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Instalaciones</span>
          <span className="sanctuary-stat-value">{facilities.length}</span>
        </div>
      </div>

      {/* Hábitats */}
      <div className="section-heading-row">
        <h2 className="section-heading">Hábitats y Recintos</h2>
        <span className="section-caption">
          Pulsa sobre una criatura alojada para gestionar su alimentación o retirarla del recinto
        </span>
      </div>

      <div className="habitat-showcase-grid">
        {habitats.map((habitat) => {
          const residents = habitat.residentCreatureIds
            .map((id) => collection.find((c) => c.id === id))
            .filter((c): c is NonNullable<typeof c> => Boolean(c));
          const harmony = computeHabitatEffectiveHarmony(habitat, residents);
          const isFull = residents.length >= habitat.capacity;
          const selectedDraft =
            assignDraftByHabitat[habitat.id] ?? availableCreatures[0]?.id ?? '';

          const cardStyle = {
            '--habitat-accent': habitat.accentColor,
          } as CSSProperties;

          return (
            <article key={habitat.id} className="habitat-card" style={cardStyle}>
              <div className="habitat-banner" style={{ background: habitat.gradientBg }}>
                <div className="habitat-banner-top">
                  <h3 className="habitat-name">{habitat.name}</h3>
                  <span className="level-pill">
                    Nv. {habitat.upgradeLevel} · {residents.length}/{habitat.capacity}
                  </span>
                </div>
                <div className="habitat-ambient">{habitat.ambientConditions}</div>
                <div style={{ fontSize: 11.5, color: habitat.accentColor, fontWeight: 600 }}>
                  Armonía ambiental: {harmony}%
                </div>
              </div>

              <div className="habitat-body">
                <p className="arcane-card-text">{habitat.description}</p>

                <div className="resident-list">
                  {residents.length === 0 ? (
                    <div
                      style={{
                        fontSize: 12.5,
                        color: 'var(--text-muted)',
                        padding: '10px 12px',
                        border: '1px dashed rgba(255,255,255,0.14)',
                        borderRadius: 10,
                      }}
                    >
                      Sin criaturas alojadas en este recinto.
                    </div>
                  ) : (
                    residents.map((resident) => {
                      const species = getSpeciesById(resident.speciesId);
                      const compat = evaluateHabitatCompatibility(habitat, resident.speciesId);
                      const feedingCfg = getHabitatFeedingConfig(habitat);
                      return (
                        <button
                          key={resident.id}
                          type="button"
                          className="resident-chip"
                          onClick={() => setSelectedCareCreatureId(resident.id)}
                        >
                          {species && (
                            <img
                              src={species.illustrationSrc}
                              alt={resident.speciesName}
                              className="resident-avatar"
                              style={
                                resident.isVariocolor
                                  ? { filter: species.variocolorFilter }
                                  : undefined
                              }
                            />
                          )}
                          <div className="resident-info">
                            <div className="resident-name-row">
                              <span className={resident.isVariocolor ? 'variocolor-name' : ''}>
                                {resident.nickname ?? resident.speciesName}
                              </span>
                              {resident.isVariocolor && (
                                <Sparkles size={12} color="#ffe08a" />
                              )}
                              <span
                                style={{
                                  marginLeft: 'auto',
                                  fontSize: 10.5,
                                  color:
                                    compat.level === 'ideal'
                                      ? 'var(--accent-teal)'
                                      : compat.level === 'compatible'
                                        ? 'var(--text-muted)'
                                        : '#f29e74',
                                }}
                              >
                                {compat.label}
                              </span>
                            </div>
                            <div className="resident-mini-bars">
                              <span>Nv. {resident.level}</span>
                              <span style={{ color: feedingCfg.isFed ? 'var(--accent-teal)' : '#f29e74' }}>
                                {feedingCfg.isFed ? 'Alimentada' : 'Sin alimento · sin XP'}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Alimentación automatizable por hábitat (Documento Maestro §6.4) */}
                {(() => {
                  const cfg = getHabitatFeedingConfig(habitat);
                  return (
                    <div
                      className="detail-item-box"
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={cfg.autoFeedEnabled}
                          onChange={(e) =>
                            void updateHabitatFeedingConfig(habitat.id, {
                              autoFeedEnabled: e.target.checked,
                            })
                          }
                        />
                        Auto-alimentación
                      </label>
                      <select
                        className="filter-select"
                        style={{ fontSize: 11.5, padding: '4px 8px' }}
                        aria-label={`Alimento automático para ${habitat.name}`}
                        value={cfg.foodId}
                        onChange={(e) =>
                          void updateHabitatFeedingConfig(habitat.id, {
                            foodId: e.target.value as FoodTypeId,
                          })
                        }
                      >
                        {SANCTUARY_FOODS.map((food) => (
                          <option key={food.id} value={food.id}>
                            {food.name} ({demoFoodInventory[food.id] ?? 0})
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })()}

                <div className="habitat-assign-row">
                  <select
                    className="filter-select"
                    style={{ flex: 1, minWidth: 130 }}
                    aria-label={`Elegir criatura para ${habitat.name}`}
                    value={selectedDraft}
                    disabled={isFull || availableCreatures.length === 0}
                    onChange={(e) =>
                      setAssignDraftByHabitat((prev) => ({
                        ...prev,
                        [habitat.id]: e.target.value,
                      }))
                    }
                  >
                    {availableCreatures.length === 0 ? (
                      <option value="">Sin disponibles</option>
                    ) : (
                      availableCreatures.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nickname ?? c.speciesName} ({c.speciesName})
                        </option>
                      ))
                    )}
                  </select>

                  <button
                    type="button"
                    className="btn-arcane"
                    style={{ padding: '7px 11px', fontSize: 12 }}
                    disabled={isFull || !selectedDraft}
                    onClick={() => void assignCreature(habitat.id, selectedDraft, ownerId)}
                  >
                    <UserPlus size={14} />
                    Asignar
                  </button>

                  <button
                    type="button"
                    className="btn-ghost-arcane"
                    style={{ padding: '7px 10px', fontSize: 12 }}
                    title="Ampliar capacidad y armonía del hábitat"
                    onClick={() => void upgradeHabitat(habitat.id)}
                  >
                    <ArrowUpCircle size={14} />
                    Mejorar
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Sistema independiente de Huevos e Incubación (Fase 6) */}
      <IncubationSection />

      {/* Instalaciones registradas del santuario */}
      <div className="section-heading-row">
        <h2 className="section-heading">Instalaciones del Santuario</h2>
        <span className="section-caption">
          Las incubadoras permanecen independientes de las colas Idle
        </span>
      </div>

      <div className="card-grid-3">
        {facilities.map((facility) => (
          <article key={facility.id} className="arcane-card">
            <div className="arcane-card-top">
              <span className="arcane-card-title">{facility.name}</span>
              <span className={facility.id === 'incubadoras' ? 'badge-phase' : 'badge-phase gold'}>
                {facility.statusLabel}
              </span>
            </div>
            <p className="arcane-card-text">{facility.description}</p>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              Nv. {facility.level} · {facility.note}
            </div>
          </article>
        ))}
      </div>

      {selectedCreature && selectedHabitat && (
        <CreatureCareModal
          creature={selectedCreature}
          habitat={selectedHabitat}
          onClose={() => setSelectedCareCreatureId(null)}
        />
      )}
    </div>
  );
}
