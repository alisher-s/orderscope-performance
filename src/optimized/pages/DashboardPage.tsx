import { useCallback, useMemo, type ChangeEvent } from 'react';
import { REGIONS } from '@shared/data/reference';
import { countRender } from '@shared/perf/metrics';
import type { Region } from '@shared/types';
import { CategoryChart } from '../dashboard/CategoryChart';
import { KpiCards } from '../dashboard/KpiCards';
import { RevenueTrendChart } from '../dashboard/RevenueTrendChart';
import { StatusChart } from '../dashboard/StatusChart';
import { TopCustomers } from '../dashboard/TopCustomers';
import { byRegion, summarize } from '../lib/analytics';
import { useOrders } from '../state/DataContext';
import { useSettings } from '../state/SettingsContext';
import { useViewDispatch, useViewState } from '../state/ViewStateContext';

export default function DashboardPage() {
  countRender('DashboardPage');
  const orders = useOrders();
  const { currency } = useSettings().settings;
  const region = useViewState().dashboardRegion;
  const dispatch = useViewDispatch();

  // useMemo: filter once and aggregate once (single pass) per region, instead of
  // once per widget per render. The result objects keep their identity until the
  // region changes, which is what lets the memoized widgets below skip rendering.
  const summary = useMemo(() => summarize(byRegion(orders, region)), [orders, region]);

  const handleRegionChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => dispatch({ type: 'dashboardRegion', region: e.target.value as Region | 'all' }),
    [dispatch],
  );

  return (
    <>
      <div className="toolbar">
        <label>
          Region{' '}
          <select className="field" data-testid="dashboard-region" value={region} onChange={handleRegionChange}>
            <option value="all">All regions</option>
            {REGIONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </div>
      <KpiCards kpis={summary.kpis} currency={currency} />
      <div className="dash-grid">
        <RevenueTrendChart data={summary.byMonth} />
        <StatusChart data={summary.byStatus} />
        <CategoryChart data={summary.byCategory} />
        <TopCustomers rows={summary.topCustomers} currency={currency} />
      </div>
    </>
  );
}
