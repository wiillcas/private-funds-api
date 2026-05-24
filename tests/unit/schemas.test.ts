import { describe, it, expect } from 'vitest';
import { createFundSchema, updateFundSchema } from '../../src/schemas/fund.schema';
import { createInvestorSchema } from '../../src/schemas/investor.schema';
import { createInvestmentSchema } from '../../src/schemas/investment.schema';

describe('schemas', () => {
  it('valid fund create', () => {
    const r = createFundSchema.safeParse({
      name: 'Fund',
      vintage_year: 2024,
      target_size_usd: 100,
      status: 'Fundraising',
    });
    expect(r.success).toBe(true);
  });

  it('rejects invalid fund status', () => {
    const r = createFundSchema.safeParse({
      name: 'Fund',
      vintage_year: 2024,
      target_size_usd: 100,
      status: 'open',
    });
    expect(r.success).toBe(false);
  });

  it('strips unknown keys', () => {
    const r = createFundSchema.safeParse({
      name: 'Fund',
      vintage_year: 2024,
      target_size_usd: 100,
      status: 'Fundraising',
      extra: true,
    });
    expect(r.success).toBe(true);
    if (r.success) expect('extra' in r.data).toBe(false);
  });

  it('update fund requires id', () => {
    const r = updateFundSchema.safeParse({
      name: 'Fund',
      vintage_year: 2024,
      target_size_usd: 100,
      status: 'Investing',
    });
    expect(r.success).toBe(false);
  });

  it('valid investor', () => {
    const r = createInvestorSchema.safeParse({
      name: 'LP',
      investor_type: 'Institution',
      email: 'a@b.com',
    });
    expect(r.success).toBe(true);
  });

  it('valid investment', () => {
    const r = createInvestmentSchema.safeParse({
      investor_id: '550e8400-e29b-41d4-a716-446655440000',
      amount_usd: 1_000_000,
      investment_date: '2024-03-15',
    });
    expect(r.success).toBe(true);
  });
});
