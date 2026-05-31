import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from './BottomNav';

export const AppShell = () => {
  const location = useLocation();
  // Hide nav on full-immersive routes (none for now, but keep flexible)
  const hideNav = location.pathname.startsWith('/auth');

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-background">
      <main className="relative flex-1 overflow-hidden">
        <Outlet />
      </main>
      {!hideNav && <BottomNav />}
    </div>
  );
};