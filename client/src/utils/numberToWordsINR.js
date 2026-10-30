/**
 * Convert a numeric INR amount to words (Indian numbering system).
 *
 * Examples:
 *   numberToWordsINR(1234.50)   → "Rupees One Thousand Two Hundred and Thirty Four and Fifty Paise Only"
 *   numberToWordsINR(-500)      → "Minus Rupees Five Hundred Only"
 *   numberToWordsINR(100.999)   → "Rupees One Hundred and One Only"  (paise rounds to 100, carry over)
 *   numberToWordsINR(0)         → "Rupees Zero Only"
 *
 * @param {number} amount
 * @returns {string}
 */
export function numberToWordsINR(amount) {
  if (isNaN(amount) || amount === null || amount === undefined) return '';

  // Handle negative amounts
  if (amount < 0) {
    return 'Minus ' + numberToWordsINR(Math.abs(amount));
  }

  // Fix paise=100 bug: round the total to 2 decimal places first,
  // then split into rupees and paise safely
  const rounded = Math.round(amount * 100) / 100;
  let num = Math.floor(rounded);
  let decimal = Math.round((rounded - num) * 100);

  // Edge case: floating-point imprecision could make decimal = 100
  if (decimal >= 100) {
    num += 1;
    decimal = 0;
  }

  if (num === 0 && decimal === 0) return 'Rupees Zero Only';

  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function inWords(n) {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : ' ');
    if (n < 1000) return a[Math.floor(n / 100)] + 'Hundred ' + (n % 100 !== 0 ? 'and ' + inWords(n % 100) : '');
    if (n < 100000) return inWords(Math.floor(n / 1000)) + 'Thousand ' + (n % 1000 !== 0 ? inWords(n % 1000) : '');
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + 'Lakh ' + (n % 100000 !== 0 ? inWords(n % 100000) : '');
    return inWords(Math.floor(n / 10000000)) + 'Crore ' + (n % 10000000 !== 0 ? inWords(n % 10000000) : '');
  }

  let str = 'Rupees ' + inWords(num).trim();
  if (decimal > 0) {
    str += ' and ' + inWords(decimal).trim() + ' Paise';
  }
  return str + ' Only';
}
