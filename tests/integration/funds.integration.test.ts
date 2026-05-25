import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, createFund, createInvestor, createInvestment } from './helpers';
import { Messages } from '../../src/lib/messages';

describe('funds integration', () => {
  it('GET /funds returns array', async () => {
    await createFund();
    const res = await request(app).get('/funds');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('POST /funds returns 201', async () => {
    const { res } = await createFund({ name: 'New Fund' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      name: 'New Fund',
      vintage_year: 2024,
      status: 'Fundraising',
    });
    expect(res.body.id).toBeDefined();
    expect(res.body.created_at).toMatch(/Z$/);
  });

  it('GET /funds/:id 404', async () => {
    const res = await request(app).get('/funds/550e8400-e29b-41d4-a716-446655440099');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe(Messages.FUND_NOT_FOUND);
  });

  it('GET /funds/:id 400 bad uuid', async () => {
    const res = await request(app).get('/funds/not-a-uuid');
    expect(res.status).toBe(400);
  });

  it('PUT /funds full replace 200', async () => {
    const { fund } = await createFund();
    const res = await request(app).put('/funds').send({
      id: fund.id,
      name: 'Updated',
      vintage_year: 2024,
      target_size_usd: 100_000_000,
      status: 'Investing',
    });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Updated');
    expect(res.body.status).toBe('Investing');
  });

  it('PUT /funds 404', async () => {
    const res = await request(app).put('/funds').send({
      id: '550e8400-e29b-41d4-a716-446655440099',
      name: 'X',
      vintage_year: 2024,
      target_size_usd: 100,
      status: 'Fundraising',
    });
    expect(res.status).toBe(404);
  });

  it('PUT target below committed 400', async () => {
    const { fund } = await createFund({ target_size_usd: 100_000_000 });
    const { investor } = await createInvestor();
    await createInvestment(fund.id, investor.id, { amount_usd: 50_000_000 });
    const res = await request(app).put('/funds').send({
      id: fund.id,
      name: fund.name,
      vintage_year: 2024,
      target_size_usd: 10_000_000,
      status: 'Fundraising',
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(Messages.TARGET_SIZE_BELOW_COMMITMENTS);
  });

  it('invalid status 400', async () => {
    const res = await request(app).post('/funds').send({
      name: 'X',
      vintage_year: 2024,
      target_size_usd: 100,
      status: 'Invalid',
    });
    expect(res.status).toBe(400);
  });

  it('PUT rejects backwards status transition Closed -> Fundraising', async () => {
    const { fund } = await createFund({ status: 'Closed' });
    const res = await request(app).put('/funds').send({
      id: fund.id,
      name: fund.name,
      vintage_year: 2024,
      target_size_usd: 100_000_000,
      status: 'Fundraising',
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(Messages.INVALID_STATUS_TRANSITION);
  });

  it('PUT allows forward Fundraising -> Investing', async () => {
    const { fund } = await createFund({ status: 'Fundraising' });
    const res = await request(app).put('/funds').send({
      id: fund.id,
      name: fund.name,
      vintage_year: 2024,
      target_size_usd: 100_000_000,
      status: 'Investing',
    });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Investing');
  });
});
