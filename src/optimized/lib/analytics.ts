import { MONTHS } from '@shared/data/reference';
import type { OrderFilters, OrderStatus, Region, SortKey, SortState } from '@shared/types';
import type { PreparedOrder } from './prepare';

/*
 * OPTIMIZED data processing: plain loops instead of lodash, one pass over the
 * data per aggregation, numeric date comparison and one shared Intl.Collator.
 */

export function filterOrders(orders: PreparedOrder[], filters: OrderFilters): PreparedOrder[] {
  const query = filters.query.trim().toLowerCase();
  const { status, region } = filters;
  if (!query && status === 'all' && region === 'all') return orders;
  return orders.filter(
    (o) =>
      (status === 'all' || o.status === status) &&
      (region === 'all' || o.region === region) &&
      (!query || o.searchText.includes(query)),
  );
}

const collator = new Intl.Collator('en', { sensitivity: 'base' });

function comparator(key: SortKey): (a: PreparedOrder, b: PreparedOrder) => number {
  switch (key) {
    case 'createdAt':
      return (a, b) => a.ts - b.ts;
    case 'quantity':
    case 'total':
      return (a, b) => a[key] - b[key];
    case 'orderNo':
      return (a, b) => a.id - b.id; // order numbers are sequential
    default:
      return (a, b) => collator.compare(a[key], b[key]);
  }
}

export function sortOrders(orders: PreparedOrder[], sort: SortState): PreparedOrder[] {
  const compare = comparator(sort.key);
  const factor = sort.direction === 'asc' ? 1 : -1;
  return orders.slice().sort((a, b) => compare(a, b) * factor || a.id - b.id);
}

export function byRegion(orders: PreparedOrder[], region: Region | 'all'): PreparedOrder[] {
  return region === 'all' ? orders : orders.filter((o) => o.region === region);
}

export function sumTotals(orders: PreparedOrder[]): number {
  let sum = 0;
  for (const o of orders) sum += o.total;
  return sum;
}

const isRevenue = (status: OrderStatus) => status !== 'Cancelled' && status !== 'Returned';

export interface DashboardSummary {
  kpis: { revenue: number; orders: number; averageOrderValue: number; returnRate: number };
  byMonth: { month: string; revenue: number; orders: number }[];
  byCategory: { category: string; revenue: number }[];
  byStatus: { status: string; count: number }[];
  topCustomers: { customer: string; country: string; orders: number; revenue: number }[];
}

/** Everything the dashboard shows, in a single pass over the orders. */
export function summarize(orders: PreparedOrder[]): DashboardSummary {
  let revenue = 0;
  let paid = 0;
  const monthRevenue = new Array<number>(12).fill(0);
  const monthOrders = new Array<number>(12).fill(0);
  const categories = new Map<string, number>();
  const statuses = new Map<string, number>();
  const customers = new Map<string, { customer: string; country: string; orders: number; revenue: number }>();

  for (const o of orders) {
    statuses.set(o.status, (statuses.get(o.status) ?? 0) + 1);
    if (!isRevenue(o.status)) continue;
    revenue += o.total;
    paid++;
    monthRevenue[o.month]! += o.total;
    monthOrders[o.month]!++;
    categories.set(o.category, (categories.get(o.category) ?? 0) + o.total);
    const c = customers.get(o.customer);
    if (c) {
      c.orders++;
      c.revenue += o.total;
    } else {
      customers.set(o.customer, { customer: o.customer, country: o.country, orders: 1, revenue: o.total });
    }
  }

  const delivered = (statuses.get('Delivered') ?? 0) + (statuses.get('Returned') ?? 0);
  return {
    kpis: {
      revenue,
      orders: orders.length,
      averageOrderValue: paid ? revenue / paid : 0,
      returnRate: delivered ? (statuses.get('Returned') ?? 0) / delivered : 0,
    },
    byMonth: MONTHS.map((month, i) => ({ month, revenue: Math.round(monthRevenue[i]!), orders: monthOrders[i]! })),
    byCategory: [...categories]
      .map(([category, value]) => ({ category, revenue: Math.round(value) }))
      .sort((a, b) => b.revenue - a.revenue),
    byStatus: [...statuses].map(([status, count]) => ({ status, count })),
    topCustomers: [...customers.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
  };
}

/** Category x month revenue matrix in one pass (the baseline scans the data once per cell). */
export function revenuePivot(orders: PreparedOrder[]): { category: string; months: number[] }[] {
  const matrix = new Map<string, number[]>();
  for (const o of orders) {
    if (!isRevenue(o.status)) continue;
    let row = matrix.get(o.category);
    if (!row) {
      row = new Array<number>(12).fill(0);
      matrix.set(o.category, row);
    }
    row[o.month]! += o.total;
  }
  return [...matrix]
    .sort(([a], [b]) => collator.compare(a, b))
    .map(([category, months]) => ({ category, months }));
}

export function ordersOfCustomer(orders: PreparedOrder[], customer: string): PreparedOrder[] {
  return orders.filter((o) => o.customer === customer).sort((a, b) => b.ts - a.ts || b.id - a.id);
}
