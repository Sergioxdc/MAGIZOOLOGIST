import type { ReactNode } from 'react';

interface HeroSceneProps {
  imageSrc: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}

export function HeroScene({
  imageSrc,
  imageAlt,
  eyebrow,
  title,
  description,
  actions,
}: HeroSceneProps) {
  return (
    <section className="hero-scene">
      <img className="hero-scene-image" src={imageSrc} alt={imageAlt} />
      <div className="hero-scene-scrim" aria-hidden="true" />
      <div className="hero-scene-content">
        <span className="hero-eyebrow">{eyebrow}</span>
        <h1 className="hero-title">{title}</h1>
        <p className="hero-description">{description}</p>
        {actions && <div className="hero-actions">{actions}</div>}
      </div>
    </section>
  );
}
