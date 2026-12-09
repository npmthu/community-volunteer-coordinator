import { NavLink, Outlet } from 'react-router-dom';
import { buttonVariants } from '../lib/button-variants';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 text-sm font-medium transition hover:text-primary ${isActive ? 'text-primary' : 'text-slate-600'}`;

export function AppLayout() {
  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-950">
      <header className="border-b border-slate-100 bg-white/95 shadow-sm backdrop-blur">
        <nav
          className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8"
          aria-label="Main navigation"
        >
          <NavLink
            to="/"
            className="flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight text-slate-950"
          >
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-full bg-primary text-sm text-white"
            >
              g
            </span>
            StarWars
          </NavLink>
          <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 sm:gap-x-6">
            <NavLink to="/events" className={linkClass}>
              Explore events
            </NavLink>
            <NavLink to="/login" className={linkClass}>
              Log in
            </NavLink>
            <NavLink to="/register" className={buttonVariants({ size: 'sm' })}>
              Join your neighbors
            </NavLink>
          </div>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="mx-auto max-w-7xl border-t border-slate-200 px-4 py-10 text-sm text-slate-500 sm:px-6 lg:px-8">
        Small acts make a stronger community.
      </footer>
    </div>
  );
}
