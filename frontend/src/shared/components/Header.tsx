import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ChevronDown, LogOut, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import logo from '../../assets/logo.svg';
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
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  function handleLogout() {
    setIsOpen(false);

    if (onSignOut) {
      onSignOut();
      return;
    }

    localStorage.removeItem('token');
    localStorage.removeItem('accessToken');
    navigate('/login');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 shadow-sm backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <NavLink to="/" className="flex items-center gap-2.5 text-lg font-bold text-slate-950">
          <img src={logo} alt="CoordiNet logo" className="h-8 w-8 object-contain" />
          <span>CoordiNet</span>
        </NavLink>

        <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 sm:gap-x-6">
          <NavLink to="/events" className={navLinkClass}>
            Explore events
          </NavLink>

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsOpen((value) => !value)}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 text-sm font-semibold text-slate-700 transition hover:border-[#3d523e]/40 hover:text-[#3d523e]"
              >
                <UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="xs" />

                <span className="hidden max-w-36 truncate sm:inline">
                  {user.fullName || 'Account'}
                </span>

                <ChevronDown
                  className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -8 }}
                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-60 origin-top-right rounded-2xl border border-slate-100 bg-white p-2 shadow-xl"
                  >
                    <div className="rounded-xl bg-slate-50 px-3 py-2">
                      <p className="truncate text-sm font-bold text-slate-800">
                        {user.fullName || 'Account'}
                      </p>

                      {user.email && (
                        <p className="truncate text-xs text-slate-500">{user.email}</p>
                      )}

                      {user.role && (
                        <p className="mt-1 text-xs font-semibold uppercase text-[#3d523e]">
                          {user.role}
                        </p>
                      )}
                    </div>

                    <Link
                      to="/events"
                      role="menuitem"
                      onClick={() => setIsOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-[#3d523e]"
                    >
                      <CalendarDays className="h-4 w-4" />
                      Explore events
                    </Link>

                    {(user.role === 'COORDINATOR' || user.role === 'VOLUNTEER') && (
                      <Link
                        to="/profile"
                        role="menuitem"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-primary"
                      >
                        <UserRound className="h-4 w-4 text-slate-400" />
                        My Profile
                      </Link>
                    )}

                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      disabled={isSigningOut}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4" />
                      {isSigningOut ? 'Logging out...' : 'Logout'}
                    </button>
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
