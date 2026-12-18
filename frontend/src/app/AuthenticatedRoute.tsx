import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { selectAuth } from './store';

export function AuthenticatedRoute() {
  const { token, user, status } = useSelector(selectAuth);
  const location = useLocation();

  if (status === 'hydrating') {
    return (
      <section className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-sm text-slate-500" role="status" aria-live="polite">
          Checking your session...
        </p>
      </section>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
