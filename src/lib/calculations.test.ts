import { describe, it, expect } from 'vitest';
import { calculateSplit } from './calculations';

describe('calculateSplit', () => {
  it('splits equally among 3 participants', () => {
    const amount = 100; // 100 paise = 1 rupee
    const result = calculateSplit(amount, [
      { personId: 'A', share: 1 },
      { personId: 'B', share: 1 },
      { personId: 'C', share: 1 },
    ]);

    expect(result.totalAllocated).toBe(100);
    expect(result.allocations).toEqual([
      { personId: 'A', share: 1, amount: 34 },
      { personId: 'B', share: 1, amount: 33 },
      { personId: 'C', share: 1, amount: 33 },
    ]);
  });

  it('handles unequal weighted splits', () => {
    const amount = 100000; // ₹1000.00
    const result = calculateSplit(amount, [
      { personId: 'A', share: 2 },
      { personId: 'B', share: 3 },
      { personId: 'C', share: 1 },
    ]);

    expect(result.totalAllocated).toBe(100000);
    expect(result.allocations).toEqual([
      { personId: 'A', share: 2, amount: 33333 },
      { personId: 'B', share: 3, amount: 50000 },
      { personId: 'C', share: 1, amount: 16667 },
    ]);
  });

  it('handles fractional shares', () => {
    const amount = 90000; // ₹900.00
    const result = calculateSplit(amount, [
      { personId: 'A', share: 1 },
      { personId: 'B', share: 2 },
      { personId: 'C', share: 0.5 },
    ]);

    expect(result.totalAllocated).toBe(90000);
    expect(result.allocations).toEqual([
      { personId: 'A', share: 1, amount: 25714 },
      { personId: 'B', share: 2, amount: 51429 },
      { personId: 'C', share: 0.5, amount: 12857 },
    ]);
  });
});
