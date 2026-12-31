import { useEffect } from 'react';
import { Award, CalendarClock, Check, FlaskConical, Sparkles } from 'lucide-react';
import { PhaseNotice } from '@/components/ui/PhaseNotice';
import {
  ACHIEVEMENTS_CATALOG,
  EVENTS_CATALOG,
  WEEKLY_MISSIONS_CATALOG,
} from '@/data/progression/weeklyAndAchievements';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { useProgressionStore } from '@/state/useProgressionStore';

const BRANCHES = [
  {
    name: 'Botánica Mágica',
    detail: 'Estudio de flora mágica, cultivos del santuario y materias primas vegetales.',
  },
  {
    name: 'Magizoología de Campo',
    detail: 'Registro de especies, características, habilidades naturales y compatibilidades.',
  },
  {
    name: 'Cartografía Antigua',
    detail: 'Interpretación de mapas, zonas desbloqueables y sendas hacia nuevas regiones.',
  },
  {
    name: 'Estaciones de Procesamiento',
    detail: 'Mejora de recetas de procesamiento y fabricación para optimizar calidad y velocidad.',
  },
];

export function ResearchPage() {
  const collection = useCreaturesStore((state) => state.collection);
  const bestiary = useCreaturesStore((state) => state.bestiary);

  const weekKey = useProgressionStore((state) => state.weekKey);
  const weeklyCountsByDept = useProgressionStore((state) => state.weeklyCountsByDept);
  const claimedWeeklyMissionIds = useProgressionStore((state) => state.claimedWeeklyMissionIds);
  const claimedAchievementIds = useProgressionStore((state) => state.claimedAchievementIds);
  const lastFeedback = useProgressionStore((state) => state.lastFeedback);
  const hydrate = useProgressionStore((state) => state.hydrate);
  const claimWeeklyMission = useProgressionStore((state) => state.claimWeeklyMission);
  const claimAchievement = useProgressionStore((state) => state.claimAchievement);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const discoveredSpeciesCount = Object.values(bestiary).filter((b) => b.speciesDiscovered).length;
  const variocolorCount = collection.filter((c) => c.isVariocolor).length;

  const getAchievementCount = (achId: string): number => {
    if (achId === 'ach-primera-especie' || achId === 'ach-cinco-especies') {
      return discoveredSpeciesCount;
    }
    if (achId === 'ach-variocolor') return variocolorCount;
    return 0;
  };

  return (
    <div>
      <PhaseNotice
        title="Investigación, Misiones Semanales y Logros · Documento Maestro v1.0"
        description={`Semana activa: ${weekKey}. Sin misiones diarias (§20.10): el progreso periódico se articula mediante 4 misiones semanales con reinicio automático, logros permanentes y eventos exclusivos.`}
      />

      {lastFeedback && (
        <div className={lastFeedback.ok ? 'feedback-banner' : 'feedback-banner error'}>
          {lastFeedback.message}
        </div>
      )}

      <div className="section-heading-row">
        <h2 className="section-heading">Ramas de Investigación</h2>
      </div>
      <div className="card-grid">
        {BRANCHES.map((branch) => (
          <article key={branch.name} className="arcane-card">
            <div className="arcane-card-top">
              <span className="arcane-card-title">{branch.name}</span>
              <FlaskConical size={16} color="var(--accent-teal)" />
            </div>
            <p className="arcane-card-text">{branch.detail}</p>
            <span className="badge-phase" style={{ width: 'fit-content' }}>
              Rama preparada
            </span>
          </article>
        ))}
      </div>

      <div className="section-heading-row" style={{ marginTop: 28 }}>
        <h2 className="section-heading">
          <CalendarClock size={18} style={{ display: 'inline', verticalAlign: '-3px', marginRight: 6 }} />
          Misiones Semanales ({WEEKLY_MISSIONS_CATALOG.length})
        </h2>
        <span className="section-caption">Se actualizan automáticamente con las actividades Idle</span>
      </div>
      <div className="card-grid">
        {WEEKLY_MISSIONS_CATALOG.map((mission) => {
          const progress = mission.departmentId
            ? Math.min(mission.targetCount, weeklyCountsByDept[mission.departmentId] ?? 0)
            : 0;
          const isClaimed = claimedWeeklyMissionIds.includes(mission.id);
          const isReady = progress >= mission.targetCount && !isClaimed;

          return (
            <article key={mission.id} className="arcane-card">
              <div className="arcane-card-top">
                <span className="arcane-card-title">{mission.title}</span>
                <span className="badge-phase gold">
                  {progress}/{mission.targetCount}
                </span>
              </div>
              <p className="arcane-card-text">{mission.description}</p>
              <div className="wellbeing-track" style={{ marginTop: 4 }}>
                <div
                  className="wellbeing-fill"
                  style={{
                    width: `${Math.round((progress / mission.targetCount) * 100)}%`,
                    background: 'var(--accent-teal)',
                  }}
                />
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 'auto',
                  paddingTop: 6,
                }}
              >
                <span style={{ fontSize: 11.5, color: 'var(--accent-teal)' }}>
                  +{mission.currencyReward} monedas · +{mission.xpReward} XP
                </span>
                {isClaimed ? (
                  <span className="discovery-chip found">
                    <Check size={10} style={{ display: 'inline', marginRight: 3 }} />
                    Reclamada
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn-arcane"
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    disabled={!isReady}
                    onClick={() => void claimWeeklyMission(mission.id)}
                  >
                    Reclamar
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="section-heading-row" style={{ marginTop: 28 }}>
        <h2 className="section-heading">
          <Award size={18} style={{ display: 'inline', verticalAlign: '-3px', marginRight: 6 }} />
          Logros Permanentes y Eventos
        </h2>
      </div>
      <div className="card-grid">
        {ACHIEVEMENTS_CATALOG.map((ach) => {
          const count = Math.min(ach.targetCount, getAchievementCount(ach.id));
          const isClaimed = claimedAchievementIds.includes(ach.id);
          const isReady = count >= ach.targetCount && !isClaimed;

          return (
            <article key={ach.id} className="arcane-card">
              <div className="arcane-card-top">
                <span className="arcane-card-title">{ach.title}</span>
                <span className="badge-phase">
                  {count}/{ach.targetCount}
                </span>
              </div>
              <p className="arcane-card-text">{ach.description}</p>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 'auto',
                  paddingTop: 6,
                }}
              >
                <span style={{ fontSize: 11.5, color: 'var(--accent-gold-bright)' }}>
                  +{ach.currencyReward} monedas
                </span>
                {isClaimed ? (
                  <span className="discovery-chip found">
                    <Check size={10} style={{ display: 'inline', marginRight: 3 }} />
                    Completado
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn-arcane"
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    disabled={!isReady}
                    onClick={() => void claimAchievement(ach.id, count)}
                  >
                    Reclamar
                  </button>
                )}
              </div>
            </article>
          );
        })}
        {EVENTS_CATALOG.map((evt) => (
          <article key={evt.id} className="arcane-card">
            <div className="arcane-card-top">
              <span className="arcane-card-title">{evt.name}</span>
              <span className="badge-phase gold">
                <Sparkles size={10} style={{ display: 'inline', marginRight: 4 }} />
                Evento {evt.kind}
              </span>
            </div>
            <p className="arcane-card-text">{evt.description}</p>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 'auto' }}>
              Recompensa exclusiva · No intercambiable
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
