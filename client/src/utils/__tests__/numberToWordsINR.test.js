import { describe, it, expect } from 'vitest';
import { numberToWordsINR } from '../numberToWordsINR.js';

describe('numberToWordsINR', () => {
  // ── Basic amounts ─────────────────────────────────────────────────────────
  it('zero', () => {
    expect(numberToWordsINR(0)).toBe('Rupees Zero Only');
  });

  it('simple integer', () => {
    expect(numberToWordsINR(500)).toMatch(/Rupees Five Hundred.*Only/);
  });

  it('one rupee', () => {
    expect(numberToWordsINR(1)).toMatch(/Rupees One.*Only/);
  });

  it('amount with paise', () => {
    const result = numberToWordsINR(1234.50);
    expect(result).toMatch(/Rupees.*One Thousand Two Hundred.*Thirty Four.*Fifty Paise.*Only/);
  });

  // ── Negative amounts (bug fix) ────────────────────────────────────────────
  it('negative amount starts with Minus', () => {
    const result = numberToWordsINR(-500);
    expect(result).toMatch(/^Minus Rupees Five Hundred.*Only$/);
  });

  it('negative amount with paise', () => {
    const result = numberToWordsINR(-123.45);
    expect(result).toMatch(/^Minus Rupees.*One Hundred.*Twenty Three.*Forty Five Paise.*Only$/);
  });

  // ── Paise = 100 edge case (bug fix) ───────────────────────────────────────
  it('100.999 → handles paise=100 carry-over', () => {
    const result = numberToWordsINR(100.999);
    // 100.999 rounds to 101.00, so "Rupees One Hundred and One Only"
    expect(result).toMatch(/Rupees One Hundred and One.*Only/);
    expect(result).not.toMatch(/Paise/); // No paise after carry-over
  });

  it('99.995 → rounds to 100.00', () => {
    const result = numberToWordsINR(99.995);
    expect(result).toMatch(/Rupees One Hundred.*Only/);
  });

  // ── Indian number system ──────────────────────────────────────────────────
  it('thousands', () => {
    expect(numberToWordsINR(12345)).toMatch(/Twelve Thousand Three Hundred.*Forty Five/);
  });

  it('lakhs', () => {
    expect(numberToWordsINR(150000)).toMatch(/One Lakh Fifty Thousand/);
  });

  it('crores', () => {
    expect(numberToWordsINR(10000000)).toMatch(/One Crore/);
  });

  it('large amount: ₹9,99,99,999', () => {
    const result = numberToWordsINR(99999999);
    expect(result).toMatch(/Nine Crore.*Ninety Nine Lakh.*Ninety Nine Thousand.*Nine Hundred.*Ninety Nine/);
  });

  // ── Edge cases ────────────────────────────────────────────────────────────
  it('NaN returns empty string', () => {
    expect(numberToWordsINR(NaN)).toBe('');
  });

  it('null returns empty string', () => {
    expect(numberToWordsINR(null)).toBe('');
  });

  it('undefined returns empty string', () => {
    expect(numberToWordsINR(undefined)).toBe('');
  });

  it('very small paise: 0.01', () => {
    const result = numberToWordsINR(0.01);
    expect(result).toMatch(/One Paise.*Only/);
  });

  it('only paise: 0.75', () => {
    const result = numberToWordsINR(0.75);
    expect(result).toMatch(/Seventy Five Paise.*Only/);
  });
});

