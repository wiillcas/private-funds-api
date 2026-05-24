import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from './helpers';
import { Messages } from '../../src/lib/messages';

describe('http integration', () => {
  it('unknown route 404', async () => {
    const res = await request(app).get('/unknown');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe(Messages.NOT_FOUND);
  });

  it('PATCH /funds 405', async () => {
    const res = await request(app).patch('/funds');
    expect(res.status).toBe(405);
  });

  it('GET /health 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('helmet security header', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
