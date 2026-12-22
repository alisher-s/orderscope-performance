import { countRender } from '@shared/perf/metrics';
import type { Currency, Order, Region } from '@shared/types';
import { byRegion, topCustomers } from '../lib/analytics';
import { formatMoney } from '../lib/format';

export function TopCustomers({ orders, region, currency }: { orders: Order[]; region: Region | 'all'; currency: Currency }) {
  countRender('TopCustomers');
  const rows = topCustomers(byRegion(orders, region));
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
}
