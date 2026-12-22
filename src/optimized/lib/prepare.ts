import type { Order } from '@shared/types';

/**
 * Values that the baseline recomputes on every filter, sort and aggregation
 * (date parsing, lowercase search text) are computed once when the data loads.
 */
export interface PreparedOrder extends Order {
  /** createdAt as epoch milliseconds, for numeric sorting. */
  ts: number;
  /** 0-11, UTC month of createdAt. */
  month: number;
  /** Lowercase text the search box matches against. */
  searchText: string;
}

export function prepareOrders(orders: Order[]): PreparedOrder[] {
  return orders.map((o) => {
    const date = new Date(o.createdAt);
    return {
      ...o,
      ts: date.getTime(),
      month: date.getUTCMonth(),
      searchText: `${o.orderNo} ${o.customer} ${o.email} ${o.country} ${o.category} ${o.product}`.toLowerCase(),
    };
  });
}
