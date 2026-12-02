const FRACTION_DIGITS = 2;
const FRACTION_DIVISOR = 10n ** BigInt(FRACTION_DIGITS);
const THOUSANDS_GROUP = /\B(?=(\d{3})+$)/g;

function assertNonNegativeBigInt(cents) {
  if (typeof cents !== 'bigint' || cents < 0n) {
    throw new TypeError('formatCents expects a non-negative BigInt.');
  }
}

function groupDigits(integerText) {
  return integerText.replace(THOUSANDS_GROUP, ',');
}

/** Formats non-negative integer cents as text such as 1,234,567.89 (no symbol). */
export function formatCents(cents) {
  assertNonNegativeBigInt(cents);
  const integerText = (cents / FRACTION_DIVISOR).toString();
  const fractionText = (cents % FRACTION_DIVISOR).toString().padStart(FRACTION_DIGITS, '0');
  return `${groupDigits(integerText)}.${fractionText}`;
}
