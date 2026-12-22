import { memo, useEffect, useMemo } from 'react';
import { List, type RowComponentProps } from 'react-window';
import { countRender, mark } from '@shared/perf/metrics';
import type { Currency, SortKey, SortState } from '@shared/types';
import type { PreparedOrder } from '../lib/prepare';
import { ROW_HEIGHT } from './columns';
import { GridHeader } from './GridHeader';
import { OrderRow } from './OrderRow';

interface RowData {
  rows: PreparedOrder[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  currency: Currency;
}

/**
 * Called by react-window for each *visible* row. react-window builds a new
 * `style` object on every render, so the positioned wrapper is kept separate
 * from the memoized row content, which never receives `style`.
 */
function VirtualRow({ index, style, ariaAttributes, rows, selectedId, onSelect, currency }: RowComponentProps<RowData>) {
  const order = rows[index]!;
  return (
    <div style={style} {...ariaAttributes}>
      <OrderRow order={order} selected={order.id === selectedId} currency={currency} onSelect={onSelect} />
    </div>
  );
}

// Stable key per order (not per position), defined once at module level as react-window requires.
const rowKey = (index: number, data: RowData) => data.rows[index]!.id;

interface Props extends RowData {
  sort: SortState;
  onSort: (key: SortKey) => void;
}

export const OrdersTable = memo(function OrdersTable({ rows, sort, onSort, selectedId, onSelect, currency }: Props) {
  countRender('OrdersTable');

  useEffect(() => {
    mark('orders-table-mounted');
  }, []);

  const rowProps = useMemo<RowData>(
    () => ({ rows, selectedId, onSelect, currency }),
    [rows, selectedId, onSelect, currency],
  );

  return (
    <section className="grid" aria-label="Orders" data-testid="orders-grid">
      <GridHeader sort={sort} onSort={onSort} />
      {rows.length === 0 ? (
        <div className="grid-empty">No orders match the filters.</div>
      ) : (
        // OPTIMIZED: virtualization. Only the ~20 rows in the viewport (plus a few
        // overscan rows) exist in the DOM, whatever the number of matching orders.
        <List
          className="grid-body"
          rowComponent={VirtualRow}
          rowCount={rows.length}
          rowHeight={ROW_HEIGHT}
          rowProps={rowProps}
          rowKey={rowKey}
          overscanCount={6}
        />
      )}
    </section>
  );
});
