import { createContext, useContext, useState, type ReactNode } from 'react';
import { getRowCount } from '@shared/config';
import { generateOrders } from '@shared/data/generateOrders';
import { prepareOrders, type PreparedOrder } from '../lib/prepare';

/**
 * OPTIMIZED: the dataset lives in its own context. Its value is created once and
 * never changes, so consumers of this context never re-render because of it.
 */
const DataContext = createContext<PreparedOrder[] | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [orders] = useState(() => prepareOrders(generateOrders(getRowCount())));
  return <DataContext.Provider value={orders}>{children}</DataContext.Provider>;
}

export function useOrders(): PreparedOrder[] {
  const orders = useContext(DataContext);
  if (!orders) throw new Error('useOrders must be used inside <DataProvider>');
  return orders;
}
