import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getRowCount } from '@shared/config';
import { generateOrders } from '@shared/data/generateOrders';
import type { Order, OrderFilters, Region, Settings, SortState } from '@shared/types';

/**
 * BASELINE: one context for everything — data, filters, selection, settings and
 * a clock that ticks every second. The value is a new object on every render,
 * so every consumer re-renders whenever *anything* changes, including once per
 * second because of `now`.
 */
interface AppState {
  orders: Order[];
  filters: OrderFilters;
  setFilters: (filters: OrderFilters) => void;
  sort: SortState;
  setSort: (sort: SortState) => void;
  selectedId: number | null;
  setSelectedId: (id: number | null) => void;
  dashboardRegion: Region | 'all';
  setDashboardRegion: (region: Region | 'all') => void;
  settings: Settings;
  setSettings: (settings: Settings) => void;
  now: Date;
}

const AppContext = createContext<AppState | null>(null);

function loadSettings(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem('orderscope:settings') ?? 'null') as Settings | null;
    if (saved) return saved;
  } catch {
    // ignore corrupt storage
  }
  return { theme: 'light', currency: 'USD' };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [orders] = useState(() => generateOrders(getRowCount()));
  const [filters, setFilters] = useState<OrderFilters>({ query: '', status: 'all', region: 'all' });
  const [sort, setSort] = useState<SortState>({ key: 'createdAt', direction: 'desc' });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [dashboardRegion, setDashboardRegion] = useState<Region | 'all'>('all');
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [now, setNow] = useState(() => new Date());

  // "Last synced" clock in the header.
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    localStorage.setItem('orderscope:settings', JSON.stringify(settings));
  }, [settings]);

  return (
    <AppContext.Provider
      value={{
        orders,
        filters,
        setFilters,
        sort,
        setSort,
        selectedId,
        setSelectedId,
        dashboardRegion,
        setDashboardRegion,
        settings,
        setSettings,
        now,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppState {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside <AppProvider>');
  return value;
}
