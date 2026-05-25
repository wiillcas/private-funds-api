import { describe, it, expect } from 'vitest';
import { isValidStatusTransition } from '../../src/services/fund.service';

describe('fund status transitions', () => {
  it('allows forward progression', () => {
    expect(isValidStatusTransition('Fundraising', 'Investing')).toBe(true);
    expect(isValidStatusTransition('Fundraising', 'Closed')).toBe(true);
    expect(isValidStatusTransition('Investing', 'Closed')).toBe(true);
  });

  it('allows same-status updates (PUT is full replace)', () => {
    expect(isValidStatusTransition('Fundraising', 'Fundraising')).toBe(true);
    expect(isValidStatusTransition('Investing', 'Investing')).toBe(true);
    expect(isValidStatusTransition('Closed', 'Closed')).toBe(true);
  });

  it('rejects backwards transitions', () => {
    expect(isValidStatusTransition('Investing', 'Fundraising')).toBe(false);
    expect(isValidStatusTransition('Closed', 'Investing')).toBe(false);
    expect(isValidStatusTransition('Closed', 'Fundraising')).toBe(false);
  });
});
