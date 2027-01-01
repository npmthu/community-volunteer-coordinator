import { Link } from 'react-router-dom';
import logo from '../../../assets/logo.svg';
import './Header.css';

export function PublicHeader() {
  return (
    <header className="coordi-topbar sticky top-0 z-50 border-b shadow-sm backdrop-blur">
      <nav className="mx-auto flex w-full max-w-[1380px] items-center justify-between px-6 py-1.5">
        <Link to="/" className="flex items-center gap-2">
          <img src={logo} alt="CoordiNet logo" className="coordi-logo-mark object-contain" />
          <span className="coordi-logo">CoordiNet</span>
        </Link>
      </nav>
    </header>
  );
}

export default PublicHeader;
