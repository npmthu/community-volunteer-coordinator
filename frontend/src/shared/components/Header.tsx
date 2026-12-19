import { CoordinatorHeader } from './CoordinatorHeader';
import { VolunteerHeader } from './VolunteerHeader';
import { PublicHeader } from './PublicHeader';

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
  const role = user?.role?.trim().toUpperCase();

  if (!user) {
    return <PublicHeader />;
  }

  if (role === 'COORDINATOR') {
    return <CoordinatorHeader user={user} onSignOut={onSignOut} isSigningOut={isSigningOut} />;
  }

  return <VolunteerHeader user={user} onSignOut={onSignOut} isSigningOut={isSigningOut} />;
}

export default Header;
