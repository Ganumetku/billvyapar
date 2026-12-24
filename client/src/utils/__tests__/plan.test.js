import { describe, it, expect } from 'vitest';
import { FREE_PRO_DAYS, resolveFreeProEndMs, daysLeft, freeProEndDateFrom } from '../plan';

const DAY = 86400000;

describe('1-year free Pro plan', () => {
  it('gives new signups a full year', () => {
    const start = Date.UTC(2026, 0, 1);
    expect(new Date(freeProEndDateFrom(start)).getTime()).toBe(start + FREE_PRO_DAYS * DAY);
  });

  it('upgrades old 15-day trial rows to a full year from signup', () => {
    const signup = Date.UTC(2026, 10, 1);
    const end = resolveFreeProEndMs({
      trialEndDate: new Date(signup + 15 * DAY).toISOString(),
      startDate: new Date(signup).toISOString(),
      now: signup + 30 * DAY
    });
    expect(end).toBe(signup + FREE_PRO_DAYS * DAY);
    expect(daysLeft(end, signup + 30 * DAY)).toBe(FREE_PRO_DAYS - 30);
  });

  it('keeps a stored end date that is later than one year (admin extension)', () => {
    const signup = Date.UTC(2025, 0, 1);
    const extended = signup + 400 * DAY;
    expect(resolveFreeProEndMs({ trialEndDate: new Date(extended).toISOString(), startDate: new Date(signup).toISOString() })).toBe(extended);
  });

  it('reports zero days left once the free year is over', () => {
    const signup = Date.UTC(2025, 0, 1);
    const end = resolveFreeProEndMs({ startDate: new Date(signup).toISOString() });
    expect(daysLeft(end, signup + 400 * DAY)).toBe(0);
  });
});
