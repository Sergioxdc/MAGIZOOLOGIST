import { Link } from 'react-router-dom';
import { ArrowRight, Layers, Sparkles } from 'lucide-react';
import { HeroScene } from '@/components/ui/HeroScene';
import { PhaseNotice } from '@/components/ui/PhaseNotice';
import { DEFINITIVE_DESIGN_PILLARS } from '@/data/modulesMetadata';
import { ENGINE_REGISTRY } from '@/engines';
import { useGameStore } from '@/state/useGameStore';

export function HomePage() {
  const profile = useGameStore((state) => state.profile);

  return (
    <div>
      <HeroScene
        imageSrc={`${import.meta.env.BASE_URL}assets/sanctuary-backdrop.jpg`}
        imageAlt="Santuario mágico entre arcos de piedra y bosque crepuscular"
        eyebrow="Fase 1 · Cimientos del Juego"
        title={`Bienvenido, ${profile.displayName}`}
        description={`El santuario «${profile.sanctuaryName}» aguarda sus primeras especies. Esta base modular prepara la navegación, los contratos de datos y el entorno PWA para construir los motores del mundo de MAGIZOOLOGIST paso a paso.`}
        actions={
          <>
            <Link to="/santuario" className="btn-arcane">
              Entrar al Santuario
              <ArrowRight size={16} />
            </Link>
            <Link to="/exploracion" className="btn-ghost-arcane">
              Ver Exploración
            </Link>
          </>
        }
      />

      <PhaseNotice
        title="Arquitectura preparada — Motores jugables pendientes de Fase 2"
        description="Las diez secciones principales ya son navegables y la estructura de contratos de dominio está lista. Ninguna mecánica compleja (captura, Idle, incubación o expediciones) se considera implementada todavía."
      />

      <div className="section-heading-row">
        <h2 className="section-heading">Pilares de Diseño Definitivos</h2>
        <span className="section-caption">
          Reglas codificadas en <code>src/core/constants/gameRules.ts</code>
        </span>
      </div>

      <div className="card-grid-3">
        {DEFINITIVE_DESIGN_PILLARS.map((pillar) => (
          <article key={pillar.id} className="arcane-card">
            <div className="arcane-card-top">
              <span className="arcane-card-title">{pillar.title}</span>
              <Sparkles size={15} color="var(--accent-gold)" />
            </div>
            <div className="arcane-card-value">{pillar.value}</div>
            <p className="arcane-card-text">{pillar.detail}</p>
          </article>
        ))}
      </div>

      <div className="section-heading-row">
        <h2 className="section-heading">Motores Independientes Preparados</h2>
        <span className="section-caption">
          {ENGINE_REGISTRY.length} módulos desacoplados listos para desarrollarse incrementalmente
        </span>
      </div>

      <div className="card-grid-3">
        {ENGINE_REGISTRY.map((engine) => (
          <article key={engine.id} className="arcane-card">
            <div className="arcane-card-top">
              <span className="arcane-card-title">{engine.name}</span>
              <span className="badge-phase">
                <Layers size={11} />
                {engine.phaseTarget}
              </span>
            </div>
            <p className="arcane-card-text">{engine.description}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
