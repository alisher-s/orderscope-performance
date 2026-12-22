import { useLocation } from 'react-router';
import { countRender } from '@shared/perf/metrics';
import { useApp } from '../AppContext';

const TITLES: Record<string, string> = {
  '/': 'Sales overview',
  '/orders': 'Orders',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

export function Header() {
  countRender('Header');
  const { now, settings } = useApp();
  const { pathname } = useLocation();
  return (
    <header className="header">
      <h1>{TITLES[pathname] ?? 'OrderScope'}</h1>
      <div className="header-meta">
        <span>Last synced {now.toLocaleTimeString('en-GB')}</span>
        <span className="badge">{settings.currency}</span>
      </div>
    </header>
  );
}
