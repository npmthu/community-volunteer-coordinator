import { Link } from 'react-router-dom';
import { HEADER_UI } from '../../theme/uiSchema';
import logo from '../../assets/logo.svg';

export function PublicHeader() {
  return (
    <header className={HEADER_UI.bar}>
      <nav className={HEADER_UI.nav}>
        <div className={HEADER_UI.brandGroup}>
          <Link to="/" className={HEADER_UI.brandLink}>
            <img src={logo} alt="CoordiNet logo" className={HEADER_UI.logo} />
            <span className={HEADER_UI.brand}>CoordiNet</span>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-3">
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
