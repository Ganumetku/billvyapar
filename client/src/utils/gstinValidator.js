/**
 * Official GSTIN Validation Utility for Indian Goods and Services Tax
 * Implements:
 * 1. Format Regex (15 characters)
 * 2. State Code validation (first 2 digits)
 * 3. Official GSTN Mod-36 Checksum verification
 */

import { INDIAN_GST_STATES } from './gstStateCodes';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const MOD36_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Calculates the 15th checksum character of a 14-character GSTIN prefix using the GSTN Mod-36 algorithm.
 * @param {string} gstin14 - First 14 characters of GSTIN
 * @returns {string} Expected 15th checksum character
 */
export function calculateGstinChecksum(gstin14) {
  if (!gstin14 || gstin14.length < 14) return '';
  const clean = gstin14.toUpperCase();
  let sum = 0;

  for (let i = 0; i < 14; i++) {
    const charVal = MOD36_CHARS.indexOf(clean[i]);
    if (charVal === -1) return '';
    const factor = (i % 2 === 0) ? 1 : 2;
    const product = charVal * factor;
    sum += Math.floor(product / 36) + (product % 36);
  }

  const remainder = sum % 36;
  const checkCode = (36 - remainder) % 36;
  return MOD36_CHARS[checkCode];
}

/**
 * Validates a GSTIN string completely.
 * @param {string} gstin - Full 15-character GSTIN
 * @param {string} [expectedStateCode] - Optional 2-digit state code to match
 * @returns {{ isValid: boolean, error?: string, stateCode?: string, stateName?: string }}
 */
export function validateGSTIN(gstin, expectedStateCode = '') {
  if (!gstin || typeof gstin !== 'string') {
    return { isValid: false, error: 'GSTIN cannot be empty' };
  }

  const cleanGstin = gstin.trim().toUpperCase();

  // 1. Length check
  if (cleanGstin.length !== 15) {
    return { 
      isValid: false, 
      error: `GSTIN must be exactly 15 characters (currently ${cleanGstin.length})` 
    };
  }

  // 2. Format Regex
  if (!GSTIN_REGEX.test(cleanGstin)) {
    return { 
      isValid: false, 
      error: 'Invalid GSTIN structure. Must follow: 2-digit state code + 10-char PAN + 1 entity num + Z + 1 check digit' 
    };
  }

  // 3. State Code check
  const stateCode = cleanGstin.substring(0, 2);
  const stateObj = INDIAN_GST_STATES.find(s => s.code === stateCode);
  if (!stateObj) {
    return { 
      isValid: false, 
      error: `Invalid state code "${stateCode}". Must be a valid Indian State/UT code (01-38, 97, 99).` 
    };
  }

  if (expectedStateCode && String(expectedStateCode).padStart(2, '0') !== stateCode) {
    return {
      isValid: false,
      error: `GSTIN state code (${stateCode} - ${stateObj.name}) does not match the selected state code (${expectedStateCode}).`
    };
  }

  // 4. Mod-36 Checksum verification
  const gstin14 = cleanGstin.substring(0, 14);
  const actualCheckDigit = cleanGstin.charAt(14);
  const expectedCheckDigit = calculateGstinChecksum(gstin14);

  if (actualCheckDigit !== expectedCheckDigit) {
    return { 
      isValid: false, 
      error: `GSTIN checksum mismatch. Found "${actualCheckDigit}", expected "${expectedCheckDigit}". Please verify digit.` 
    };
  }

  return { 
    isValid: true, 
    stateCode, 
    stateName: stateObj.name 
  };
}
