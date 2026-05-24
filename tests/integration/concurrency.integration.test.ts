import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, createFund, createInvestor } from './helpers';

describe('concurrency integration', () => {
  it('parallel investments: one succeeds one hits cap', async () => {
    const { fund } = await createFund({ target_size_usd: 100 });
    const inv1 = await createInvestor();
    const inv2 = await createInvestor();
    const body1 = {
      investor_id: inv1.investor.id,
      amount_usd: 60,
      investment_date: '2024-06-01',
    };
    const body2 = {
      investor_id: inv2.investor.id,
      amount_usd: 60,
      investment_date: '2024-06-02',
    };
    const [r1, r2] = await Promise.all([
      request(app).post(`/funds/${fund.id}/investments`).send(body1),
      request(app).post(`/funds/${fund.id}/investments`).send(body2),
    ]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 400]);
  });
});
