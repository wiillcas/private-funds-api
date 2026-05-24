import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from './helpers';

describe('spec compliance', () => {
  it('POST fund response has spec keys', async () => {
    const res = await request(app).post('/funds').send({
      name: 'Titanbay Growth Fund II',
      vintage_year: 2025,
      target_size_usd: 500_000_000,
      status: 'Fundraising',
    });
    expect(res.status).toBe(201);
    expect(Object.keys(res.body).sort()).toEqual(
      ['created_at', 'id', 'name', 'status', 'target_size_usd', 'vintage_year'].sort(),
    );
    expect(res.body.status).toBe('Fundraising');
    expect(res.body.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/);
  });

  it('list without limit is array', async () => {
    const res = await request(app).get('/funds');
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('rejects wrong enum case', async () => {
    const res = await request(app).post('/funds').send({
      name: 'X',
      vintage_year: 2024,
      target_size_usd: 100,
      status: 'fundraising',
    });
    expect(res.status).toBe(400);
  });
});
