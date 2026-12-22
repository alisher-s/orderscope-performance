import { memo } from 'react';
import { countRender } from '@shared/perf/metrics';
import type { Currency } from '@shared/types';
import type { DashboardSummary } from '../lib/analytics';
import { formatMoney } from '../lib/format';

export const TopCustomers = memo(function TopCustomers({
  rows,
  currency,
}: {
  rows: DashboardSummary['topCustomers'];
  currency: Currency;
}) {
  countRender('TopCustomers');
  return (
    <div className="card">
      <h2>Top customers</h2>
      <table className="simple-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Country</th>
            <th className="num">Orders</th>
            <th className="num">Revenue</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.customer}>
              <td>{row.customer}</td>
              <td>{row.country}</td>
              <td className="num">{row.orders}</td>
              <td className="num">{formatMoney(row.revenue, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
