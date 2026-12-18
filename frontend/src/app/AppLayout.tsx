import { useSelector } from 'react-redux';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from '@/shared/components/Header';
import { selectCurrentUser } from './store';

export function AppLayout() {
  const { pathname } = useLocation();
  const currentUser = useSelector(selectCurrentUser);

  const isAttendancePage =
    pathname === '/attendance' || /^\/coordinator\/events\/[^/]+\/roster$/.test(pathname);

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-950">
      {!isAttendancePage && (
        <Header user={currentUser} />
      )}
      <main>
        <Outlet />
      </main>
      <footer className="mx-auto max-w-7xl border-t border-slate-200 px-4 py-10 text-sm text-slate-500 sm:px-6 lg:px-8">
        Small acts make a stronger community.
      </footer>
    </div>
  );
}
