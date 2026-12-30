import { useDispatch, useSelector } from 'react-redux';
import { Outlet, useNavigate } from 'react-router-dom';
import { Header } from '@/shared/components/Header/Header';
import { apolloClient } from '../lib/apollo-client';
import { clearSession, selectAuth } from './store';

export function AppLayout() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(selectAuth);

  async function handleSignOut() {
    dispatch(clearSession());
    await apolloClient.clearStore().catch(() => undefined);
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-950">
      <Header user={user} onSignOut={() => void handleSignOut()} />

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
