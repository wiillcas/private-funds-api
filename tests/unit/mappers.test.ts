import { describe, it, expect } from 'vitest';
import { Decimal } from '@prisma/client/runtime/library';
import { Fund, Investor, Investment, FundStatus, InvestorType } from '@prisma/client';
import { mapFundToApi } from '../../src/mappers/fund.mapper';
import { mapInvestorToApi } from '../../src/mappers/investor.mapper';
import { mapInvestmentToApi } from '../../src/mappers/investment.mapper';

describe('mappers', () => {
  const now = new Date('2024-01-15T10:30:00.000Z');

  it('mapFundToApi uses snake_case', () => {
    const fund: Fund = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      name: 'Growth Fund',
      vintageYear: 2024,
      targetSizeUsd: new Decimal('250000000'),
      status: FundStatus.Fundraising,
      createdAt: now,
    };
    const api = mapFundToApi(fund);
    expect(api).toEqual({
      id: fund.id,
      name: 'Growth Fund',
      vintage_year: 2024,
      target_size_usd: 250000000,
      status: 'Fundraising',
      created_at: '2024-01-15T10:30:00.000Z',
    });
  });

  it('mapInvestorToApi maps Family Office', () => {
    const investor: Investor = {
      id: '770e8400-e29b-41d4-a716-446655440002',
      name: 'CalPERS',
      investorType: InvestorType.Family_Office,
      email: 'test@example.com',
      createdAt: now,
    };
    expect(mapInvestorToApi(investor).investor_type).toBe('Family Office');
  });

  it('mapInvestmentToApi uses date-only investment_date', () => {
    const investment: Investment = {
      id: '990e8400-e29b-41d4-a716-446655440004',
      investorId: '770e8400-e29b-41d4-a716-446655440002',
      fundId: '550e8400-e29b-41d4-a716-446655440000',
      amountUsd: new Decimal('50000000'),
      investmentDate: new Date('2024-03-15'),
      createdAt: now,
    };
    const api = mapInvestmentToApi(investment);
    expect(api.investment_date).toBe('2024-03-15');
    expect(api.amount_usd).toBe(50000000);
  });
});
