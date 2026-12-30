import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectAuth } from '@/app/store';
import { extractQRToken } from '@/features/attendance/qr-token.utils';
import {
  VolunteerCheckInNotice,
  VolunteerCheckInResult,
} from '@/features/attendance/components/qr/VolunteerCheckInResult';

export function AttendanceCheckInPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { token, user, status } = useSelector(selectAuth);
  const qrToken = extractQRToken(searchParams);

  if (!qrToken) {
    return <VolunteerCheckInNotice status="INVALID_QR" />;
  }

  if (status === 'hydrating') {
    return (
      <section className="mx-auto max-w-lg px-4 py-16 text-center">
        <p role="status" className="text-sm text-muted-foreground">
          Checking your session...
        </p>
      </section>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role.trim().toUpperCase() !== 'VOLUNTEER') {
    return <VolunteerCheckInNotice status="ACCESS_DENIED" />;
  }

  return (
    <VolunteerCheckInResult key={`${user.id}:${qrToken}`} qrToken={qrToken} volunteerId={user.id} />
  );
}
