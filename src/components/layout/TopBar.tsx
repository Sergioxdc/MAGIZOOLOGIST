import { useLocation } from 'react-router-dom';
import { NAV_SECTIONS } from '@/app/navigation';
import { BrandEmblemIcon } from '@/components/icons/MagizoologistIcons';
import { useAuthStore } from '@/state/useAuthStore';

export function TopBar() {
  const { pathname } = useLocation();
  const user = useAuthStore((state) => state.user);

  const currentSection =
    NAV_SECTIONS.find((section) => section.path === pathname) ?? NAV_SECTIONS[0];

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="topbar-mobile-brand">
          <BrandEmblemIcon style={{ width: 28, height: 28, color: 'var(--accent-gold)' }} />
        </div>
        <div className="topbar-title-group">
          <div className="topbar-title">{currentSection.label}</div>
          <div className="topbar-subtitle">{currentSection.subtitle}</div>
        </div>
      </div>

      <div className="topbar-right">
        <span className="status-pill gold hide-mobile">
          Fase 9.2 · Social
        </span>
        <span className="status-pill" title="Estado de sesión">
          <span
            className="status-dot"
            style={user ? undefined : { background: 'var(--accent-gold)', boxShadow: '0 0 8px var(--accent-gold)' }}
          />
          {user ? 'Conectado' : 'Modo local PWA'}
        </span>
      </div>
    </header>
  );
}
