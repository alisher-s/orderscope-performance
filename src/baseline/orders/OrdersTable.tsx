import { useEffect } from 'react';
import { countRender, mark } from '@shared/perf/metrics';
import type { Currency, Order, SortKey, SortState } from '@shared/types';
import { COLUMNS } from './columns';
import { OrderRow } from './OrderRow';

interface Props {
  rows: Order[];
  sort: SortState;
  onSort: (key: SortKey) => void;
  selectedId: number | null;
  onSelect: (id: number) => void;
  currency: Currency;
}

export function OrdersTable({ rows, sort, onSort, selectedId, onSelect, currency }: Props) {
  countRender('OrdersTable');

  useEffect(() => {
    mark('orders-table-mounted');
  }, []);

  return (
    <section className="grid" aria-label="Orders" data-testid="orders-grid">
      <div className="grid-row grid-head">
        {COLUMNS.map((col) => (
          <div key={col.label} className={col.numeric ? 'num' : undefined}>
            <button type="button" onClick={() => onSort(col.key)} data-sort={col.label}>
              {col.label}
              {sort.key === col.key ? (sort.direction === 'asc' ? ' ▲' : ' ▼') : ''}
            </button>
          </div>
        ))}
      </div>
      {/* BASELINE: every matching row is rendered into the DOM, 10,000 rows × 9 cells. */}
      <div className="grid-body" role="list">
        {rows.length === 0 && <div className="grid-empty">No orders match the filters.</div>}
        {rows.map((order) => (
          <OrderRow
            key={order.id}
            order={order}
            selected={order.id === selectedId}
            currency={currency}
            onSelect={() => onSelect(order.id)}
          />
        ))}
      </div>
    </section>
  );
}
