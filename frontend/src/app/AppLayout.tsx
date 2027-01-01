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
    <div className="min-h-screen bg-[var(--background)] text-slate-950">
      <Header user={user} onSignOut={() => void handleSignOut()} />

      <main>
        <Outlet />
      </main>
    </div>
  );
}

export default AppLayout;
