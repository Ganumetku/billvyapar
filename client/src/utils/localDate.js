/**
 * Calendar-date helpers based on the user's local timezone (IST for Indian users).
 *
 * Never use `new Date().toISOString().split('T')[0]` for bill/payment dates:
 * toISOString() is UTC, so between 00:00 and 05:30 IST it returns yesterday's date.
 */

const pad2 = (n) => String(n).padStart(2, '0');

export function toLocalISODate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function localISODateAfterDays(days, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return toLocalISODate(d);
}
