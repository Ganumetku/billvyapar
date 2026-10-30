import { describe, it, expect } from 'vitest';
import { validateGSTIN, calculateGstinChecksum } from '../gstinValidator.js';

describe('GSTIN Validator', () => {
  it('validates authentic GSTINs correctly', () => {
    // Infosys GSTIN
    const r1 = validateGSTIN('29AABCU9603R1ZJ');
    expect(r1.isValid).toBe(true);
    expect(r1.stateCode).toBe('29');
    expect(r1.stateName).toBe('Karnataka');

    // TCS GSTIN
    const r2 = validateGSTIN('27AAACT2727Q1ZW');
    expect(r2.isValid).toBe(true);
    expect(r2.stateCode).toBe('27');
    expect(r2.stateName).toBe('Maharashtra');
  });

  it('rejects GSTIN with invalid checksum', () => {
    // Same prefix as Infosys but changed last check digit from J to K
    const r = validateGSTIN('29AABCU9603R1ZK');
    expect(r.isValid).toBe(false);
    expect(r.error).toContain('checksum mismatch');
  });

  it('rejects GSTIN with incorrect state code match', () => {
    const r = validateGSTIN('29AABCU9603R1ZJ', '27'); // expected Maharashtra 27, but GSTIN is Karnataka 29
    expect(r.isValid).toBe(false);
    expect(r.error).toContain('does not match the selected state code');
  });

  it('rejects invalid length or format', () => {
    expect(validateGSTIN('SHORT').isValid).toBe(false);
    expect(validateGSTIN('27AAAAA0000A1Z').isValid).toBe(false); // 14 chars
    expect(validateGSTIN('999999999999999').isValid).toBe(false); // non-regex
  });
});
