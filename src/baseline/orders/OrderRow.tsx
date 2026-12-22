import { countRender } from '@shared/perf/metrics';
import type { Currency, Order } from '@shared/types';
import { formatDate, formatMoney } from '../lib/format';

interface Props {
  order: Order;
  selected: boolean;
  currency: Currency;
  onSelect: () => void;
}

// BASELINE: a plain component. It re-renders every time its parent does, and the
// parent passes a new `onSelect` arrow function each time anyway.
export function OrderRow({ order, selected, currency, onSelect }: Props) {
  countRender('OrderRow');
  return (
    <div
      className={selected ? 'grid-row is-selected' : 'grid-row'}
      role="listitem"
      aria-current={selected || undefined}
      tabIndex={0}
      data-id={order.id}
      onClick={onSelect}
      onKeyDown={(e) => e.key === 'Enter' && onSelect()}
    >
      <div>{order.orderNo}</div>
      <div>{formatDate(order.createdAt)}</div>
      <div>{order.customer}</div>
      <div>{order.country}</div>
      <div>{order.category}</div>
      <div>{order.product}</div>
      <div className="num">{order.quantity}</div>
      <div className="num">{formatMoney(order.total, currency)}</div>
      <div className={`status status--${order.status}`}>{order.status}</div>
    </div>
  );
}
