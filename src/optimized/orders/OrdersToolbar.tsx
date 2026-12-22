import { memo } from 'react';
import { REGIONS, STATUSES } from '@shared/data/reference';
import { countRender } from '@shared/perf/metrics';
import type { OrderFilters } from '@shared/types';
import { formatInteger } from '../lib/format';

interface Props {
  filters: OrderFilters;
  onChange: (patch: Partial<OrderFilters>) => void;
  shown: number;
  total: number;
  shownValue: string;
}

export const OrdersToolbar = memo(function OrdersToolbar({ filters, onChange, shown, total, shownValue }: Props) {
  countRender('OrdersToolbar');
  return (
    <div className="toolbar">
      <input
        type="search"
        className="field"
        placeholder="Search order, customer, country, product…"
        aria-label="Search orders"
        data-testid="orders-search"
        value={filters.query}
        onChange={(e) => onChange({ query: e.target.value })}
      />
      <select
        className="field"
        aria-label="Status"
        data-testid="orders-status"
        value={filters.status}
        onChange={(e) => onChange({ status: e.target.value as OrderFilters['status'] })}
      >
        <option value="all">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <select
        className="field"
        aria-label="Region"
        data-testid="orders-region"
        value={filters.region}
        onChange={(e) => onChange({ region: e.target.value as OrderFilters['region'] })}
      >
        <option value="all">All regions</option>
        {REGIONS.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </select>
      <span className="toolbar-summary" data-testid="orders-summary">
        {formatInteger(shown)} of {formatInteger(total)} orders · {shownValue}
      </span>
    </div>
  );
});
