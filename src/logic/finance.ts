import { CurrencySettings, PaymentStatus, Product } from '../types/models';

/**
 * Exact decimal rounding to avoid IEEE-754 floating point drift.
 */
export function roundMoney(value: number, decimals = 0): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatMoney(value: number, currency: CurrencySettings): string {
  const rounded = roundMoney(value, currency.decimals);
  const formatted = rounded.toLocaleString('en-US', {
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals
  });
  return `${formatted} ${currency.symbol}`;
}

export function toBaseUnits(
  quantity: number,
  unitType: 'base' | 'secondary',
  unitsPerSecondary: number
): number {
  if (unitType === 'secondary') {
    return roundMoney(quantity * unitsPerSecondary, 2);
  }
  return roundMoney(quantity, 2);
}

export function formatStockBreakdown(product: Product): string {
  const total = product.currentStockBaseUnits;
  const perBox = product.unitsPerSecondary || 1;
  if (perBox <= 1) {
    return `${total} ${product.baseUnitName}`;
  }
  const boxes = Math.floor(Math.abs(total) / perBox);
  const remainder = roundMoney(Math.abs(total) % perBox, 2);
  const sign = total < 0 ? '-' : '';
  if (boxes === 0) {
    return `${sign}${remainder} ${product.baseUnitName}`;
  }
  if (remainder === 0) {
    return `${sign}${boxes} ${product.secondaryUnitName} (${total} ${product.baseUnitName})`;
  }
  return `${sign}${boxes} ${product.secondaryUnitName} و ${remainder} ${product.baseUnitName}`;
}

export function computePaymentStatus(total: number, paid: number): PaymentStatus {
  const remaining = Math.max(0, roundMoney(total - paid, 2));
  if (remaining <= 0 && total > 0) return 'paid';
  if (paid > 0 && remaining > 0) return 'partial';
  return 'unpaid';
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

export function generateDocNumber(prefix: string, existingCount: number): string {
  const next = existingCount + 1;
  return `${prefix}-${String(next).padStart(4, '0')}`;
}

export function formatArabicDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-YE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function formatArabicDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-YE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

export function isSameDay(isoA: string, dateB = new Date()): boolean {
  const a = new Date(isoA);
  return (
    a.getFullYear() === dateB.getFullYear() &&
    a.getMonth() === dateB.getMonth() &&
    a.getDate() === dateB.getDate()
  );
}

export function isWithinDays(iso: string, days: number): boolean {
  const now = new Date();
  const target = new Date(iso);
  const diffMs = now.getTime() - target.getTime();
  return diffMs >= 0 && diffMs <= days * 24 * 60 * 60 * 1000;
}

export function isSameMonth(iso: string, dateB = new Date()): boolean {
  const a = new Date(iso);
  return a.getFullYear() === dateB.getFullYear() && a.getMonth() === dateB.getMonth();
}

