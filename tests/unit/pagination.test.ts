import { describe, it, expect } from 'vitest';
import {
  encodeCursor,
  decodeCursor,
  parseLimit,
  isPaginatedRequest,
} from '../../src/lib/pagination';

describe('pagination', () => {
  it('encodes and decodes cursor', () => {
    const date = new Date('2024-01-15T10:30:00.000Z');
    const id = '550e8400-e29b-41d4-a716-446655440000';
    const cursor = encodeCursor(date, id);
    const decoded = decodeCursor(cursor);
    expect(decoded.id).toBe(id);
    expect(decoded.created_at).toBe(date.toISOString());
  });

  it('rejects invalid cursor', () => {
    expect(() => decodeCursor('not-valid')).toThrow();
  });

  it('parseLimit', () => {
    expect(parseLimit(undefined, 20, 100)).toBe(20);
    expect(parseLimit('5', 20, 100)).toBe(5);
    expect(() => parseLimit('0', 20, 100)).toThrow();
    expect(() => parseLimit('101', 20, 100)).toThrow();
  });

  it('isPaginatedRequest', () => {
    expect(isPaginatedRequest(undefined, undefined)).toBe(false);
    expect(isPaginatedRequest('10', undefined)).toBe(true);
    expect(isPaginatedRequest(undefined, 'abc')).toBe(true);
  });
});
