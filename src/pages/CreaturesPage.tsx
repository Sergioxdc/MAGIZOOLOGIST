import { useState } from 'react';
import { BookOpen, Layers } from 'lucide-react';
import { BestiaryIcon } from '@/components/icons/MagizoologistIcons';
import { PhaseNotice } from '@/components/ui/PhaseNotice';
import { CollectionView } from '@/components/creatures/CollectionView';
import { BestiaryView } from '@/components/creatures/BestiaryView';
import { GAME_RULES } from '@/core/constants/gameRules';
import { useCreaturesStore } from '@/state/useCreaturesStore';

type CreaturesTab = 'coleccion' | 'bestiario';

export function CreaturesPage() {
  const [activeTab, setActiveTab] = useState<CreaturesTab>('coleccion');
  const collectionCount = useCreaturesStore((state) => state.collection.length);

  return (
    <div>
      <PhaseNotice
        title="Fase 2 activa — Motor de Criaturas y Bestiario"
        description={`Diferencia entre tu colección personal (ejemplares concretos) y el bestiario general (especies descubiertas). Variocolor aplica ×${GAME_RULES.VARIOCOLOR_MULTIPLIER} una sola vez desde el motor centralizado; las criaturas nunca equipan objetos.`}
      />

      <div className="creature-mode-tabs">
        <div className="tab-switch" role="tablist" aria-label="Vista de criaturas">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'coleccion'}
            className={activeTab === 'coleccion' ? 'tab-switch-btn active' : 'tab-switch-btn'}
            onClick={() => setActiveTab('coleccion')}
          >
            <Layers size={15} />
            Mi Colección ({collectionCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bestiario'}
            className={activeTab === 'bestiario' ? 'tab-switch-btn active' : 'tab-switch-btn'}
            onClick={() => setActiveTab('bestiario')}
          >
            <BookOpen size={15} />
            Bestiario General
          </button>
        </div>

        <span className="status-pill">
          <BestiaryIcon width={14} height={14} style={{ color: 'var(--accent-gold)' }} />
          5 especies iniciales · 6 rarezas
        </span>
      </div>

      {activeTab === 'coleccion' ? <CollectionView /> : <BestiaryView />}
    </div>
  );
}
