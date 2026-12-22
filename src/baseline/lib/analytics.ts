import _ from 'lodash';
import { MONTHS } from '@shared/data/reference';
import type { Order, OrderFilters, Region, SortKey, SortState } from '@shared/types';

/*
 * BASELINE data processing: straightforward but wasteful.
 * - The search builds a lowercase string for every order on every call.
 * - The sort comparator parses dates and calls localeCompare (no shared collator) on every comparison.
 * - Every widget filters the full dataset again and groups it with lodash.
 */

export function filterOrders(orders: Order[], filters: OrderFilters): Order[] {
  return orders.filter((o) => {
    if (filters.status !== 'all' && o.status !== filters.status) return false;
    if (filters.region !== 'all' && o.region !== filters.region) return false;
    if (filters.query) {
      const haystack = [o.orderNo, o.customer, o.email, o.country, o.category, o.product].join(' ').toLowerCase();
      if (!haystack.includes(filters.query.trim().toLowerCase())) return false;
    }
    return true;
  });
}

function compare(a: Order, b: Order, key: SortKey): number {
  switch (key) {
    case 'createdAt':
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    case 'quantity':
    case 'total':
      return a[key] - b[key];
    default:
      return a[key].localeCompare(b[key]);
  }
}

export function sortOrders(orders: Order[], sort: SortState): Order[] {
  const factor = sort.direction === 'asc' ? 1 : -1;
  return [...orders].sort((a, b) => compare(a, b, sort.key) * factor || a.id - b.id);
}

export function byRegion(orders: Order[], region: Region | 'all'): Order[] {
  return region === 'all' ? orders : orders.filter((o) => o.region === region);
}

const isRevenue = (o: Order) => o.status !== 'Cancelled' && o.status !== 'Returned';

export function totalRevenue(orders: Order[]): number {
  return _.sumBy(orders.filter(isRevenue), 'total');
}

export function averageOrderValue(orders: Order[]): number {
  const paid = orders.filter(isRevenue);
  return paid.length ? _.sumBy(paid, 'total') / paid.length : 0;
}

export function returnRate(orders: Order[]): number {
  const counts = _.countBy(orders, 'status');
  const delivered = (counts.Delivered ?? 0) + (counts.Returned ?? 0);
  return delivered ? (counts.Returned ?? 0) / delivered : 0;
}

export function revenueByMonth(orders: Order[]) {
  const groups = _.groupBy(orders.filter(isRevenue), (o) =>
    new Date(o.createdAt).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
  );
  return MONTHS.map((month) => ({
    month,
    revenue: Math.round(_.sumBy(groups[month] ?? [], 'total')),
    orders: (groups[month] ?? []).length,
  }));
}

export function revenueByCategory(orders: Order[]) {
  const groups = _.groupBy(orders.filter(isRevenue), 'category');
  return _.orderBy(
    Object.entries(groups).map(([category, list]) => ({ category, revenue: Math.round(_.sumBy(list, 'total')) })),
    ['revenue'],
    ['desc'],
  );
}

export function statusBreakdown(orders: Order[]) {
  return Object.entries(_.countBy(orders, 'status')).map(([status, count]) => ({ status, count }));
}

export function topCustomers(orders: Order[], limit = 10) {
  const groups = _.groupBy(orders.filter(isRevenue), 'customer');
  return _.take(
    _.orderBy(
      Object.entries(groups).map(([customer, list]) => ({
        customer,
        country: list[0]!.country,
        orders: list.length,
        revenue: _.sumBy(list, 'total'),
      })),
      ['revenue'],
      ['desc'],
    ),
    limit,
  );
}

/** Category x month revenue matrix: one full scan of the data per cell. */
export function revenuePivot(orders: Order[]) {
  const categories = _.uniq(orders.map((o) => o.category)).sort();
  return categories.map((category) => ({
    category,
    months: MONTHS.map((_month, index) =>
      _.sumBy(
        orders.filter((o) => isRevenue(o) && o.category === category && new Date(o.createdAt).getUTCMonth() === index),
        'total',
      ),
    ),
  }));
}

export function ordersOfCustomer(orders: Order[], customer: string): Order[] {
  return sortOrders(
    orders.filter((o) => o.customer === customer),
    { key: 'createdAt', direction: 'desc' },
  );
}
