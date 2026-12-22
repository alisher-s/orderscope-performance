import type { Order, OrderStatus } from '../types';
import { CATALOG, CHANNELS, COUNTRIES, FIRST_NAMES, LAST_NAMES, PAYMENTS } from './reference';

/** mulberry32: small, fast, seedable PRNG so every run sees exactly the same dataset. */
function createRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STATUS_WEIGHTS: [OrderStatus, number][] = [
  ['Delivered', 62],
  ['Shipped', 15],
  ['Processing', 10],
  ['Cancelled', 7],
  ['Returned', 6],
];

function pickWeighted<T>(random: () => number, items: [T, number][]): T {
  const total = items.reduce((sum, [, w]) => sum + w, 0);
  let r = random() * total;
  for (const [item, weight] of items) {
    r -= weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1]![0];
}

const pick = <T>(random: () => number, items: readonly T[]): T => items[Math.floor(random() * items.length)]!;

/**
 * Generates `count` synthetic e-commerce orders for calendar year 2025.
 * The generator is deterministic for a given seed.
 */
export function generateOrders(count: number, seed = 20251222): Order[] {
  const random = createRandom(seed);
  const categories = Object.keys(CATALOG);
  const countryWeights = COUNTRIES.map((c) => [c, c.weight] as [(typeof COUNTRIES)[number], number]);

  // A fixed pool of customers, so that "top customers" and "other orders of this customer" are meaningful.
  const customerCount = Math.max(50, Math.round(count / 7));
  const customers = Array.from({ length: customerCount }, (_, i) => {
    const first = pick(random, FIRST_NAMES);
    const last = pick(random, LAST_NAMES);
    const country = pickWeighted(random, countryWeights);
    return {
      name: `${first} ${last}`,
      email: `${first}.${last}${i}@example.com`.toLowerCase(),
      country,
    };
  });

  const yearStart = Date.UTC(2025, 0, 1);
  const yearMs = Date.UTC(2026, 0, 1) - yearStart;
  const orders: Order[] = [];

  for (let i = 0; i < count; i++) {
    const customer = customers[Math.floor(Math.pow(random(), 1.6) * customerCount)]!; // a few loyal customers order a lot
    const category = pick(random, categories);
    const [product, basePrice] = pick(random, CATALOG[category]!);
    const quantity = 1 + Math.floor(Math.pow(random(), 3) * 6);
    const unitPrice = Math.round(basePrice * (0.85 + random() * 0.3) * 100) / 100;
    const discount = random() < 0.25 ? pick(random, [0.05, 0.1, 0.15, 0.2]) : 0;
    // Seasonality: more orders towards November/December.
    const t = Math.pow(random(), 0.85);
    const createdAt = new Date(yearStart + Math.floor(t * yearMs)).toISOString();

    orders.push({
      id: i + 1,
      orderNo: `ORD-${String(100001 + i)}`,
      customer: customer.name,
      email: customer.email,
      country: customer.country.name,
      region: customer.country.region,
      category,
      product,
      quantity,
      unitPrice,
      discount,
      total: Math.round(quantity * unitPrice * (1 - discount) * 100) / 100,
      status: pickWeighted(random, STATUS_WEIGHTS),
      channel: pick(random, CHANNELS),
      payment: pick(random, PAYMENTS),
      createdAt,
    });
  }
  return orders;
}
