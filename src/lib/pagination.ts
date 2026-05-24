import { Messages } from './messages';
import { badRequest } from './errors';

export interface CursorPayload {
  created_at: string;
  id: string;
}

export function encodeCursor(createdAt: Date, id: string): string {
  const payload: CursorPayload = {
    created_at: createdAt.toISOString(),
    id,
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

export function decodeCursor(cursor: string): CursorPayload {
  try {
    const json = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as CursorPayload;
    if (!parsed.created_at || !parsed.id) {
      throw new Error('invalid');
    }
    return parsed;
  } catch {
    throw badRequest(Messages.INVALID_CURSOR);
  }
}

export function parseLimit(
  raw: string | undefined,
  defaultLimit: number,
  maxLimit: number,
): number {
  if (raw === undefined) {
    return defaultLimit;
  }
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > maxLimit) {
    throw badRequest(Messages.INVALID_LIMIT);
  }
  return n;
}

export function isPaginatedRequest(limit?: string, cursor?: string): boolean {
  return limit !== undefined || cursor !== undefined;
}
