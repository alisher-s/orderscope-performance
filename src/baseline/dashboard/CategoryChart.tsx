import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { countRender } from '@shared/perf/metrics';
import type { Order, Region } from '@shared/types';
import { byRegion, revenueByCategory } from '../lib/analytics';

export function CategoryChart({ orders, region }: { orders: Order[]; region: Region | 'all' }) {
  countRender('CategoryChart');
  const data = revenueByCategory(byRegion(orders, region));
  return (
    <div className="card">
      <h2>Revenue by category (USD)</h2>
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 30 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis type="number" stroke="var(--muted)" fontSize={12} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
            <YAxis type="category" dataKey="category" stroke="var(--muted)" fontSize={12} width={90} />
            <Tooltip />
            <Bar dataKey="revenue" fill="var(--accent)" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
