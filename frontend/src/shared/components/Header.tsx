import { ChevronDown, LogOut, User } from 'lucide-react';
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

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition hover:text-[#3d523e] ${
    isActive ? 'font-semibold text-[#3d523e]' : 'text-slate-600'
  }`;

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
    return () => document.removeEventListener('mousedown', handleClickOutside);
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
          <img src={logo} alt="CoordiNet logo" className="h-8 w-8" />
          <span>CoordiNet</span>
        </NavLink>

        <div className="flex items-center gap-5">
          <NavLink to="/coordinator/events" className={navLinkClass}>
            Explore events
          </NavLink>

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsOpen((value) => !value)}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 text-sm font-semibold text-slate-700"
              >
                <UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="xs" />
                <span className="hidden max-w-36 truncate sm:inline">
                  {user.fullName || 'Account'}
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {isOpen && (
                <div className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl">
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <p className="truncate text-sm font-bold text-slate-800">
                      {user.fullName || 'Account'}
                    </p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>

                  <Link
                    to="/profile"
                    onClick={() => setIsOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                  >
                    <User className="h-4 w-4" />
                    Profile
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isSigningOut}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" />
                    {isSigningOut ? 'Logging out...' : 'Logout'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-full bg-[#3d523e] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2f4030]"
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
