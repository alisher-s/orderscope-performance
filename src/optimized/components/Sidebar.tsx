import { memo } from 'react';
import { NavLink } from 'react-router';
import { countRender } from '@shared/perf/metrics';
import { formatInteger } from '../lib/format';
import { prefetchRoute, type RoutePath } from '../routes';
import { useOrders } from '../state/DataContext';

const LINKS: { to: RoutePath; label: string }[] = [
  { to: '/', label: 'Dashboard' },
  { to: '/orders', label: 'Orders' },
  { to: '/reports', label: 'Reports' },
  { to: '/settings', label: 'Settings' },
];

// OPTIMIZED: memo + a context that never changes, so the sidebar renders once.
export const Sidebar = memo(function Sidebar() {
  countRender('Sidebar');
  const orders = useOrders();
  return (
    <nav className="sidebar" aria-label="Main">
      <div className="brand">
        Order<span>Scope</span>
      </div>
      {LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.to === '/'}
          className="nav-link"
          // Start downloading the page's chunk as soon as the user shows intent.
          onPointerEnter={() => prefetchRoute(link.to)}
          onFocus={() => prefetchRoute(link.to)}
        >
          {link.label}
        </NavLink>
      ))}
      <div className="sidebar-footer">
        {formatInteger(orders.length)} orders loaded
        <br />
        Version: optimized
      </div>
    </nav>
  );
});
