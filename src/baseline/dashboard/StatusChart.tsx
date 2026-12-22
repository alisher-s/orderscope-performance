import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { countRender } from '@shared/perf/metrics';
import type { Order, Region } from '@shared/types';
import { byRegion, statusBreakdown } from '../lib/analytics';

const COLORS: Record<string, string> = {
  Delivered: '#1f8a4c',
  Shipped: '#2f6fb3',
  Processing: '#b26b00',
  Cancelled: '#c0392b',
  Returned: '#8e44ad',
};

export function StatusChart({ orders, region }: { orders: Order[]; region: Region | 'all' }) {
  countRender('StatusChart');
  const data = statusBreakdown(byRegion(orders, region));
  return (
    <div className="card">
      <h2>Orders by status</h2>
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="count" nameKey="status" innerRadius={55} outerRadius={90} isAnimationActive={false}>
              {data.map((entry) => (
                <Cell key={entry.status} fill={COLORS[entry.status]} />
              ))}
            </Pie>
            <Legend />
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
