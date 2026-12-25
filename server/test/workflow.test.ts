import { describe, expect, it } from 'vitest';
import {
  assertTransition,
  calculateFee,
  canTransition,
  generateRequestNo,
  round2,
} from '../src/modules/request/request.workflow.js';
import { ApiError } from '../src/utils/ApiError.js';

describe('request workflow', () => {
  it('follows the collection order from request to completion', () => {
    const path = [
      'REQUESTED',
      'APPROVED',
      'SCHEDULED',
      'COLLECTED',
      'AWAITING_PAYMENT',
      'PAID',
      'COMPLETED',
    ] as const;
    for (let i = 0; i < path.length - 1; i++) {
      expect(canTransition(path[i], path[i + 1])).toBe(true);
    }
  });

  it('never skips payment', () => {
    expect(canTransition('COLLECTED', 'COMPLETED')).toBe(false);
    expect(canTransition('AWAITING_PAYMENT', 'COMPLETED')).toBe(false);
    expect(canTransition('COLLECTED', 'PAID')).toBe(false);
  });

  it('allows cancelling and rejecting only before collection', () => {
    for (const status of ['REQUESTED', 'APPROVED', 'SCHEDULED'] as const) {
      expect(canTransition(status, 'CANCELLED')).toBe(true);
      expect(canTransition(status, 'REJECTED')).toBe(true);
    }
    for (const status of ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'] as const) {
      expect(canTransition(status, 'CANCELLED')).toBe(false);
      expect(canTransition(status, 'REJECTED')).toBe(false);
    }
  });

  it('treats completed, rejected and cancelled as final', () => {
    for (const status of ['COMPLETED', 'REJECTED', 'CANCELLED'] as const) {
      expect(canTransition(status, 'REQUESTED')).toBe(false);
      expect(canTransition(status, 'APPROVED')).toBe(false);
    }
  });

  it('rejects invalid moves with a 409 and a readable message', () => {
    expect(() => assertTransition('REQUESTED', 'COLLECTED')).toThrowError(ApiError);
    try {
      assertTransition('PAID', 'PAID');
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).statusCode).toBe(409);
      expect((error as ApiError).message).toBe('This request is already paid');
    }
  });
});

describe('fees', () => {
  const items = [
    { unitPrice: 15, estimatedWeight: 4.5, actualWeight: 5.25 },
    { unitPrice: 22.5, estimatedWeight: 1, actualWeight: 0.8 },
  ];

  it('estimates from the customer weights', () => {
    expect(calculateFee(items, 'estimatedWeight')).toBe(90);
  });

  it('charges the measured weights, rounded to the poisha', () => {
    expect(calculateFee(items, 'actualWeight')).toBe(96.75);
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(1.005)).toBe(1.01);
  });

  it('counts a category with no measured weight as zero', () => {
    expect(
      calculateFee([{ unitPrice: 10, estimatedWeight: 5, actualWeight: null }], 'actualWeight'),
    ).toBe(0);
  });
});

describe('request numbers', () => {
  it('uses the Bangladesh date and an unambiguous suffix', () => {
    // 20:00 UTC on 31 Dec is already 1 Jan in Dhaka (UTC+6).
    const number = generateRequestNo(new Date('2026-12-31T20:00:00Z'));
    expect(number).toMatch(/^EC-270101-[A-HJ-NP-Z2-9]{5}$/);
  });

  it('is unlikely to repeat', () => {
    const numbers = new Set(Array.from({ length: 500 }, () => generateRequestNo()));
    expect(numbers.size).toBe(500);
  });
});
