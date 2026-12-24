import { describe, it, expect, afterEach, vi } from 'vitest';
import { toLocalISODate, localISODateAfterDays } from '../localDate';

describe('localDate', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the local calendar date, not the UTC date, just after midnight', () => {
    const justAfterMidnight = new Date(2026, 11, 24, 0, 12);
    expect(toLocalISODate(justAfterMidnight)).toBe('2026-12-24');
  });

  it('defaults to today', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 24, 0, 5));
    expect(toLocalISODate()).toBe('2026-12-24');
  });

  it('pads single-digit months and days', () => {
    expect(toLocalISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('adds days across month and year boundaries', () => {
    const from = new Date(2026, 11, 24, 0, 12);
    expect(localISODateAfterDays(15, from)).toBe('2027-01-08');
    expect(localISODateAfterDays(1, from)).toBe('2026-12-25');
    expect(localISODateAfterDays(-30, from)).toBe('2026-11-24');
  });
});
