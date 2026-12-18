import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { selectAuth } from './store';

export function VolunteerRoute() {
  const { token, user, status } = useSelector(selectAuth);
  const location = useLocation();

  if (status === 'hydrating') {
    return <p>Checking session...</p>;
  }

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role?.trim().toUpperCase() !== 'VOLUNTEER') {
    return <Navigate to="/coordinator/homepage" replace />;
  }

  return <Outlet />;
}
