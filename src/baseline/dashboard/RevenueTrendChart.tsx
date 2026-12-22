import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { countRender } from '@shared/perf/metrics';
import type { Order, Region } from '@shared/types';
import { byRegion, revenueByMonth } from '../lib/analytics';

export function RevenueTrendChart({ orders, region }: { orders: Order[]; region: Region | 'all' }) {
  countRender('RevenueTrendChart');
  const data = revenueByMonth(byRegion(orders, region));
  return (
    <div className="card">
      <h2>Revenue by month (USD)</h2>
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="month" stroke="var(--muted)" fontSize={12} />
            <YAxis stroke="var(--muted)" fontSize={12} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
            <Tooltip />
            <Line type="monotone" dataKey="revenue" stroke="var(--accent)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
