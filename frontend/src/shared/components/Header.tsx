import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { buttonVariants } from '@/shared/components/Button';
import { UserAvatar } from '@/shared/components/UserAvatar';

export interface HeaderUser {
  fullName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  role?: string | null;
}

export interface HeaderProps {
  user?: HeaderUser | null;
  onSignOut?: () => void;
  isSigningOut?: boolean;
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 text-sm font-medium transition hover:text-primary ${isActive ? 'text-primary' : 'text-slate-600'}`;

export function Header({ user, onSignOut, isSigningOut = false }: HeaderProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDropdownOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDropdownOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 shadow-sm backdrop-blur">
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
          <NavLink to="/events" className={navLinkClass}>
            Explore events
          </NavLink>
          <NavLink to="/coordinator/events" className={navLinkClass}>
            Manage events
          </NavLink>

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-primary/40 hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                aria-expanded={isDropdownOpen}
                aria-haspopup="menu"
              >
                <UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="xs" />
                <span className="hidden max-w-36 truncate sm:inline">
                  {user.fullName || 'Account'}
                </span>
              </button>

              <AnimatePresence>
                {isDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -8 }}
                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-60 origin-top-right rounded-xl border border-slate-100 bg-white p-1.5 shadow-xl shadow-blue-950/5"
                  >
                    <div className="mb-1 rounded-lg bg-slate-50/70 px-3 py-2 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold text-slate-800">
                          {user.fullName || 'Volunteer'}
                        </span>
                        {user.role && (
                          <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-primary">
                            {user.role}
                          </span>
                        )}
                      </div>
                      {user.email && (
                        <p className="mt-1 truncate text-xs font-medium text-slate-500">
                          {user.email}
                        </p>
                      )}
                    </div>

                    <Link
                      to="/events"
                      role="menuitem"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-primary"
                    >
                      <CalendarDays className="h-4 w-4 text-slate-400" />
                      Explore events
                    </Link>

                    <Link
                      to="/login"
                      role="menuitem"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-primary"
                    >
                      <User className="h-4 w-4 text-slate-400" />
                      Account
                    </Link>

                    {onSignOut && (
                      <>
                        <div className="my-1 border-t border-slate-100" />
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onSignOut();
                          }}
                          disabled={isSigningOut}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                        >
                          <LogOut className="h-4 w-4 text-red-500" />
                          {isSigningOut ? 'Signing out...' : 'Sign out'}
                        </button>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <NavLink to="/login" className={navLinkClass}>
                Log in
              </NavLink>
              <NavLink
                to="/register"
                className={buttonVariants({
                  size: 'sm',
                  className: 'rounded-full px-4 py-2 text-sm font-semibold',
                })}
              >
                Join your neighbors
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
export default Header;
