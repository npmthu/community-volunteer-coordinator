import { ATTENDANCE_CHECK_IN_PATH } from '@/constants/attendance';
import { extractQRToken } from './qr-token.utils';

export function getQRLoginRedirect(role: string, state: unknown): string | null {
  if (role.trim().toUpperCase() !== 'VOLUNTEER') {
    return null;
  }

  if (!state || typeof state !== 'object' || !('from' in state)) {
    return null;
  }

  const from = state.from;

  if (!from || typeof from !== 'object') {
    return null;
  }

  if (
    !('pathname' in from) ||
    from.pathname !== ATTENDANCE_CHECK_IN_PATH ||
    !('search' in from) ||
    typeof from.search !== 'string'
  ) {
    return null;
  }

  const token = extractQRToken(new URLSearchParams(from.search));

  if (!token) {
    return null;
  }

  const params = new URLSearchParams({ token });

  return `${ATTENDANCE_CHECK_IN_PATH}?${params.toString()}`;
}
