import { Outlet, useLocation } from 'react-router';

export function Layout() {
  const { pathname } = useLocation();
  return (
    <main className={pathname.startsWith('/orders') ? 'main main--fill' : 'main'}>
      <Outlet />
    </main>
  );
}
