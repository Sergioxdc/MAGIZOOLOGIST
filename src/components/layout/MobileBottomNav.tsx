import { NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { NAV_SECTIONS } from '@/app/navigation';
import { useGameStore } from '@/state/useGameStore';

export function MobileBottomNav() {
  const isOpen = useGameStore((state) => state.isMobileDrawerOpen);
  const setOpen = useGameStore((state) => state.setMobileDrawerOpen);

  const quickItems = NAV_SECTIONS.filter((item) => item.showInMobileBar);

  return (
    <>
      <nav className="mobile-bottom-nav" aria-label="Navegación rápida móvil">
        {quickItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                isActive ? 'mobile-nav-item active' : 'mobile-nav-item'
              }
              onClick={() => setOpen(false)}
            >
              <Icon />
              <span>{item.shortLabel}</span>
            </NavLink>
          );
        })}

        <button
          type="button"
          className={isOpen ? 'mobile-nav-item active' : 'mobile-nav-item'}
          onClick={() => setOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-label="Abrir todas las secciones"
        >
          <Menu />
          <span>Más</span>
        </button>
      </nav>

      {isOpen && (
        <div
          className="drawer-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Todas las secciones del códice"
          onClick={() => setOpen(false)}
        >
          <div className="drawer-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3 style={{ fontSize: 16, color: 'var(--accent-gold-bright)' }}>
                Códice de MAGIZOOLOGIST
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setOpen(false)}
                aria-label="Cerrar menú"
              >
                <X size={18} />
              </button>
            </div>

            <div className="drawer-grid">
              {NAV_SECTIONS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.path === '/'}
                    className={({ isActive }) =>
                      isActive ? 'nav-link active' : 'nav-link'
                    }
                    onClick={() => setOpen(false)}
                  >
                    <Icon />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
