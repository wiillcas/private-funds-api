import { prisma } from '../lib/prisma';
import { getEnv } from '../lib/env';
import { buildFingerprint } from '../lib/idempotency';

export async function deleteExpiredIdempotencyRecords(): Promise<number> {
  const result = await prisma.idempotencyRecord.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
  return result.count;
}

export async function findIdempotencyRecord(key: string) {
  const record = await prisma.idempotencyRecord.findUnique({ where: { key } });
  if (!record) return null;
  if (record.expiresAt < new Date()) {
    await prisma.idempotencyRecord.delete({ where: { key } });
    return null;
  }
  return record;
}

export async function saveIdempotencyRecord(params: {
  key: string;
  method: string;
  path: string;
  requestHash: string;
  statusCode: number;
  responseBody: unknown;
}) {
  const hours = getEnv().IDEMPOTENCY_TTL_HOURS;
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);

  await prisma.idempotencyRecord.upsert({
    where: { key: params.key },
    create: {
      key: params.key,
      method: params.method,
      path: params.path,
      requestHash: params.requestHash,
      statusCode: params.statusCode,
      responseBody: params.responseBody as object,
      expiresAt,
    },
    update: {
      method: params.method,
      path: params.path,
      requestHash: params.requestHash,
      statusCode: params.statusCode,
      responseBody: params.responseBody as object,
      expiresAt,
    },
  });
}

export function getRequestHash(method: string, path: string, body: unknown): string {
  return buildFingerprint(method, path, body);
}
