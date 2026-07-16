import { NavLink, Outlet } from 'react-router-dom';

export function AppLayout() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <NavLink to="/tickets" className="brand">
            Support Tickets
          </NavLink>
          <nav className="app-nav" aria-label="Main">
            <NavLink to="/tickets" end>
              Tickets
            </NavLink>
            <NavLink to="/tickets/new">Create ticket</NavLink>
          </nav>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
