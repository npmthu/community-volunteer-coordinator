import { Link } from 'react-router-dom';
import logo from '../../assets/logo.svg';

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 shadow-sm backdrop-blur">
      <nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-3 sm:px-10 lg:px-12">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-[#3D552C]">
          <img src={logo} alt="CoordiNet logo" className="h-8 w-8 object-contain" />
          <span>CoordiNet</span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/register"
            className="rounded-full border border-[#3D552C] px-5 py-2 text-sm font-semibold text-[#3D552C] hover:bg-[#EEF3EB]"
          >
            Sign Up
          </Link>

          <Link
            to="/login"
            className="rounded-full bg-[#3D552C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2F4224]"
          >
            Login
          </Link>
        </div>
      </nav>
    </header>
  );
}

export default PublicHeader;
