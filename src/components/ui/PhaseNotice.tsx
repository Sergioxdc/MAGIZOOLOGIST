import { Compass } from 'lucide-react';

interface PhaseNoticeProps {
  title: string;
  description: string;
}

/**
 * Aviso explícito de honestidad técnica: distingue entre estructura preparada
 * y funcionalidades jugables todavía no implementadas.
 */
export function PhaseNotice({ title, description }: PhaseNoticeProps) {
  return (
    <div className="phase-notice" role="status">
      <Compass className="phase-notice-icon" />
      <div>
        <div className="phase-notice-title">{title}</div>
        <div className="phase-notice-text">{description}</div>
      </div>
    </div>
  );
}
