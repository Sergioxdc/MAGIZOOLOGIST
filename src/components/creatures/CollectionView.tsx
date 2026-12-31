import { useMemo, useState, type CSSProperties } from 'react';
import { GitCompareArrows, Plus, RotateCcw, Sparkles, Star } from 'lucide-react';
import type { CreatureInstance, DiscoveryRarity } from '@/core/types';
import {
  INITIAL_SPECIES,
  RARITY_LIST,
  RARITY_META,
  getSpeciesById,
} from '@/data/creatures';
import {
  filterAndSortCollection,
  getEffectiveCharacteristics,
  type CollectionSortKey,
  type ConditionFilter,
} from '@/engines/creatures';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { useGameStore } from '@/state/useGameStore';
import { VariocolorSparkles } from './VariocolorSparkles';
import { CreatureDetailModal } from './CreatureDetailModal';

const FAVORITES_STORAGE_KEY = 'magizoologist-favorites-v1';

function loadFavoriteIds(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function CollectionView() {
  const collection = useCreaturesStore((state) => state.collection);
  const grantXp = useCreaturesStore((state) => state.grantExperienceToCreature);
  const addDemoSpecimen = useCreaturesStore((state) => state.addDemoSpecimen);
  const resetDemoData = useCreaturesStore((state) => state.resetDemoData);
  const ownerId = useGameStore((state) => state.profile.ownerId);

  const [searchTerm, setSearchTerm] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('todas');
  const [rarityFilter, setRarityFilter] = useState<DiscoveryRarity | 'todas'>('todas');
  const [conditionFilter, setConditionFilter] = useState<ConditionFilter>('todas');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [minLevel, setMinLevel] = useState(1);
  const [sortBy, setSortBy] = useState<CollectionSortKey>('nivel');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteIds());
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const [demoSpeciesId, setDemoSpeciesId] = useState('lunacorno');
  const [demoShiny, setDemoShiny] = useState(false);

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignorar si almacenamiento lleno
      }
      return next;
    });
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const filtered = useMemo(() => {
    const base = filterAndSortCollection(collection, {
      speciesId: speciesFilter,
      rarity: rarityFilter,
      condition: conditionFilter,
      minLevel,
      sortBy,
    });
    const q = searchTerm.trim().toLowerCase();
    return base.filter((c) => {
      if (onlyFavorites && !favoriteIds.includes(c.id)) return false;
      if (!q) return true;
      const hay = [
        c.nickname ?? '',
        c.speciesName,
        ...c.naturalAbilities.map((a) => a.name),
        ...c.specialties.map((s) => s.name),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [
    collection,
    speciesFilter,
    rarityFilter,
    conditionFilter,
    minLevel,
    sortBy,
    searchTerm,
    onlyFavorites,
    favoriteIds,
  ]);

  const compareCreatures = compareIds
    .map((id) => collection.find((c) => c.id === id))
    .filter((c): c is CreatureInstance => Boolean(c));

  const selectedCreature: CreatureInstance | undefined = selectedId
    ? collection.find((c) => c.id === selectedId)
    : undefined;

  return (
    <div>
      {/* Barra de filtros combinables y búsqueda (§4.3) */}
      <div className="filters-panel">
        <div className="filter-field">
          <label htmlFor="filter-search" className="filter-label">
            Buscar
          </label>
          <input
            id="filter-search"
            type="text"
            className="filter-select"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Nombre, especie, habilidad..."
          />
        </div>

        <div className="filter-field">
          <label htmlFor="filter-species" className="filter-label">
            Especie
          </label>
          <select
            id="filter-species"
            className="filter-select"
            value={speciesFilter}
            onChange={(e) => setSpeciesFilter(e.target.value)}
          >
            <option value="todas">Todas las especies</option>
            {INITIAL_SPECIES.map((sp) => (
              <option key={sp.id} value={sp.id}>
                {sp.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-rarity" className="filter-label">
            Rareza
          </label>
          <select
            id="filter-rarity"
            className="filter-select"
            value={rarityFilter}
            onChange={(e) => setRarityFilter(e.target.value as DiscoveryRarity | 'todas')}
          >
            <option value="todas">Todas las rarezas</option>
            {RARITY_LIST.map((r) => (
              <option key={r} value={r}>
                {RARITY_META[r].label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-condition" className="filter-label">
            Condición
          </label>
          <select
            id="filter-condition"
            className="filter-select"
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value as ConditionFilter)}
          >
            <option value="todas">Normal y Variocolor</option>
            <option value="normal">Solo normales</option>
            <option value="variocolor">Solo variocolor</option>
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-level" className="filter-label">
            Nivel mínimo
          </label>
          <select
            id="filter-level"
            className="filter-select"
            value={minLevel}
            onChange={(e) => setMinLevel(Number(e.target.value))}
          >
            <option value={1}>Nv. 1+</option>
            <option value={4}>Nv. 4+</option>
            <option value={5}>Nv. 5+</option>
            <option value={7}>Nv. 7+</option>
            <option value={8}>Nv. 8+</option>
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="sort-by" className="filter-label">
            Ordenar por
          </label>
          <select
            id="sort-by"
            className="filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as CollectionSortKey)}
          >
            <option value="nivel">Nivel (mayor a menor)</option>
            <option value="rareza">Rareza (mayor a menor)</option>
            <option value="nombre">Nombre (A–Z)</option>
          </select>
        </div>

        <div className="filter-field" style={{ justifyContent: 'flex-end' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, cursor: 'pointer', paddingBottom: 6 }}>
            <input
              type="checkbox"
              checked={onlyFavorites}
              onChange={(e) => setOnlyFavorites(e.target.checked)}
            />
            Solo favoritos ({favoriteIds.length})
          </label>
        </div>
      </div>

      {/* Comparación rápida lado a lado (§4.5) */}
      {compareCreatures.length > 0 && (
        <div className="arcane-card" style={{ marginBottom: 16 }}>
          <div className="arcane-card-top">
            <span className="arcane-card-title">
              <GitCompareArrows size={15} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
              Comparativa de ejemplares ({compareCreatures.length}/2)
            </span>
            <button
              type="button"
              className="btn-ghost-arcane"
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              onClick={() => setCompareIds([])}
            >
              Limpiar
            </button>
          </div>
          <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            {compareCreatures.map((c) => {
              const st = getEffectiveCharacteristics(c);
              return (
                <div key={c.id} className="detail-item-box">
                  <strong>
                    {c.nickname ?? c.speciesName} · Nv. {c.level} {c.isVariocolor ? '★ ×2' : ''}
                  </strong>
                  <span>
                    FUE {st.fuerza} · RES {st.resistencia} · VEL {st.velocidad} · INT {st.inteligencia} · PER {st.percepcion} · MAG {st.afinidadMagica}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Herramienta explícita de prueba (no es sistema de captura) */}
      <div className="demo-toolbar">
        <span style={{ fontSize: 12.5, color: 'var(--accent-teal)', fontWeight: 600 }}>
          Datos de prueba (sin captura):
        </span>
        <select
          className="filter-select"
          aria-label="Especie de prueba"
          value={demoSpeciesId}
          onChange={(e) => setDemoSpeciesId(e.target.value)}
        >
          {INITIAL_SPECIES.map((sp) => (
            <option key={sp.id} value={sp.id}>
              {sp.name}
            </option>
          ))}
        </select>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={demoShiny}
            onChange={(e) => setDemoShiny(e.target.checked)}
          />
          Variocolor
        </label>
        <button
          type="button"
          className="btn-arcane"
          style={{ padding: '6px 12px', fontSize: 12.5 }}
          onClick={() => void addDemoSpecimen(demoSpeciesId, demoShiny, ownerId)}
        >
          <Plus size={14} />
          Añadir ejemplar demo
        </button>
        <button
          type="button"
          className="btn-ghost-arcane"
          style={{ padding: '6px 12px', fontSize: 12.5, marginLeft: 'auto' }}
          onClick={() => void resetDemoData(ownerId)}
        >
          <RotateCcw size={13} />
          Reiniciar demo
        </button>
      </div>

      <div className="section-heading-row">
        <h2 className="section-heading">Ejemplares en tu colección</h2>
        <span className="section-caption">
          Mostrando {filtered.length} de {collection.length} ejemplares
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="arcane-card" style={{ textAlign: 'center', padding: 36 }}>
          <p className="arcane-card-text">
            Ningún ejemplar coincide con los filtros actuales.
          </p>
        </div>
      ) : (
        <div className="creature-grid">
          {filtered.map((creature) => {
            const species = getSpeciesById(creature.speciesId);
            const rarity = RARITY_META[creature.rarity];
            const stats = getEffectiveCharacteristics(creature);
            const cardStyle = {
              '--rarity-border': rarity.borderColor,
              '--rarity-glow': rarity.glowColor,
              '--rarity-color': rarity.color,
            } as CSSProperties;

            return (
              <button
                key={creature.id}
                type="button"
                className={creature.isVariocolor ? 'creature-card variocolor' : 'creature-card'}
                style={cardStyle}
                onClick={() => setSelectedId(creature.id)}
              >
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
                    <span className="level-pill">Nv. {creature.level}</span>
                  </div>
                </div>

                <div className="creature-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span className={`creature-card-name ${creature.isVariocolor ? 'variocolor-name' : ''}`}>
                      {creature.nickname ?? creature.speciesName}
                    </span>
                    {creature.isVariocolor && (
                      <span className="shiny-pill">
                        <Sparkles size={10} />
                        ×2
                      </span>
                    )}
                  </div>
                  <div className="creature-card-subtitle">
                    {creature.speciesName} · {creature.specialties[0]?.name ?? 'General'}
                  </div>

                  <div style={{ display: 'flex', gap: 6, marginTop: 4, marginBottom: 6 }}>
                    <span
                      role="button"
                      tabIndex={0}
                      className={favoriteIds.includes(creature.id) ? 'discovery-chip found' : 'discovery-chip'}
                      style={{ cursor: 'pointer', fontSize: 10.5 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(creature.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleFavorite(creature.id);
                        }
                      }}
                    >
                      <Star size={10} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 3 }} />
                      {favoriteIds.includes(creature.id) ? 'Favorita' : 'Favorito'}
                    </span>
                    <span
                      role="button"
                      tabIndex={0}
                      className={compareIds.includes(creature.id) ? 'discovery-chip found' : 'discovery-chip'}
                      style={{ cursor: 'pointer', fontSize: 10.5 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCompare(creature.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleCompare(creature.id);
                        }
                      }}
                    >
                      <GitCompareArrows size={10} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 3 }} />
                      {compareIds.includes(creature.id) ? 'Comparando' : 'Comparar'}
                    </span>
                  </div>

                  <div className="creature-mini-stats">
                    <div className="mini-stat"><span>FUE</span><strong>{stats.fuerza}</strong></div>
                    <div className="mini-stat"><span>VEL</span><strong>{stats.velocidad}</strong></div>
                    <div className="mini-stat"><span>PER</span><strong>{stats.percepcion}</strong></div>
                    <div className="mini-stat"><span>RES</span><strong>{stats.resistencia}</strong></div>
                    <div className="mini-stat"><span>INT</span><strong>{stats.inteligencia}</strong></div>
                    <div className="mini-stat"><span>MAG</span><strong>{stats.afinidadMagica}</strong></div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selectedCreature && (
        <CreatureDetailModal
          creature={selectedCreature}
          onClose={() => setSelectedId(null)}
          onGrantXp={(id, amount) => void grantXp(id, amount)}
        />
      )}
    </div>
  );
}
