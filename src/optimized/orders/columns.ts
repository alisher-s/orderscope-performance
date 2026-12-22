import type { SortKey } from '@shared/types';

export const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: 'orderNo', label: 'Order' },
  { key: 'createdAt', label: 'Date' },
  { key: 'customer', label: 'Customer' },
  { key: 'country', label: 'Country' },
  { key: 'category', label: 'Category' },
  { key: 'product', label: 'Product' },
  { key: 'quantity', label: 'Qty', numeric: true },
  { key: 'total', label: 'Total', numeric: true },
  { key: 'status', label: 'Status' },
];

export const ROW_HEIGHT = 40;
