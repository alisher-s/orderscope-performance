import { countRender } from '@shared/perf/metrics';
import type { Currency, Order, Region } from '@shared/types';
import { averageOrderValue, byRegion, returnRate, totalRevenue } from '../lib/analytics';
import { formatMoney, formatPercent } from '../lib/format';

interface Props {
  orders: Order[];
  region: Region | 'all';
  currency: Currency;
}

function KpiCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  countRender('KpiCard');
  return (
    <div className="card">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-hint">{hint}</div>
    </div>
  );
}

export function KpiCards({ orders, region, currency }: Props) {
  countRender('KpiCards');
  return (
    <section className="kpis" aria-label="Key figures">
      <KpiCard label="Revenue" value={formatMoney(totalRevenue(byRegion(orders, region)), currency)} hint="Excludes cancelled and returned orders" />
      <KpiCard label="Orders" value={byRegion(orders, region).length.toLocaleString('en-US')} hint="All statuses" />
      <KpiCard label="Average order value" value={formatMoney(averageOrderValue(byRegion(orders, region)), currency)} hint="Paid orders only" />
      <KpiCard label="Return rate" value={formatPercent(returnRate(byRegion(orders, region)))} hint="Returned / delivered" />
    </section>
  );
}
