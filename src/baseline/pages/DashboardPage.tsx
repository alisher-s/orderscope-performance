import { REGIONS } from '@shared/data/reference';
import { countRender } from '@shared/perf/metrics';
import type { Region } from '@shared/types';
import { useApp } from '../AppContext';
import { CategoryChart } from '../dashboard/CategoryChart';
import { KpiCards } from '../dashboard/KpiCards';
import { RevenueTrendChart } from '../dashboard/RevenueTrendChart';
import { StatusChart } from '../dashboard/StatusChart';
import { TopCustomers } from '../dashboard/TopCustomers';

export function DashboardPage() {
  countRender('DashboardPage');
  const { orders, dashboardRegion, setDashboardRegion, settings } = useApp();

  return (
    <>
      <div className="toolbar">
        <label>
          Region{' '}
          <select
            className="field"
            data-testid="dashboard-region"
            value={dashboardRegion}
            onChange={(e) => setDashboardRegion(e.target.value as Region | 'all')}
          >
            <option value="all">All regions</option>
            {REGIONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </div>
      <KpiCards orders={orders} region={dashboardRegion} currency={settings.currency} />
      <div className="dash-grid">
        <RevenueTrendChart orders={orders} region={dashboardRegion} />
        <StatusChart orders={orders} region={dashboardRegion} />
        <CategoryChart orders={orders} region={dashboardRegion} />
        <TopCustomers orders={orders} region={dashboardRegion} currency={settings.currency} />
      </div>
    </>
  );
}
