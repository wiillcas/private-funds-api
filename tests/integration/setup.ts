import { afterEach } from 'vitest';
import { resetEnvCache } from '../../src/lib/env';

resetEnvCache();

afterEach(async () => {
  const { prisma } = await import('../../src/lib/prisma');
  await prisma.idempotencyRecord.deleteMany();
  await prisma.investment.deleteMany();
  await prisma.investor.deleteMany();
  await prisma.fund.deleteMany();
});
