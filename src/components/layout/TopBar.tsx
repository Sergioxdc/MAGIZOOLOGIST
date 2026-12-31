import { Link, useLocation } from 'react-router-dom';
import { LogIn, LogOut, UserRound } from 'lucide-react';
import { NAV_SECTIONS } from '@/app/navigation';
import { BrandEmblemIcon } from '@/components/icons/MagizoologistIcons';
import { useAuthStore } from '@/state/useAuthStore';
import { useGameStore } from '@/state/useGameStore';

export function TopBar() {
  const { pathname } = useLocation();
  const user = useAuthStore((state) => state.user);
  const cloudProfile = useAuthStore((state) => state.cloudProfile);
  const signOut = useAuthStore((state) => state.signOut);
  const displayName = useGameStore((state) => state.profile.displayName);

  const currentSection =
    NAV_SECTIONS.find((section) => section.path === pathname) ?? NAV_SECTIONS[0];
  const shownName = cloudProfile?.display_name ?? displayName;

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
        {user ? (
          <>
            <Link to="/perfil" className="status-pill" style={{ textDecoration: 'none' }} title="Tu cuenta">
              <span className="status-dot" />
              <UserRound size={13} />
              <span>{shownName}</span>
            </Link>
            <button
              type="button"
              className="btn-ghost-arcane"
              style={{ padding: '6px 10px', fontSize: 12 }}
              onClick={() => void signOut()}
              title="Cerrar sesión"
            >
              <LogOut size={14} />
              <span>Salir</span>
            </button>
          </>
        ) : (
          <Link
            to="/perfil"
            className="btn-arcane"
            style={{ padding: '6px 12px', fontSize: 12.5, textDecoration: 'none' }}
          >
            <LogIn size={14} />
            <span>Iniciar sesión</span>
          </Link>
        )}
      </div>
    </header>
  );
}
