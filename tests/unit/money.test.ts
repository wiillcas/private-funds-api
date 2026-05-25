import { describe, it, expect } from 'vitest';
import { Decimal } from '@prisma/client/runtime/library';
import {
  parseUsd,
  isPositiveUsd,
  sumUsd,
  wouldExceedCap,
  decimalToJsonNumber,
  hasValidDecimalPlaces,
} from '../../src/lib/money';

describe('money', () => {
  it('parseUsd accepts valid amounts', () => {
    expect(parseUsd(100).toString()).toBe('100');
    expect(parseUsd(0.01).toString()).toBe('0.01');
  });

  it('parseUsd rejects invalid amounts', () => {
    expect(() => parseUsd(0)).toThrow();
    expect(() => parseUsd(-1)).toThrow();
    expect(() => parseUsd(1.234)).toThrow();
  });

  it('isPositiveUsd', () => {
    expect(isPositiveUsd(1)).toBe(true);
    expect(isPositiveUsd(0)).toBe(false);
  });

  it('sumUsd', () => {
    expect(sumUsd([new Decimal(10), new Decimal(20.5)]).toString()).toBe('30.5');
  });

  it('wouldExceedCap', () => {
    const committed = new Decimal(90);
    const target = new Decimal(100);
    expect(wouldExceedCap(committed, new Decimal(10), target)).toBe(false);
    expect(wouldExceedCap(committed, new Decimal(11), target)).toBe(true);
  });

  it('decimalToJsonNumber', () => {
    expect(decimalToJsonNumber(new Decimal('250000000'))).toBe(250000000);
    expect(decimalToJsonNumber(new Decimal('10.5'))).toBe(10.5);
  });

  it('hasValidDecimalPlaces', () => {
    expect(hasValidDecimalPlaces(10)).toBe(true);
    expect(hasValidDecimalPlaces(10.12)).toBe(true);
    expect(hasValidDecimalPlaces(10.123)).toBe(false);
  });

  it('hasValidDecimalPlaces rejects sub-cent values that round-trip through scientific notation', () => {
    expect(hasValidDecimalPlaces(1e-7)).toBe(false);
    expect(hasValidDecimalPlaces(0.001)).toBe(false);
    expect(hasValidDecimalPlaces(Number.POSITIVE_INFINITY)).toBe(false);
    expect(hasValidDecimalPlaces(Number.NaN)).toBe(false);
  });
});
