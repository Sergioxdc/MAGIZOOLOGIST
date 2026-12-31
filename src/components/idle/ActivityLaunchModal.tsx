import { createPortal } from 'react-dom';
import { useMemo, useState } from 'react';
import { Play, Sparkles, X } from 'lucide-react';
import type { IdleActivityDefinition } from '@/core/types';
import { CHARACTERISTIC_META, getSpeciesById } from '@/data/creatures';
import {
  calculateActivityPerformance,
  isCreatureAvailableForIdle,
} from '@/engines/idle';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { useIncubationStore } from '@/state/useIncubationStore';

interface ActivityLaunchModalProps {
  activity: IdleActivityDefinition;
  onStart: (creatureIds: string[]) => void;
  onClose: () => void;
}

export function ActivityLaunchModal({
  activity,
  onStart,
  onClose,
}: ActivityLaunchModalProps) {
  const collection = useCreaturesStore((state) => state.collection);
  const incubators = useIncubationStore((state) => state.incubators);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const caretakerIds = useMemo(
    () =>
      new Set(
        incubators
          .map((inc) => inc.caretakerCreatureId)
          .filter((id): id is string => Boolean(id))
      ),
    [incubators]
  );

  const selectedCreatures = useMemo(
    () => collection.filter((c) => selectedIds.includes(c.id)),
    [collection, selectedIds]
  );

  const estimate = useMemo(
    () => calculateActivityPerformance(activity, selectedCreatures, getSpeciesById),
    [activity, selectedCreatures]
  );

  const toggleCreature = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= activity.maxCreatures) return prev;
      return [...prev, id];
    });
  };

  const canStart =
    selectedIds.length >= activity.minCreatures &&
    selectedIds.length <= activity.maxCreatures;

  const primaryLabels = activity.primaryCharacteristics.map(
    (key) => CHARACTERISTIC_META.find((m) => m.key === key)?.label ?? key
  );

  return createPortal(
    <div
      className="creature-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Iniciar actividad: ${activity.name}`}
      onClick={onClose}
    >
      <div
        className="creature-modal"
        style={{ maxWidth: 740 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="creature-modal-content">
          <div className="creature-modal-header">
            <div>
              <div style={{ fontSize: 11.5, color: 'var(--accent-teal)', marginBottom: 4 }}>
                Departamento: {activity.departmentId}
              </div>
              <h2 style={{ fontSize: 24, color: 'var(--accent-gold-bright)' }}>
                {activity.name}
              </h2>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
              <X size={18} />
            </button>
          </div>

          <p className="arcane-card-text">{activity.description}</p>

          <div className="detail-item-box">
            <strong>Requisitos y afinidades</strong>
            <span>
              Criaturas: {activity.minCreatures}–{activity.maxCreatures} · Duración base:{' '}
              {activity.baseDurationSeconds} s · Características clave:{' '}
              {primaryLabels.join(', ')}
            </span>
          </div>

          <div>
            <div className="detail-section-title">
              Selecciona criaturas disponibles ({selectedIds.length}/{activity.maxCreatures})
            </div>
            <div className="idle-creature-picker">
              {collection.map((creature) => {
                const isCaretaker = caretakerIds.has(creature.id);
                const available = isCreatureAvailableForIdle(creature) && !isCaretaker;
                const selected = selectedIds.includes(creature.id);
                const species = getSpeciesById(creature.speciesId);

                return (
                  <button
                    key={creature.id}
                    type="button"
                    disabled={!available && !selected}
                    className={
                      selected ? 'idle-creature-option selected' : 'idle-creature-option'
                    }
                    onClick={() => toggleCreature(creature.id)}
                  >
                    {species && (
                      <img
                        src={species.illustrationSrc}
                        alt={creature.speciesName}
                        className="idle-mini-avatar"
                        style={
                          creature.isVariocolor
                            ? { filter: species.variocolorFilter }
                            : undefined
                        }
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div
                        className={creature.isVariocolor ? 'variocolor-name' : ''}
                        style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}
                      >
                        {creature.nickname ?? creature.speciesName}
                        {creature.isVariocolor && <Sparkles size={11} color="#ffe08a" />}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {isCaretaker
                          ? 'Cuidando incubadora'
                          : available
                            ? creature.assignedHabitatId
                              ? `Nv. ${creature.level} · En santuario (libre)`
                              : `Nv. ${creature.level} · Disponible`
                            : `Ocupada (${creature.assignment.departmentId ?? 'actividad'})`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="detail-item-box" style={{ borderColor: 'var(--border-gold)' }}>
            <strong>Rendimiento estimado</strong>
            <span>
              Eficiencia: <b>×{estimate.efficiencyMultiplier}</b> · Duración efectiva:{' '}
              <b>{estimate.effectiveDurationSeconds} s</b>
              {estimate.abilityBonus > 0 && ` · Bono habilidades +${Math.round(estimate.abilityBonus * 100)}%`}
              {estimate.synergyBonus > 0 && ` · Sinergia especies +${Math.round(estimate.synergyBonus * 100)}%`}
            </span>
            <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
              Recompensas estimadas:{' '}
              {estimate.scaledRewards.map((r) => `${r.quantity} ${r.label}`).join(' · ')}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn-ghost-arcane" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn-arcane"
              disabled={!canStart}
              onClick={() => onStart(selectedIds)}
            >
              <Play size={15} />
              Iniciar actividad
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
