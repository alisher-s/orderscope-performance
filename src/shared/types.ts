export type OrderStatus = 'Delivered' | 'Shipped' | 'Processing' | 'Cancelled' | 'Returned';
export type Region = 'Europe' | 'North America' | 'Latin America' | 'Asia' | 'Middle East' | 'Africa';
export type Channel = 'Web' | 'Mobile app' | 'Marketplace';
export type PaymentMethod = 'Card' | 'PayPal' | 'Bank transfer' | 'Cash on delivery';
export type Currency = 'USD' | 'EUR' | 'KZT';

export interface Order {
  id: number;
  orderNo: string;
  customer: string;
  email: string;
  country: string;
  region: Region;
  category: string;
  product: string;
  quantity: number;
  unitPrice: number;
  /** Discount as a fraction, e.g. 0.1 = 10 %. */
  discount: number;
  /** Order total in USD after discount. */
  total: number;
  status: OrderStatus;
  channel: Channel;
  payment: PaymentMethod;
  /** ISO 8601 timestamp, as an API would send it. */
  createdAt: string;
}

export type SortKey = 'orderNo' | 'createdAt' | 'customer' | 'country' | 'category' | 'product' | 'quantity' | 'total' | 'status';
export interface SortState {
  key: SortKey;
  direction: 'asc' | 'desc';
}

export interface OrderFilters {
  query: string;
  status: OrderStatus | 'all';
  region: Region | 'all';
}

export interface Settings {
  theme: 'light' | 'dark';
  currency: Currency;
}
