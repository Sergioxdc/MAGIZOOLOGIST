import { NavLink } from 'react-router-dom';
import { NAV_GROUPS, NAV_SECTIONS } from '@/app/navigation';
import { BrandEmblemIcon } from '@/components/icons/MagizoologistIcons';
import { useAuthStore } from '@/state/useAuthStore';
import { useGameStore } from '@/state/useGameStore';
import { useSocialStore } from '@/state/useSocialStore';

export function SidebarNav() {
  const profile = useGameStore((state) => state.profile);
  const user = useAuthStore((state) => state.user);
  const unreadCount = useSocialStore((state) => state.unreadCount);

  return (
    <aside className="sidebar" aria-label="Navegación principal">
      <div className="brand-header">
        <BrandEmblemIcon className="brand-emblem" />
        <div>
          <div className="brand-title">MAGIZOOLOGIST</div>
          <div className="brand-tagline">Códice del Santuario</div>
        </div>
      </div>

      <nav className="sidebar-scroll">
        {NAV_GROUPS.map((group) => {
          const items = NAV_SECTIONS.filter((section) => section.group === group.id);
          return (
            <div key={group.id} className="nav-group">
              <div className="nav-group-label">{group.label}</div>
              <div className="nav-list">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      end={item.path === '/'}
                      className={({ isActive }) =>
                        isActive ? 'nav-link active' : 'nav-link'
                      }
                    >
                      <Icon />
                      <span>{item.label}</span>
                      {item.id === 'social' && unreadCount > 0 && (
                        <span
                          className="status-pill gold"
                          style={{
                            marginLeft: 'auto',
                            padding: '0.05rem 0.45rem',
                            fontSize: '0.7rem',
                          }}
                        >
                          {unreadCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <NavLink to="/perfil" className="sidebar-footer" style={{ textDecoration: 'none' }}>
        <div className="sidebar-footer-title">{profile.displayName}</div>
        <div className="sidebar-footer-meta">
          {profile.sanctuaryName} · {user ? 'Conectado' : 'Iniciar sesión'}
        </div>
      </NavLink>
    </aside>
  );
}
