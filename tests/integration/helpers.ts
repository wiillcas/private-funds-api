import request from 'supertest';
import { createApp } from '../../src/app';

export const app = createApp();

export async function createFund(
  overrides: Partial<{
    name: string;
    vintage_year: number;
    target_size_usd: number;
    status: string;
  }> = {},
) {
  const body = {
    name: 'Test Fund',
    vintage_year: 2024,
    target_size_usd: 100_000_000,
    status: 'Fundraising',
    ...overrides,
  };
  const res = await request(app).post('/funds').send(body);
  return { res, body, fund: res.body };
}

export async function createInvestor(
  overrides: Partial<{ name: string; investor_type: string; email: string }> = {},
) {
  const suffix = Math.random().toString(36).slice(2, 10);
  const body = {
    name: 'Test Investor',
    investor_type: 'Institution',
    email: `investor-${suffix}@example.com`,
    ...overrides,
  };
  const res = await request(app).post('/investors').send(body);
  return { res, body, investor: res.body };
}

export async function createInvestment(
  fundId: string,
  investorId: string,
  overrides: Partial<{ amount_usd: number; investment_date: string }> = {},
) {
  const body = {
    investor_id: investorId,
    amount_usd: 10_000_000,
    investment_date: '2024-06-01',
    ...overrides,
  };
  const res = await request(app).post(`/funds/${fundId}/investments`).send(body);
  return { res, body, investment: res.body };
}
