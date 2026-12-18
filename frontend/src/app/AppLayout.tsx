import { useDispatch, useSelector } from 'react-redux';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Header } from '@/shared/components/Header';
import { apolloClient } from '../lib/apollo-client';
import { clearSession, selectAuth } from './store';

export function AppLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(selectAuth);

  const isAttendancePage =
    pathname === '/attendance' || /^\/coordinator\/events\/[^/]+\/roster$/.test(pathname);

  async function handleSignOut() {
    dispatch(clearSession());
    await apolloClient.clearStore().catch(() => undefined);
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-950">
      {!isAttendancePage && <Header user={user} onSignOut={() => void handleSignOut()} />}
      <main>
        <Outlet />
      </main>

      <footer className="mx-auto max-w-6xl border-t border-slate-200 px-5 py-10 text-sm text-slate-500 sm:px-8">
        Small acts make a stronger community.
      </footer>
    </div>
  );
}

export default AppLayout;
