import { createHash } from 'crypto';

export function hashBody(body: unknown): string {
  const serialized = body === undefined ? '' : JSON.stringify(body);
  return createHash('sha256').update(serialized).digest('hex');
}

export function buildFingerprint(method: string, path: string, body: unknown): string {
  return `${method}:${path}:${hashBody(body)}`;
}

export function validateIdempotencyKey(key: string | undefined): string | undefined {
  if (key === undefined) {
    return undefined;
  }
  const trimmed = key.trim();
  if (trimmed.length < 1 || trimmed.length > 64) {
    return '__invalid__';
  }
  return trimmed;
}
