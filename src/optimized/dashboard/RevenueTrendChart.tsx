import { memo } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { countRender } from '@shared/perf/metrics';
import type { DashboardSummary } from '../lib/analytics';
import { LINE_MARGIN, thousands } from './chartFormat';

export const RevenueTrendChart = memo(function RevenueTrendChart({ data }: { data: DashboardSummary['byMonth'] }) {
  countRender('RevenueTrendChart');
  return (
    <div className="card">
      <h2>Revenue by month (USD)</h2>
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={LINE_MARGIN}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="month" stroke="var(--muted)" fontSize={12} />
            <YAxis stroke="var(--muted)" fontSize={12} tickFormatter={thousands} />
            <Tooltip />
            <Line type="monotone" dataKey="revenue" stroke="var(--accent)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});
