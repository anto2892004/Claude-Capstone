import {
  CENTS_PER_UNIT,
  INVALID_PRICE_MESSAGE,
  INVALID_QUANTITY_MESSAGE,
  MAX_PRICE_CENTS,
  MAX_PRICE_INTEGER_DIGITS,
  MAX_QUANTITY,
  MAX_QUANTITY_DIGITS,
  PRICE_TOO_LARGE_MESSAGE,
  QUANTITY_TOO_LARGE_MESSAGE,
  REQUIRED_PRICE_MESSAGE,
  REQUIRED_QUANTITY_MESSAGE,
} from './billing-constants.js';

const PRICE_GRAMMAR = /^[0-9]+(\.[0-9]{1,2})?$/;
const QUANTITY_GRAMMAR = /^[0-9]+$/;
const LEADING_ZEROS = /^0+/;
const FRACTION_DIGITS = 2;

function fail(message) {
  return { ok: false, message };
}

function succeed(value) {
  return { ok: true, value };
}

function assertString(text) {
  if (typeof text !== 'string') {
    throw new TypeError('Validator input must be a string.');
  }
}

function stripLeadingZeros(digits) {
  return digits.replace(LEADING_ZEROS, '');
}

function toWholeNumber(strippedDigits) {
  return strippedDigits === '' ? 0n : BigInt(strippedDigits);
}

function toCents(strippedInteger, fractionDigits) {
  const fractionCents = BigInt(fractionDigits.padEnd(FRACTION_DIGITS, '0'));
  return toWholeNumber(strippedInteger) * CENTS_PER_UNIT + fractionCents;
}

/** Validates price text and returns { ok: true, value: cents } or { ok: false, message }. */
export function validatePrice(text) {
  assertString(text);
  const trimmed = text.trim();
  if (trimmed === '') {
    return fail(REQUIRED_PRICE_MESSAGE);
  }
  if (!PRICE_GRAMMAR.test(trimmed)) {
    return fail(INVALID_PRICE_MESSAGE);
  }
  const [integerDigits, fractionDigits = ''] = trimmed.split('.');
  const strippedInteger = stripLeadingZeros(integerDigits);
  if (strippedInteger.length > MAX_PRICE_INTEGER_DIGITS) {
    return fail(PRICE_TOO_LARGE_MESSAGE);
  }
  const cents = toCents(strippedInteger, fractionDigits);
  if (cents === 0n) {
    return fail(INVALID_PRICE_MESSAGE);
  }
  return cents > MAX_PRICE_CENTS ? fail(PRICE_TOO_LARGE_MESSAGE) : succeed(cents);
}

/** Validates quantity text and returns { ok: true, value } or { ok: false, message }. */
export function validateQuantity(text) {
  assertString(text);
  const trimmed = text.trim();
  if (trimmed === '') {
    return fail(REQUIRED_QUANTITY_MESSAGE);
  }
  if (!QUANTITY_GRAMMAR.test(trimmed)) {
    return fail(INVALID_QUANTITY_MESSAGE);
  }
  const strippedDigits = stripLeadingZeros(trimmed);
  if (strippedDigits.length > MAX_QUANTITY_DIGITS) {
    return fail(QUANTITY_TOO_LARGE_MESSAGE);
  }
  const quantity = toWholeNumber(strippedDigits);
  if (quantity === 0n) {
    return fail(INVALID_QUANTITY_MESSAGE);
  }
  return quantity > MAX_QUANTITY ? fail(QUANTITY_TOO_LARGE_MESSAGE) : succeed(quantity);
}
