import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from './helpers';

describe('idempotency integration', () => {
  it('replays 201 on same key and body', async () => {
    const key = 'test-key-replay';
    const body = {
      name: 'Idem Fund',
      vintage_year: 2024,
      target_size_usd: 100,
      status: 'Fundraising',
    };
    const first = await request(app).post('/funds').set('Idempotency-Key', key).send(body);
    const second = await request(app).post('/funds').set('Idempotency-Key', key).send(body);
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.body).toEqual(first.body);
  });

  it('409 on same key different body', async () => {
    const key = 'test-key-conflict';
    await request(app).post('/funds').set('Idempotency-Key', key).send({
      name: 'A',
      vintage_year: 2024,
      target_size_usd: 100,
      status: 'Fundraising',
    });
    const res = await request(app).post('/funds').set('Idempotency-Key', key).send({
      name: 'B',
      vintage_year: 2024,
      target_size_usd: 100,
      status: 'Fundraising',
    });
    expect(res.status).toBe(409);
  });

  it('does not cache 4xx then allows success', async () => {
    const key = 'test-key-4xx';
    const bad = await request(app)
      .post('/funds')
      .set('Idempotency-Key', key)
      .send({ name: 'X', vintage_year: 2024, target_size_usd: -1, status: 'Fundraising' });
    expect(bad.status).toBe(400);
    const good = await request(app).post('/funds').set('Idempotency-Key', key).send({
      name: 'Good',
      vintage_year: 2024,
      target_size_usd: 100,
      status: 'Fundraising',
    });
    expect(good.status).toBe(201);
  });
});
