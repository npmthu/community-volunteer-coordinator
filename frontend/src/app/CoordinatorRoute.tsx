import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { RootState } from './store';

export function CoordinatorRoute() {
  const auth = useSelector((state: RootState) => state.auth) as {
    authenticated: boolean;
    user?: { role?: string | null } | null;
    role?: string | null;
  };
  const location = useLocation();

  if (!auth.authenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const role = auth.user?.role ?? auth.role;

  if (role && role !== 'COORDINATOR') {
    return <Navigate to="/events" replace />;
  }

  return <Outlet />;
}
