import { Outlet, useLocation } from 'react-router-dom';
import { AmbientMotes } from './AmbientMotes';
import { SidebarNav } from './SidebarNav';
import { TopBar } from './TopBar';
import { MobileBottomNav } from './MobileBottomNav';

const EXPLORATION_ROUTES = new Set(['/exploracion', '/expediciones']);

export function AppLayout() {
  const { pathname } = useLocation();
  const backdropSrc = EXPLORATION_ROUTES.has(pathname)
    ? `${import.meta.env.BASE_URL}assets/exploration-backdrop.jpg`
    : `${import.meta.env.BASE_URL}assets/sanctuary-backdrop.jpg`;

  return (
    <div className="app-shell">
      <div
        className="shell-backdrop"
        style={{ backgroundImage: `url(${backdropSrc})` }}
        aria-hidden="true"
      />
      <AmbientMotes />

      <SidebarNav />

      <div className="main-column">
        <TopBar />
        <main className="page-container">
          <Outlet />
        </main>
      </div>

      <MobileBottomNav />
    </div>
  );
}
