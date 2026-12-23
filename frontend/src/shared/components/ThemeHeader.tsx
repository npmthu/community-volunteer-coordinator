import { CoordinatorHeader } from './CoordinatorHeader';
import { VolunteerHeader } from './VolunteerHeader';
import { PublicHeader } from './PublicHeader';
import type { HeaderProps } from './Header';
import { HEADER_RULES } from '../../theme/uiSchema';

export function ThemeHeader({
  user,
  onSignOut,
  isSigningOut = HEADER_RULES.defaultSigningOut,
}: HeaderProps) {
  const role = user?.role?.trim().toUpperCase();

  if (!user) {
    return <PublicHeader />;
  }

  if (role === HEADER_RULES.coordinatorRole) {
    return <CoordinatorHeader user={user} onSignOut={onSignOut} isSigningOut={isSigningOut} />;
  }

  return <VolunteerHeader user={user} onSignOut={onSignOut} isSigningOut={isSigningOut} />;
}

export default ThemeHeader;
