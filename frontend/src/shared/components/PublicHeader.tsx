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
      </nav>
    </header>
  );
}

export default PublicHeader;
