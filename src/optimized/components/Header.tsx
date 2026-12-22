import { memo } from 'react';
import { useLocation } from 'react-router';
import { countRender } from '@shared/perf/metrics';
import { useSettings } from '../state/SettingsContext';
import { LiveClock } from './LiveClock';

const TITLES: Record<string, string> = {
  '/': 'Sales overview',
  '/orders': 'Orders',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

export const Header = memo(function Header() {
  countRender('Header');
  const { currency } = useSettings().settings;
  const { pathname } = useLocation();
  return (
    <header className="header">
      <h1>{TITLES[pathname] ?? 'OrderScope'}</h1>
      <div className="header-meta">
        <LiveClock />
        <span className="badge">{currency}</span>
      </div>
    </header>
  );
});
