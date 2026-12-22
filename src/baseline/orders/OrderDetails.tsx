import { countRender } from '@shared/perf/metrics';
import type { Currency, Order } from '@shared/types';
import { ordersOfCustomer } from '../lib/analytics';
import { formatDate, formatDateTime, formatMoney } from '../lib/format';

interface Props {
  order: Order;
  orders: Order[];
  currency: Currency;
  onClose: () => void;
}

export function OrderDetails({ order, orders, currency, onClose }: Props) {
  countRender('OrderDetails');
  // BASELINE: scans all orders on every render (including every clock tick).
  const history = ordersOfCustomer(orders, order.customer);
  const lifetime = history.reduce((sum, o) => sum + o.total, 0);

  return (
    <aside className="card details" aria-label="Order details" data-testid="order-details">
      <button type="button" className="btn details-close" onClick={onClose} aria-label="Close details">
        ✕
      </button>
      <h2>{order.orderNo}</h2>
      <dl>
        <dt>Placed</dt>
        <dd>{formatDateTime(order.createdAt)}</dd>
        <dt>Customer</dt>
        <dd>{order.customer}</dd>
        <dt>Email</dt>
        <dd>{order.email}</dd>
        <dt>Country</dt>
        <dd>
          {order.country} ({order.region})
        </dd>
        <dt>Product</dt>
        <dd>{order.product}</dd>
        <dt>Quantity</dt>
        <dd>{order.quantity}</dd>
        <dt>Unit price</dt>
        <dd>{formatMoney(order.unitPrice, currency)}</dd>
        <dt>Discount</dt>
        <dd>{order.discount ? `${order.discount * 100} %` : '—'}</dd>
        <dt>Total</dt>
        <dd>
          <strong>{formatMoney(order.total, currency)}</strong>
        </dd>
        <dt>Status</dt>
        <dd className={`status status--${order.status}`}>{order.status}</dd>
        <dt>Channel</dt>
        <dd>{order.channel}</dd>
        <dt>Payment</dt>
        <dd>{order.payment}</dd>
      </dl>
      <h3>
        Customer history: {history.length} orders, {formatMoney(lifetime, currency)}
      </h3>
      <table className="simple-table">
        <tbody>
          {history.slice(0, 12).map((o) => (
            <tr key={o.id}>
              <td>{formatDate(o.createdAt)}</td>
              <td>{o.product}</td>
              <td className="num">{formatMoney(o.total, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </aside>
  );
}
