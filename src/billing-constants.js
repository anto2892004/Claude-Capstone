export const MAX_PRICE_CENTS = 99999999n;
export const MAX_QUANTITY = 99999n;
export const CENTS_PER_UNIT = 100n;

export const MAX_PRICE_INTEGER_DIGITS = String(MAX_PRICE_CENTS / CENTS_PER_UNIT).length;
export const MAX_QUANTITY_DIGITS = String(MAX_QUANTITY).length;

export const REQUIRED_PRICE_MESSAGE = 'Item price is required.';
export const REQUIRED_QUANTITY_MESSAGE = 'Item quantity is required.';
export const INVALID_PRICE_MESSAGE =
  'Item price must be a number greater than 0 with at most 2 decimal places.';
export const PRICE_TOO_LARGE_MESSAGE = 'Item price must not exceed 999,999.99.';
export const INVALID_QUANTITY_MESSAGE = 'Item quantity must be a whole number greater than 0.';
export const QUANTITY_TOO_LARGE_MESSAGE = 'Item quantity must not exceed 99,999.';
