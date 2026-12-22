import { memo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { countRender } from '@shared/perf/metrics';
import type { DashboardSummary } from '../lib/analytics';
import { BAR_MARGIN, thousands } from './chartFormat';

export const CategoryChart = memo(function CategoryChart({ data }: { data: DashboardSummary['byCategory'] }) {
  countRender('CategoryChart');
  return (
    <div className="card">
      <h2>Revenue by category (USD)</h2>
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={BAR_MARGIN}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis type="number" stroke="var(--muted)" fontSize={12} tickFormatter={thousands} />
            <YAxis type="category" dataKey="category" stroke="var(--muted)" fontSize={12} width={90} />
            <Tooltip />
            <Bar dataKey="revenue" fill="var(--accent)" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});
