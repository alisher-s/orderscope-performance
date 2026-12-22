import { memo } from 'react';
import { countRender } from '@shared/perf/metrics';
import type { Currency } from '@shared/types';
import type { DashboardSummary } from '../lib/analytics';
import { formatInteger, formatMoney, formatPercent } from '../lib/format';

const KpiCard = memo(function KpiCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  countRender('KpiCard');
  return (
    <div className="card">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-hint">{hint}</div>
    </div>
  );
});

export const KpiCards = memo(function KpiCards({ kpis, currency }: { kpis: DashboardSummary['kpis']; currency: Currency }) {
  countRender('KpiCards');
  return (
    <section className="kpis" aria-label="Key figures">
      <KpiCard label="Revenue" value={formatMoney(kpis.revenue, currency)} hint="Excludes cancelled and returned orders" />
      <KpiCard label="Orders" value={formatInteger(kpis.orders)} hint="All statuses" />
      <KpiCard label="Average order value" value={formatMoney(kpis.averageOrderValue, currency)} hint="Paid orders only" />
      <KpiCard label="Return rate" value={formatPercent(kpis.returnRate)} hint="Returned / delivered" />
    </section>
  );
});
