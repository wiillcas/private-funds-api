import { describe, it, expect } from 'vitest';
import { hashBody, buildFingerprint, validateIdempotencyKey } from '../../src/lib/idempotency';

describe('idempotency lib', () => {
  it('hashBody is deterministic', () => {
    expect(hashBody({ a: 1 })).toBe(hashBody({ a: 1 }));
    expect(hashBody({ a: 1 })).not.toBe(hashBody({ a: 2 }));
  });

  it('buildFingerprint includes method and path', () => {
    const fp = buildFingerprint('POST', '/funds', { x: 1 });
    expect(fp).toContain('POST');
    expect(fp).toContain('/funds');
  });

  it('validateIdempotencyKey', () => {
    expect(validateIdempotencyKey(undefined)).toBeUndefined();
    expect(validateIdempotencyKey('key-123')).toBe('key-123');
    expect(validateIdempotencyKey('')).toBe('__invalid__');
    expect(validateIdempotencyKey('x'.repeat(65))).toBe('__invalid__');
  });
});
