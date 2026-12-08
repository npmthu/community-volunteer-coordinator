import { NavLink, Outlet } from 'react-router-dom';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition hover:text-emerald-800 ${isActive ? 'text-emerald-800' : 'text-stone-600'}`;

export function AppLayout() {
  return (
    <div className="min-h-screen bg-[#f5f6f1]">
      <header className="border-b border-stone-200/80 bg-white/80">
        <nav
          className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5"
          aria-label="Main navigation"
        >
          <NavLink
            to="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-emerald-950"
          >
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-full bg-emerald-800 text-sm text-white"
            >
              g
            </span>
            good neighbors
          </NavLink>
          <div className="flex items-center gap-7">
            <NavLink to="/events" className={linkClass}>
              Explore events
            </NavLink>
            <NavLink to="/login" className={linkClass}>
              Log in
            </NavLink>
            <NavLink
              to="/register"
              className="rounded-full bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900"
            >
              Join your neighbors
            </NavLink>
          </div>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="mx-auto max-w-6xl px-6 py-10 text-sm text-stone-500">
        Small acts make a stronger community.
      </footer>
    </div>
  );
}
