import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, createInvestor } from './helpers';
import { Messages } from '../../src/lib/messages';

describe('investors integration', () => {
  it('POST /investors 201', async () => {
    const { res } = await createInvestor({ name: 'CalPERS' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('CalPERS');
  });

  it('stores email lowercase', async () => {
    const { res } = await createInvestor({ email: 'MixedCase@Example.COM' });
    expect(res.body.email).toBe('mixedcase@example.com');
  });

  it('duplicate email 409', async () => {
    await createInvestor({ email: 'dup@example.com' });
    const res = await request(app).post('/investors').send({
      name: 'Other',
      investor_type: 'Individual',
      email: 'dup@example.com',
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe(Messages.EMAIL_ALREADY_REGISTERED);
  });

  it('invalid email 400', async () => {
    const res = await request(app).post('/investors').send({
      name: 'X',
      investor_type: 'Individual',
      email: 'not-email',
    });
    expect(res.status).toBe(400);
  });
});
