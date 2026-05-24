import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, createFund, createInvestor, createInvestment } from './helpers';
import { Messages } from '../../src/lib/messages';

describe('investments integration', () => {
  it('POST investment 201', async () => {
    const { fund } = await createFund();
    const { investor } = await createInvestor();
    const { res } = await createInvestment(fund.id, investor.id);
    expect(res.status).toBe(201);
    expect(res.body.fund_id).toBe(fund.id);
  });

  it('fund 404', async () => {
    const { investor } = await createInvestor();
    const res = await request(app)
      .post('/funds/550e8400-e29b-41d4-a716-446655440099/investments')
      .send({
        investor_id: investor.id,
        amount_usd: 1,
        investment_date: '2024-01-01',
      });
    expect(res.status).toBe(404);
  });

  it('investor 404', async () => {
    const { fund } = await createFund();
    const res = await request(app).post(`/funds/${fund.id}/investments`).send({
      investor_id: '550e8400-e29b-41d4-a716-446655440099',
      amount_usd: 1,
      investment_date: '2024-01-01',
    });
    expect(res.status).toBe(404);
    expect(res.body.error).toBe(Messages.INVESTOR_NOT_FOUND);
  });

  it('amount zero 400', async () => {
    const { fund } = await createFund();
    const { investor } = await createInvestor();
    const res = await request(app).post(`/funds/${fund.id}/investments`).send({
      investor_id: investor.id,
      amount_usd: 0,
      investment_date: '2024-01-01',
    });
    expect(res.status).toBe(400);
  });

  it('future date 400', async () => {
    const { fund } = await createFund();
    const { investor } = await createInvestor();
    const res = await request(app).post(`/funds/${fund.id}/investments`).send({
      investor_id: investor.id,
      amount_usd: 1,
      investment_date: '2099-01-01',
    });
    expect(res.status).toBe(400);
  });

  it('fund cap 400', async () => {
    const { fund } = await createFund({ target_size_usd: 100 });
    const { investor: inv1 } = await createInvestor();
    const { investor: inv2 } = await createInvestor();
    await createInvestment(fund.id, inv1.id, { amount_usd: 90 });
    const res = await request(app).post(`/funds/${fund.id}/investments`).send({
      investor_id: inv2.id,
      amount_usd: 20,
      investment_date: '2024-06-01',
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(Messages.INVESTMENT_EXCEEDS_TARGET);
  });

  it('closed fund 400', async () => {
    const { fund } = await createFund({ status: 'Closed' });
    const { investor } = await createInvestor();
    const res = await request(app).post(`/funds/${fund.id}/investments`).send({
      investor_id: investor.id,
      amount_usd: 1,
      investment_date: '2024-01-01',
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(Messages.FUND_CLOSED);
  });

  it('duplicate pair 409', async () => {
    const { fund } = await createFund();
    const { investor } = await createInvestor();
    await createInvestment(fund.id, investor.id);
    const res = await request(app).post(`/funds/${fund.id}/investments`).send({
      investor_id: investor.id,
      amount_usd: 1,
      investment_date: '2024-07-01',
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe(Messages.DUPLICATE_INVESTMENT_PAIR);
  });

  it('GET investments empty array', async () => {
    const { fund } = await createFund();
    const res = await request(app).get(`/funds/${fund.id}/investments`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('vintage year rule 400', async () => {
    const { fund } = await createFund({ vintage_year: 2024 });
    const { investor } = await createInvestor();
    const res = await request(app).post(`/funds/${fund.id}/investments`).send({
      investor_id: investor.id,
      amount_usd: 1,
      investment_date: '2020-01-01',
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(Messages.INVESTMENT_BEFORE_VINTAGE);
  });
});
