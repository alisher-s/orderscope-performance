import { memo } from 'react';
import { countRender } from '@shared/perf/metrics';
import type { Currency } from '@shared/types';
import { formatDate, formatMoney } from '../lib/format';
import type { PreparedOrder } from '../lib/prepare';

interface Props {
  order: PreparedOrder;
  selected: boolean;
  currency: Currency;
  /** Must be referentially stable (useCallback in the page), or memo is useless. */
  onSelect: (id: number) => void;
}

// OPTIMIZED: React.memo. When the selection changes only the two rows whose
// `selected` prop flips re-render; the others are skipped.
export const OrderRow = memo(function OrderRow({ order, selected, currency, onSelect }: Props) {
  countRender('OrderRow');
  return (
    <div
      className={selected ? 'grid-row is-selected' : 'grid-row'}
      aria-current={selected || undefined}
      tabIndex={0}
      data-id={order.id}
      onClick={() => onSelect(order.id)}
      onKeyDown={(e) => e.key === 'Enter' && onSelect(order.id)}
    >
      <div>{order.orderNo}</div>
      <div>{formatDate(order.ts)}</div>
      <div>{order.customer}</div>
      <div>{order.country}</div>
      <div>{order.category}</div>
      <div>{order.product}</div>
      <div className="num">{order.quantity}</div>
      <div className="num">{formatMoney(order.total, currency)}</div>
      <div className={`status status--${order.status}`}>{order.status}</div>
    </div>
  );
});
