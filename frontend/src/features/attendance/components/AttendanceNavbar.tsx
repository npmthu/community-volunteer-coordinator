import { Link } from 'react-router-dom';

export function AttendanceNavbar() {
  return (
    <header className="pointer-events-auto mx-auto w-full max-w-6xl px-4 pt-4">
      <nav
        aria-label="Top navigation"
        className="flex h-12 items-center justify-between rounded-full bg-white/95 px-5 text-slate-900 shadow-sm backdrop-blur"
      >
        {/* Left: Logo + Nav links */}
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="text-sm font-bold tracking-tight text-slate-900"
            style={{ fontFamily: "'Lora', Georgia, serif" }}
          >
            LOGO <span className="font-semibold">CoordiNet</span>
          </Link>

          <div className="hidden items-center gap-5 text-xs font-medium text-slate-800 sm:flex">
            <Link to="/" className="hover:text-[#3d5a36]">
              Home
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#3d5a36] px-3 py-1 text-white">
              <span>Features</span>
              <span className="text-[10px]">⌄</span>
            </span>
          </div>
        </div>

        {/* Right: Icons + Hello, NAME + Avatar + ENG */}
        <div className="flex items-center gap-3.5 text-xs text-slate-800">
          <button
            type="button"
            aria-label="Messages"
            className="text-slate-700 hover:text-slate-950"
          >
            ✉
          </button>
          <button
            type="button"
            aria-label="Notifications"
            className="text-slate-700 hover:text-slate-950"
          >
            🔔
          </button>

          <span className="hidden font-medium md:inline">Hello, NAME</span>

          <div className="flex items-center gap-1">
            <div className="h-6 w-6 rounded-full bg-slate-300" />
            <span className="text-[10px] text-slate-600">⌄</span>
          </div>

          <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800">
            ENG
          </span>
        </div>
      </nav>
    </header>
  );
}
