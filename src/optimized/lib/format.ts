import { RATES } from '@shared/config';
import type { Currency } from '@shared/types';

// OPTIMIZED: Intl formatters are expensive to construct, so each one is built once and reused.
const moneyFormatters = new Map<Currency, Intl.NumberFormat>();

function moneyFormatter(currency: Currency): Intl.NumberFormat {
  let formatter = moneyFormatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'KZT' ? 0 : 2,
    });
    moneyFormatters.set(currency, formatter);
  }
  return formatter;
}

const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
const timeFormatter = new Intl.DateTimeFormat('en-GB', { timeStyle: 'medium' });
const integerFormatter = new Intl.NumberFormat('en-US');

export const formatMoney = (usd: number, currency: Currency): string => moneyFormatter(currency).format(usd * RATES[currency]);
export const formatDate = (ts: number): string => dateFormatter.format(ts);
export const formatDateTime = (ts: number): string => dateTimeFormatter.format(ts);
export const formatTime = (date: Date): string => timeFormatter.format(date);
export const formatInteger = (value: number): string => integerFormatter.format(value);
export const formatPercent = (value: number): string => `${(value * 100).toFixed(1)} %`;
