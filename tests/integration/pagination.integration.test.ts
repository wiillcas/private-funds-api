import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, createFund } from './helpers';

describe('pagination integration', () => {
  it('returns paginated wrapper with limit', async () => {
    await createFund({ name: 'A' });
    await createFund({ name: 'B' });
    const res = await request(app).get('/funds?limit=1');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body).toHaveProperty('next_cursor');
  });

  it('invalid limit 400', async () => {
    const res = await request(app).get('/funds?limit=0');
    expect(res.status).toBe(400);
  });

  it('invalid cursor 400', async () => {
    const res = await request(app).get('/funds?limit=1&cursor=bad');
    expect(res.status).toBe(400);
  });
});
