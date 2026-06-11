/**
 * Validates a South African ID number: 13 digits, a plausible YYMMDD date
 * portion, and a valid Luhn check digit.
 */
export function isValidSaId(id: string): boolean {
  if (!/^\d{13}$/.test(id)) return false;

  const month = Number(id.slice(2, 4));
  const day = Number(id.slice(4, 6));
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  let sum = 0;
  for (let i = 0; i < 13; i++) {
    let digit = Number(id[i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}
