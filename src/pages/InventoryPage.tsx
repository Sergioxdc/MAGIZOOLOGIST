import { useMemo, useState, type CSSProperties } from 'react';
import { Backpack, Coins, Hammer, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { PhaseNotice } from '@/components/ui/PhaseNotice';
import type { ItemCategory, ItemRarity } from '@/core/types';
import { ITEM_RARITY_LIST, ITEM_RARITY_META } from '@/data/inventory/itemRarities';
import { BONUS_LABELS, getItemDefinitionById } from '@/data/inventory/itemsCatalog';
import { PROCESSING_RECIPES_CATALOG } from '@/data/processing/recipesCatalog';
import {
  getEffectiveInventoryCapacity,
  getUsedInventorySlots,
} from '@/engines/inventory';
import { useInventoryStore } from '@/state/useInventoryStore';

const CATEGORY_LABELS: Record<ItemCategory, string> = {
  equipable: 'Equipable',
  material: 'Material',
  consumible: 'Consumible',
  especial: 'Especial',
};

export function InventoryPage() {
  const baseCapacity = useInventoryStore((state) => state.baseCapacity);
  const currency = useInventoryStore((state) => state.currency ?? 0);
  const equipmentInstances = useInventoryStore((state) => state.equipmentInstances);
  const stacks = useInventoryStore((state) => state.stacks);
  const equipped = useInventoryStore((state) => state.equipped);
  const grantedRewardKeys = useInventoryStore((state) => state.grantedRewardKeys);
  const playerXp = useInventoryStore((state) => state.playerXp);
  const knowledgePoints = useInventoryStore((state) => state.knowledgePoints);
  const lastFeedback = useInventoryStore((state) => state.lastFeedback);

  const consumeItem = useInventoryStore((state) => state.consumeItem);
  const craftRecipe = useInventoryStore((state) => state.craftRecipe);
  const grantEquipmentItem = useInventoryStore((state) => state.grantEquipmentItem);

  const [categoryFilter, setCategoryFilter] = useState<ItemCategory | 'todas'>('todas');
  const [rarityFilter, setRarityFilter] = useState<ItemRarity | 'todas'>('todas');

  const equippedIdSet = useMemo(
    () => new Set(Object.values(equipped).filter((id): id is string => Boolean(id))),
    [equipped]
  );

  const capacity = getEffectiveInventoryCapacity({
    baseCapacity,
    equipmentInstances,
    stacks,
    equipped,
    grantedRewardKeys,
    playerXp,
    knowledgePoints,
  });
  const used = getUsedInventorySlots({
    baseCapacity,
    equipmentInstances,
    stacks,
    equipped,
    grantedRewardKeys,
    playerXp,
    knowledgePoints,
  });

  const entries = useMemo(() => {
    const equipEntries = equipmentInstances.map((inst) => {
      const def = getItemDefinitionById(inst.itemId);
      return {
        key: inst.instanceId,
        name: def?.name ?? inst.itemId,
        category: 'equipable' as ItemCategory,
        rarity: inst.rarity,
        description: def?.description ?? '',
        originLabel: inst.originLabel,
        quantity: 1,
        slot: def?.equipmentSlot,
        bonuses: inst.bonuses,
        isEquipped: equippedIdSet.has(inst.instanceId),
        consumable: false,
        itemId: inst.itemId,
      };
    });

    const stackEntries = Object.values(stacks).map((stack) => {
      const def = getItemDefinitionById(stack.itemId);
      return {
        key: `stack-${stack.itemId}`,
        name: def?.name ?? stack.itemId,
        category: (def?.category ?? 'material') as ItemCategory,
        rarity: (def?.rarity ?? 'comun') as ItemRarity,
        description: def?.description ?? '',
        originLabel: stack.lastOriginLabel,
        quantity: stack.quantity,
        slot: undefined,
        bonuses: undefined,
        isEquipped: false,
        consumable: def?.category === 'consumible',
        itemId: stack.itemId,
      };
    });

    return [...equipEntries, ...stackEntries].filter((entry) => {
      if (categoryFilter !== 'todas' && entry.category !== categoryFilter) return false;
      if (rarityFilter !== 'todas' && entry.rarity !== rarityFilter) return false;
      return true;
    });
  }, [equipmentInstances, stacks, equippedIdSet, categoryFilter, rarityFilter]);

  return (
    <div>
      <PhaseNotice
        title="Fase 7 activa — Inventario centralizado del jugador"
        description="Los objetos equipables se almacenan como instancias individuales y los materiales/consumibles se acumulan por cantidad. Las criaturas nunca pueden equiparse objetos."
      />

      {lastFeedback && (
        <div className={lastFeedback.ok ? 'feedback-banner' : 'feedback-banner error'}>
          {lastFeedback.message}
        </div>
      )}

      <div className="sanctuary-stats-strip">
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">
            <Coins size={12} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
            Moneda principal
          </span>
          <span className="sanctuary-stat-value">{currency}</span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Capacidad</span>
          <span className="sanctuary-stat-value">
            {used} / {capacity}
          </span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">XP del jugador</span>
          <span className="sanctuary-stat-value">{playerXp}</span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Conocimiento</span>
          <span className="sanctuary-stat-value">{knowledgePoints}</span>
        </div>
        <div className="sanctuary-stat-tile">
          <span className="sanctuary-stat-label">Equipables únicos</span>
          <span className="sanctuary-stat-value">{equipmentInstances.length}</span>
        </div>
      </div>

      {/* Filtros */}
      <div className="filters-panel">
        <div className="filter-field">
          <label htmlFor="inv-cat" className="filter-label">
            Categoría
          </label>
          <select
            id="inv-cat"
            className="filter-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as ItemCategory | 'todas')}
          >
            <option value="todas">Todas las categorías</option>
            <option value="equipable">Equipables</option>
            <option value="material">Materiales y recursos</option>
            <option value="consumible">Consumibles</option>
            <option value="especial">Especiales</option>
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="inv-rarity" className="filter-label">
            Rareza
          </label>
          <select
            id="inv-rarity"
            className="filter-select"
            value={rarityFilter}
            onChange={(e) => setRarityFilter(e.target.value as ItemRarity | 'todas')}
          >
            <option value="todas">Todas las rarezas</option>
            {ITEM_RARITY_LIST.map((r) => (
              <option key={r} value={r}>
                {ITEM_RARITY_META[r].label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn-ghost-arcane"
            style={{ justifyContent: 'center', padding: '8px 12px', fontSize: 12.5 }}
            onClick={() => void grantEquipmentItem('brujula-encantada')}
          >
            <Plus size={14} />
            Añadir Brújula (demo)
          </button>
        </div>
      </div>

      <div className="section-heading-row">
        <h2 className="section-heading">Objetos almacenados</h2>
        <span className="section-caption">Mostrando {entries.length} entradas</span>
      </div>

      {entries.length === 0 ? (
        <div className="arcane-card" style={{ textAlign: 'center', padding: 32 }}>
          <p className="arcane-card-text">No hay objetos que coincidan con los filtros seleccionados.</p>
        </div>
      ) : (
        <div className="card-grid-3">
          {entries.map((entry) => {
            const rarityMeta = ITEM_RARITY_META[entry.rarity];
            const cardStyle = {
              '--rarity-border': rarityMeta.borderColor,
              '--rarity-color': rarityMeta.color,
            } as CSSProperties;

            return (
              <article
                key={entry.key}
                className="arcane-card"
                style={{ ...cardStyle, borderColor: rarityMeta.borderColor }}
              >
                <div className="arcane-card-top">
                  <span className="arcane-card-title" style={{ color: rarityMeta.color }}>
                    {entry.name}
                  </span>
                  <span className="rarity-pill">{rarityMeta.label}</span>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 11 }}>
                  <span className="discovery-chip">{CATEGORY_LABELS[entry.category]}</span>
                  {entry.slot && <span className="discovery-chip">Ranura: {entry.slot}</span>}
                  {entry.quantity > 1 && (
                    <span className="discovery-chip found">×{entry.quantity}</span>
                  )}
                  {entry.isEquipped && (
                    <span className="discovery-chip found">
                      <ShieldCheck size={10} style={{ display: 'inline', verticalAlign: '-1px' }} /> Equipado
                    </span>
                  )}
                </div>

                <p className="arcane-card-text">{entry.description}</p>

                {entry.bonuses && Object.keys(entry.bonuses).length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--accent-teal)' }}>
                    {Object.entries(entry.bonuses).map(([k, v]) => {
                      const info = BONUS_LABELS[k as keyof typeof BONUS_LABELS];
                      if (!info || typeof v !== 'number') return null;
                      return (
                        <span key={k}>
                          <Sparkles size={10} style={{ display: 'inline', marginRight: 4 }} />
                          +{info.isFlat ? v : `${Math.round(v * 100)}%`} {info.label}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 6 }}>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    <Backpack size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> {entry.originLabel}
                  </span>
                  {entry.consumable && (
                    <button
                      type="button"
                      className="btn-arcane"
                      style={{ padding: '4px 10px', fontSize: 11.5 }}
                      onClick={() => void consumeItem(entry.itemId)}
                    >
                      Usar
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Estaciones independientes del departamento PROCESSING (Documento Maestro v1.0 §7.8) */}
      <div className="section-heading-row" style={{ marginTop: 28 }}>
        <h2 className="section-heading">Procesamiento y Fabricación</h2>
        <span className="section-caption">
          Dos familias independientes · la producción se detiene si faltan materiales
        </span>
      </div>

      <div className="card-grid">
        {PROCESSING_RECIPES_CATALOG.map((recipe) => {
          const hasCurrency = currency >= recipe.currencyCost;
          const hasAllInputs = recipe.inputs.every(
            (inp) => (stacks[inp.itemId]?.quantity ?? 0) >= inp.quantity
          );
          const canCraft = hasCurrency && hasAllInputs;

          return (
            <article key={recipe.id} className="arcane-card">
              <div className="arcane-card-top">
                <span className="arcane-card-title">{recipe.name}</span>
                <span className={recipe.family === 'procesamiento' ? 'badge-phase' : 'badge-phase gold'}>
                  <Hammer size={10} style={{ display: 'inline', marginRight: 4 }} />
                  {recipe.family === 'procesamiento' ? 'Procesamiento' : 'Fabricación'}
                </span>
              </div>
              <p className="arcane-card-text">{recipe.description}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--text-muted)' }}>
                <span>
                  Coste: {recipe.currencyCost} monedas ·{' '}
                  {recipe.inputs
                    .map((inp) => {
                      const def = getItemDefinitionById(inp.itemId);
                      const avail = stacks[inp.itemId]?.quantity ?? 0;
                      return `${def?.name ?? inp.itemId} (${avail}/${inp.quantity})`;
                    })
                    .join(', ')}
                </span>
                <span style={{ color: 'var(--accent-teal)' }}>
                  Resultado: ×{recipe.output.quantity}{' '}
                  {getItemDefinitionById(recipe.output.itemId)?.name ?? recipe.output.itemId} (calidad {recipe.output.quality})
                </span>
              </div>
              <button
                type="button"
                className="btn-arcane"
                disabled={!canCraft}
                style={{ width: 'fit-content', marginTop: 'auto' }}
                onClick={() => void craftRecipe(recipe.id)}
              >
                Ejecutar receta
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
