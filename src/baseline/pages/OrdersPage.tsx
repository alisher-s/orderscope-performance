import _ from 'lodash';
import { countRender } from '@shared/perf/metrics';
import type { SortKey } from '@shared/types';
import { useApp } from '../AppContext';
import { filterOrders, sortOrders } from '../lib/analytics';
import { formatMoney } from '../lib/format';
import { OrderDetails } from '../orders/OrderDetails';
import { OrdersTable } from '../orders/OrdersTable';
import { OrdersToolbar } from '../orders/OrdersToolbar';

export function OrdersPage() {
  countRender('OrdersPage');
  const { orders, filters, setFilters, sort, setSort, selectedId, setSelectedId, settings } = useApp();

  // BASELINE: recomputed on every render — every keystroke, every selection and every clock tick.
  const rows = sortOrders(filterOrders(orders, filters), sort);
  const selected = orders.find((o) => o.id === selectedId) ?? null;

  const handleSort = (key: SortKey) =>
    setSort({ key, direction: sort.key === key && sort.direction === 'desc' ? 'asc' : 'desc' });

  return (
    <>
      <OrdersToolbar
        filters={filters}
        onChange={(patch) => setFilters({ ...filters, ...patch })}
        shown={rows.length}
        total={orders.length}
        shownValue={formatMoney(_.sumBy(rows, 'total'), settings.currency)}
      />
      <div className="orders-layout">
        <OrdersTable
          rows={rows}
          sort={sort}
          onSort={handleSort}
          selectedId={selectedId}
          onSelect={(id) => setSelectedId(id)}
          currency={settings.currency}
        />
        {selected && (
          <OrderDetails order={selected} orders={orders} currency={settings.currency} onClose={() => setSelectedId(null)} />
        )}
      </div>
    </>
  );
}
