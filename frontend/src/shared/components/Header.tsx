import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import logo from '@/assets/logo.svg';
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
  `shrink-0 text-sm font-medium transition hover:text-[#3d523e] ${
    isActive ? 'font-semibold text-[#3d523e]' : 'text-slate-600'
  }`;

export function Header({ user, onSignOut, isSigningOut = false }: HeaderProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const currentUser: HeaderUser = user ?? {
    fullName: 'Coordinator',
    email: 'coordinator@example.com',
    role: 'COORDINATOR',
  };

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

  function handleLogout() {
    setIsDropdownOpen(false);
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
      <nav
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-8"
        aria-label="Main navigation"
      >
        <NavLink
          to="/"
          className="flex shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight text-slate-950"
        >
          <img src={logo} alt="CoordiNet logo" className="h-8 w-8 object-contain" />
          <span>CoordiNet</span>
        </NavLink>

        <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-2 sm:gap-x-6">
          <NavLink to="/coordinator/events" className={navLinkClass}>
            Explore events
          </NavLink>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pr-3 pl-1.5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:border-[#3d523e]/40 hover:text-[#3d523e] focus:ring-2 focus:ring-[#3d523e]/20 focus:outline-none"
              aria-expanded={isDropdownOpen}
              aria-haspopup="menu"
            >
              <UserAvatar name={currentUser.fullName} avatarUrl={currentUser.avatarUrl} size="xs" />
              <span className="hidden max-w-36 truncate sm:inline">
                {currentUser.fullName || 'Account'}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
                  isDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {isDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -8 }}
                  transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-60 origin-top-right rounded-2xl border border-slate-100 bg-white p-1.5 shadow-xl shadow-slate-950/5"
                >
                  <div className="mb-1 rounded-xl bg-slate-50/80 px-3 py-2.5 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-slate-800">
                        {currentUser.fullName || 'Account'}
                      </span>
                      {currentUser.role && (
                        <span className="rounded-full border border-[#3d523e]/20 bg-[#3d523e]/10 px-2 py-0.5 text-[10px] font-bold text-[#3d523e]">
                          {currentUser.role}
                        </span>
                      )}
                    </div>
                    {currentUser.email && (
                      <p className="mt-1 truncate text-xs font-medium text-slate-500">
                        {currentUser.email}
                      </p>
                    )}
                  </div>

                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#3d523e]"
                  >
                    <User className="h-4 w-4 text-slate-400" />
                    Profile
                  </Link>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    disabled={isSigningOut}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4 text-red-500" />
                    {isSigningOut ? 'Logging out...' : 'Logout'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </nav>
    </header>
  );
}

export default Header;
