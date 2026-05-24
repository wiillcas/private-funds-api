import { Decimal } from '@prisma/client/runtime/library';

const MAX_USD = new Decimal('999999999999.99');

export function parseUsd(value: number): Decimal {
  const d = new Decimal(value);
  if (!d.isFinite() || d.lte(0) || d.gt(MAX_USD)) {
    throw new Error('invalid amount');
  }
  if (d.decimalPlaces() > 2) {
    throw new Error('invalid decimals');
  }
  return d;
}

export function isPositiveUsd(value: number): boolean {
  try {
    parseUsd(value);
    return true;
  } catch {
    return false;
  }
}

export function sumUsd(amounts: Decimal[]): Decimal {
  return amounts.reduce((acc, a) => acc.plus(a), new Decimal(0));
}

export function wouldExceedCap(committed: Decimal, newAmount: Decimal, target: Decimal): boolean {
  return committed.plus(newAmount).gt(target);
}

export function decimalToJsonNumber(d: Decimal): number {
  return Number(d.toFixed(2));
}

export function hasValidDecimalPlaces(value: number): boolean {
  const s = String(value);
  const parts = s.split('.');
  return parts.length === 1 || (parts[1]?.length ?? 0) <= 2;
}
