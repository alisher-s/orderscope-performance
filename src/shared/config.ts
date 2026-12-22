/**
 * Dataset size. Default 10,000 orders (the assignment minimum is 2,000).
 * Override with ?rows=2000 in the URL, e.g. to see how each version scales.
 */
export const DEFAULT_ROWS = 10_000;

export function getRowCount(): number {
  const value = Number(new URLSearchParams(window.location.search).get('rows'));
  return Number.isInteger(value) && value > 0 && value <= 200_000 ? value : DEFAULT_ROWS;
}

/** Illustrative fixed exchange rates; the data is stored in USD. */
export const RATES = { USD: 1, EUR: 0.92, KZT: 520 } as const;
