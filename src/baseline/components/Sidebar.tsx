import { NavLink } from 'react-router';
import { countRender } from '@shared/perf/metrics';
import { useApp } from '../AppContext';

export function Sidebar() {
  countRender('Sidebar');
  const { orders } = useApp();
  return (
    <nav className="sidebar" aria-label="Main">
      <div className="brand">
        Order<span>Scope</span>
      </div>
      <NavLink to="/" end className="nav-link">
        Dashboard
      </NavLink>
      <NavLink to="/orders" className="nav-link">
        Orders
      </NavLink>
      <NavLink to="/reports" className="nav-link">
        Reports
      </NavLink>
      <NavLink to="/settings" className="nav-link">
        Settings
      </NavLink>
      <div className="sidebar-footer">
        {orders.length.toLocaleString('en-US')} orders loaded
        <br />
        Version: baseline
      </div>
    </nav>
  );
}
