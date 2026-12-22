import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router';

export function Layout() {
  const { pathname } = useLocation();
  return (
    <main className={pathname.startsWith('/orders') ? 'main main--fill' : 'main'}>
      {/* The fallback is shown while a page's chunk downloads; the shell (sidebar, header) stays on screen. */}
      <Suspense fallback={<div className="page-loading" role="status">Loading…</div>}>
        <Outlet />
      </Suspense>
    </main>
  );
}
