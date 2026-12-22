import { useCallback, useMemo } from 'react';
import { countRender } from '@shared/perf/metrics';
import type { OrderFilters, SortKey } from '@shared/types';
import { filterOrders, sortOrders, sumTotals } from '../lib/analytics';
import { formatMoney } from '../lib/format';
import { OrderDetails } from '../orders/OrderDetails';
import { OrdersTable } from '../orders/OrdersTable';
import { OrdersToolbar } from '../orders/OrdersToolbar';
import { useOrders } from '../state/DataContext';
import { useSettings } from '../state/SettingsContext';
import { useViewDispatch, useViewState } from '../state/ViewStateContext';

export default function OrdersPage() {
  countRender('OrdersPage');
  const orders = useOrders();
  const { currency } = useSettings().settings;
  const { filters, sort, selectedId } = useViewState();
  const dispatch = useViewDispatch();

  // useMemo chain: each step only reruns when its own inputs change.
  // Selecting a row changes neither `filters` nor `sort`, so nothing is re-filtered or re-sorted.
  const filtered = useMemo(() => filterOrders(orders, filters), [orders, filters]);
  const rows = useMemo(() => sortOrders(filtered, sort), [filtered, sort]);
  const shownValue = useMemo(() => formatMoney(sumTotals(filtered), currency), [filtered, currency]);
  const byId = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders]);
  const selected = selectedId == null ? null : (byId.get(selectedId) ?? null);

  // useCallback: stable references, so memoized children (toolbar, header, rows) can skip rendering.
  const handleFilterChange = useCallback((patch: Partial<OrderFilters>) => dispatch({ type: 'filters', patch }), [dispatch]);
  const handleSort = useCallback((key: SortKey) => dispatch({ type: 'sort', key }), [dispatch]);
  const handleSelect = useCallback((id: number) => dispatch({ type: 'select', id }), [dispatch]);
  const handleClose = useCallback(() => dispatch({ type: 'select', id: null }), [dispatch]);

  return (
    <>
      <OrdersToolbar filters={filters} onChange={handleFilterChange} shown={rows.length} total={orders.length} shownValue={shownValue} />
      <div className="orders-layout">
        <OrdersTable
          rows={rows}
          sort={sort}
          onSort={handleSort}
          selectedId={selectedId}
          onSelect={handleSelect}
          currency={currency}
        />
        {selected && <OrderDetails order={selected} orders={orders} currency={currency} onClose={handleClose} />}
      </div>
    </>
  );
}
