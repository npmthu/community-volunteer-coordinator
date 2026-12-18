import { Bell, ChevronDown, LogOut, MessagesSquare, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import logo from '../../assets/logo.svg';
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

export function Header({ user, onSignOut, isSigningOut = false }: HeaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const displayName = user?.fullName || 'User';
  const normalizedRole = user?.role?.trim().toUpperCase();
  const isCoordinator = normalizedRole === 'COORDINATOR';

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
    navigate('/login', { replace: true });
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 shadow-sm backdrop-blur">
      <nav className="mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-6 py-3 sm:px-10 lg:px-12">
        <div className="flex flex-1 items-center gap-8">
          <NavLink to="/" className="flex items-center gap-2 text-lg font-bold text-[#3D552C]">
            <img src={logo} alt="CoordiNet logo" className="h-8 w-8 object-contain" />
            <span>CoordiNet</span>
          </NavLink>

          {user && (
            <button
              type="button"
              className="hidden items-center gap-1 rounded-full bg-[#3D552C] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2F4224] sm:flex"
            >
              Features
              <ChevronDown className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-1 items-center justify-end gap-4">
          {user && isCoordinator && (
            <Link
              to="/coordinator/communication"
              aria-label="Communication"
              className="rounded-full p-2 text-[#3D552C] transition hover:bg-[#EEF3EB]"
            >
              <MessagesSquare className="h-5 w-5" />
            </Link>
          )}

          {user && (
            <button
              type="button"
              aria-label="Notifications"
              className="rounded-full p-2 text-[#3D552C] transition hover:bg-[#EEF3EB]"
            >
              <Bell className="h-5 w-5" />
            </button>
          )}

          {user ? (
            <>
              <span className="hidden text-sm font-medium text-slate-700 md:inline">
                Hello, {displayName}
              </span>

              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsOpen((value) => !value)}
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-2.5 transition hover:border-[#3D552C]/40"
                >
                  <UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="xs" />

                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl"
                  >
                    <div className="rounded-xl bg-slate-50 px-3 py-2">
                      <p className="truncate text-sm font-bold text-slate-800">{displayName}</p>

                      {user.email && (
                        <p className="truncate text-xs text-slate-500">{user.email}</p>
                      )}

                      {user.role && (
                        <span className="mt-2 inline-flex rounded-full bg-[#E1EBDD] px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#3D552C]">
                          {user.role}
                        </span>
                      )}
                    </div>

                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setIsOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-[#3D552C]"
                    >
                      <User className="h-4 w-4" />
                      Profile
                    </Link>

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
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-full bg-[#3D552C] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#2F4224]"
            >
              Login
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Header;
