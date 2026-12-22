import { RATES } from '@shared/config';
import type { Currency } from '@shared/types';

// BASELINE: a new Intl formatter is built on every call (thousands of times per render).
export function formatMoney(usd: number, currency: Currency): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'KZT' ? 0 : 2,
  }).format(usd * RATES[currency]);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)} %`;
}
