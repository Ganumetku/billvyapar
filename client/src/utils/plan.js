export const FREE_PRO_DAYS = 365;
export const PRO_PRICE_MONTHLY = 49;
export const FREE_PRO_PLAN_LABEL = '1-Year Free Pro';

const DAY_MS = 86400000;

export function freeProEndDateFrom(startMs = Date.now()) {
  return new Date(startMs + FREE_PRO_DAYS * DAY_MS).toISOString();
}

/**
 * Every account is promised a full free year from signup, so older rows saved
 * with a shorter trial_end_date still get at least signup + FREE_PRO_DAYS.
 */
export function resolveFreeProEndMs({ trialEndDate, startDate, now = Date.now() } = {}) {
  const startMs = startDate ? new Date(startDate).getTime() : NaN;
  const yearFromStart = Number.isFinite(startMs) ? startMs + FREE_PRO_DAYS * DAY_MS : now + FREE_PRO_DAYS * DAY_MS;
  const storedMs = trialEndDate ? new Date(trialEndDate).getTime() : NaN;
  return Number.isFinite(storedMs) ? Math.max(storedMs, yearFromStart) : yearFromStart;
}

export function daysLeft(endMs, now = Date.now()) {
  return Math.max(0, Math.ceil((endMs - now) / DAY_MS));
}
