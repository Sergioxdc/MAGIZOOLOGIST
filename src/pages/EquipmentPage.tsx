import { useState } from 'react';
import { Shield, Sparkles, UserRound } from 'lucide-react';
import { PhaseNotice } from '@/components/ui/PhaseNotice';
import type { PlayerBonusKey, PlayerEquipmentSlot } from '@/core/types';
import { PLAYER_EQUIPMENT_SLOTS } from '@/data/modulesMetadata';
import { ITEM_RARITY_META } from '@/data/inventory/itemRarities';
import { BONUS_LABELS, getItemDefinitionById } from '@/data/inventory/itemsCatalog';
import {
  PLAYER_BONUS_CAPS,
  computePlayerBonuses,
  formatBonusDiff,
} from '@/engines/inventory';
import { useGameStore } from '@/state/useGameStore';
import { useInventoryStore } from '@/state/useInventoryStore';

export function EquipmentPage() {
  const profile = useGameStore((state) => state.profile);
  const equipmentInstances = useInventoryStore((state) => state.equipmentInstances);
  const equipped = useInventoryStore((state) => state.equipped);
  const lastFeedback = useInventoryStore((state) => state.lastFeedback);

  const equipItem = useInventoryStore((state) => state.equipItem);
  const unequipSlot = useInventoryStore((state) => state.unequipSlot);

  const [selectedSlot, setSelectedSlot] = useState<PlayerEquipmentSlot>('amuleto');
  const [candidateInstanceId, setCandidateInstanceId] = useState<string>('');

  const totals = computePlayerBonuses(equipped, equipmentInstances);
  const activeBonuses = (Object.entries(totals) as [PlayerBonusKey, number][]).filter(
    ([, val]) => val > 0
  );

  const currentInstanceId = equipped[selectedSlot];
  const currentInstance = currentInstanceId
    ? equipmentInstances.find((i) => i.instanceId === currentInstanceId)
    : undefined;
  const currentDef = currentInstance ? getItemDefinitionById(currentInstance.itemId) : undefined;

  const compatibleInstances = equipmentInstances.filter((inst) => {
    const def = getItemDefinitionById(inst.itemId);
    return def?.equipmentSlot === selectedSlot;
  });

  const candidateInstance = compatibleInstances.find(
    (inst) => inst.instanceId === candidateInstanceId
  );
  const candidateDef = candidateInstance
    ? getItemDefinitionById(candidateInstance.itemId)
    : undefined;

  const comparisonKeys = Array.from(
    new Set([
      ...Object.keys(currentInstance?.bonuses ?? {}),
      ...Object.keys(candidateInstance?.bonuses ?? {}),
    ])
  ) as PlayerBonusKey[];

  return (
    <div>
      <PhaseNotice
        title="Equipamiento exclusivo del magizoologista"
        description="Regla definitiva: únicamente el jugador utiliza las 8 ranuras de equipamiento. Las criaturas nunca pueden equiparse objetos, y las bonificaciones nunca modifican baseCharacteristics ni duplican el multiplicador variocolor ×2."
      />

      {lastFeedback && (
        <div className={lastFeedback.ok ? 'feedback-banner' : 'feedback-banner error'}>
          {lastFeedback.message}
        </div>
      )}

      {/* Cabecera de personaje + Bonificaciones totales acotadas */}
      <div className="card-grid">
        <article className="arcane-card">
          <div className="arcane-card-top">
            <span className="arcane-card-title">{profile.displayName}</span>
            <UserRound size={18} color="var(--accent-gold)" />
          </div>
          <p className="arcane-card-text">
            {profile.title} · Santuario «{profile.sanctuaryName}»
          </p>
          <span className="badge-phase gold" style={{ width: 'fit-content' }}>
            {Object.keys(equipped).length} / {PLAYER_EQUIPMENT_SLOTS.length} ranuras equipadas
          </span>
        </article>

        <article className="arcane-card">
          <div className="arcane-card-top">
            <span className="arcane-card-title">Bonificaciones totales (acotadas)</span>
            <Sparkles size={16} color="var(--accent-teal)" />
          </div>
          {activeBonuses.length === 0 ? (
            <p className="arcane-card-text">No hay bonificaciones activas.</p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {activeBonuses.map(([key, value]) => {
                const info = BONUS_LABELS[key];
                const cap = PLAYER_BONUS_CAPS[key];
                return (
                  <span key={key} className="discovery-chip found">
                    +{info.isFlat ? value : `${Math.round(value * 100)}%`} {info.label} (máx.{' '}
                    {info.isFlat ? cap : `${Math.round(cap * 100)}%`})
                  </span>
                );
              })}
            </div>
          )}
        </article>
      </div>

      {/* 8 ranuras del jugador */}
      <div className="section-heading-row">
        <h2 className="section-heading">Las 8 Ranuras del Jugador</h2>
        <span className="section-caption">Selecciona una ranura para equipar, comparar o desequipar</span>
      </div>

      <div className="card-grid-3">
        {PLAYER_EQUIPMENT_SLOTS.map((slotMeta) => {
          const instId = equipped[slotMeta.slot];
          const inst = instId
            ? equipmentInstances.find((i) => i.instanceId === instId)
            : undefined;
          const def = inst ? getItemDefinitionById(inst.itemId) : undefined;
          const rarity = inst ? ITEM_RARITY_META[inst.rarity] : undefined;
          const isSelected = selectedSlot === slotMeta.slot;

          return (
            <button
              key={slotMeta.slot}
              type="button"
              className="arcane-card"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                borderColor: isSelected
                  ? 'var(--accent-gold)'
                  : rarity?.borderColor ?? 'var(--border-subtle)',
              }}
              onClick={() => {
                setSelectedSlot(slotMeta.slot);
                setCandidateInstanceId('');
              }}
            >
              <div className="arcane-card-top">
                <span className="arcane-card-title">{slotMeta.label}</span>
                <Shield size={15} color={rarity?.color ?? 'var(--text-muted)'} />
              </div>
              <div
                style={{
                  fontSize: 13.5,
                  fontWeight: 600,
                  color: rarity?.color ?? 'var(--text-muted)',
                }}
              >
                {def ? def.name : 'Ranura vacía'}
              </div>
              <p className="arcane-card-text" style={{ fontSize: 12 }}>
                {slotMeta.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Panel de gestión y comparación de la ranura seleccionada */}
      <article className="arcane-card" style={{ borderColor: 'var(--border-gold)' }}>
        <div className="arcane-card-top">
          <span className="arcane-card-title">
            Gestionar ranura:{' '}
            {PLAYER_EQUIPMENT_SLOTS.find((s) => s.slot === selectedSlot)?.label ?? selectedSlot}
          </span>
          {currentInstance && (
            <button
              type="button"
              className="btn-ghost-arcane"
              style={{ padding: '5px 11px', fontSize: 12 }}
              onClick={() => void unequipSlot(selectedSlot)}
            >
              Desequipar
            </button>
          )}
        </div>

        <p className="arcane-card-text">
          Equipado actualmente:{' '}
          <strong>{currentDef ? `${currentDef.name} (${ITEM_RARITY_META[currentInstance!.rarity].label})` : 'Ninguno'}</strong>
        </p>

        {compatibleInstances.length === 0 ? (
          <p className="arcane-card-text">No tienes objetos compatibles en el inventario para esta ranura.</p>
        ) : (
          <div className="card-grid" style={{ marginBottom: 0 }}>
            {compatibleInstances.map((inst) => {
              const def = getItemDefinitionById(inst.itemId);
              const isEquippedHere = equipped[selectedSlot] === inst.instanceId;
              const isCandidate = candidateInstanceId === inst.instanceId;
              return (
                <div
                  key={inst.instanceId}
                  className="detail-item-box"
                  style={{
                    borderColor: isEquippedHere
                      ? 'var(--accent-teal)'
                      : isCandidate
                        ? 'var(--accent-gold)'
                        : 'var(--border-subtle)',
                  }}
                >
                  <strong style={{ color: ITEM_RARITY_META[inst.rarity].color }}>
                    {def?.name ?? inst.itemId}
                  </strong>
                  <span>{def?.description}</span>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                    {!isEquippedHere && (
                      <>
                        <button
                          type="button"
                          className="btn-ghost-arcane"
                          style={{ padding: '4px 9px', fontSize: 11.5 }}
                          onClick={() => setCandidateInstanceId(inst.instanceId)}
                        >
                          Comparar
                        </button>
                        <button
                          type="button"
                          className="btn-arcane"
                          style={{ padding: '4px 10px', fontSize: 11.5 }}
                          onClick={() => void equipItem(selectedSlot, inst.instanceId)}
                        >
                          Equipar
                        </button>
                      </>
                    )}
                    {isEquippedHere && (
                      <span className="badge-phase" style={{ fontSize: 10.5 }}>
                        Equipado ahora
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {candidateInstance && candidateDef && comparisonKeys.length > 0 && (
          <div className="detail-item-box" style={{ borderColor: 'var(--border-teal)', marginTop: 10 }}>
            <strong>
              Comparación: {currentDef?.name ?? 'Vacío'} → {candidateDef.name}
            </strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              {comparisonKeys.map((key) => {
                const info = BONUS_LABELS[key];
                const diff = formatBonusDiff(currentInstance?.bonuses, candidateInstance.bonuses, key);
                const formatted = info.isFlat
                  ? `${diff >= 0 ? '+' : ''}${diff}`
                  : `${diff >= 0 ? '+' : ''}${Math.round(diff * 100)}%`;
                return (
                  <span
                    key={key}
                    className="discovery-chip"
                    style={{
                      color: diff > 0 ? 'var(--accent-teal)' : diff < 0 ? '#f29e74' : 'var(--text-muted)',
                    }}
                  >
                    {info.label}: {formatted}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
