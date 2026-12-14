import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '@/app/store';
import { Button } from '@/shared/components/Button';

export function AttendanceCheckInPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const authenticated = useSelector((state: RootState) => state.auth.authenticated);

  const shiftId = searchParams.get('shiftId');

  if (!authenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">QR Check-in Unavailable</h1>

        <p className="mt-3 text-sm text-slate-600">
          QR check-in is currently unavailable. Backend QR token verification has not been
          integrated yet.
        </p>

        {shiftId && <p className="mt-2 text-xs text-slate-500">Shift ID: {shiftId}</p>}

        <div className="mt-6 flex justify-center gap-3">
          <Link to="/events">
            <Button type="button" variant="outline">
              Back to Events
            </Button>
          </Link>

          <Link to="/">
            <Button type="button">Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
