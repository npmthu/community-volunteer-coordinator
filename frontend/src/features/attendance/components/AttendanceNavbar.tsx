import { Bell, ChevronDown, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import logo from '@/assets/logo.svg';
import { UserAvatar } from '@/shared/components/UserAvatar';

export function AttendanceNavbar() {
  return (
    <header className="pointer-events-auto mx-auto w-full max-w-6xl px-4 pt-4">
      <nav
        aria-label="Top navigation"
        className="flex h-14 items-center justify-between rounded-full border border-[#e5e9e2] bg-white/95 px-5 text-[#263522] shadow-sm backdrop-blur"
      >
        {/* Left: Logo + Navigation */}
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 text-sm font-bold tracking-tight text-[#263522]"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            <img src={logo} alt="CoordiNet logo" className="h-8 w-8 object-contain" />
            <span>CoordiNet</span>
          </Link>

          <div className="hidden items-center gap-5 text-xs font-medium sm:flex">
            <Link to="/" className="transition-colors hover:text-[#3d5a36]">
              Home
            </Link>

            <span className="inline-flex items-center gap-1 rounded-full bg-[#3d5a36] px-3 py-1.5 text-white">
              Features
              <ChevronDown className="h-3 w-3" />
            </span>
          </div>
        </div>

        {/* Right: Actions + User */}
        <div className="flex items-center gap-3.5 text-xs">
          <button
            type="button"
            aria-label="Messages"
            className="text-[#3d5a36] transition-colors hover:text-[#263522]"
          >
            <Mail className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-label="Notifications"
            className="text-[#3d5a36] transition-colors hover:text-[#263522]"
          >
            <Bell className="h-4 w-4" />
          </button>

          <span className="hidden font-medium md:inline">Hello, NAME</span>

          <div className="flex items-center gap-1">
            <UserAvatar name="NAME" size="xs" />
            <ChevronDown className="h-3 w-3 text-[#64715e]" />
          </div>

          <span className="rounded-full border border-[#dce3d8] bg-[#f3f6f0] px-2.5 py-1 text-[11px] font-semibold text-[#3d5a36]">
            ENG
          </span>
        </div>
      </nav>
    </header>
  );
}
