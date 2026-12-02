import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as constants from '../src/billing-constants.js';
import { validatePrice, validateQuantity } from '../src/input-validator.js';

const CASES_URL = new URL('./fixtures/validation-cases.json', import.meta.url);
const cases = JSON.parse(readFileSync(CASES_URL, 'utf8'));

const FR_BY_FIELD = { price: ['fr5', 'fr7', 'fr8', 'fr17'], quantity: ['fr6', 'fr9', 'fr10', 'fr17'] };

function frTag(field, expect) {
  if (expect.ok) {
    return field === 'price' ? 'fr7' : 'fr9';
  }
  const named = expect.message;
  if (named.startsWith('REQUIRED')) {
    return field === 'price' ? 'fr5' : 'fr6';
  }
  if (named.startsWith('INVALID')) {
    return field === 'price' ? 'fr7' : 'fr9';
  }
  return field === 'price' ? 'fr8' : 'fr10';
}

function label(text) {
  const shown = text.length > 24 ? `${text.slice(0, 24)}_len${text.length}` : text;
  return JSON.stringify(shown);
}

function assertCase(validate, { text, expect }) {
  const result = validate(text);
  if (expect.ok) {
    assert.deepEqual(result, { ok: true, value: BigInt(expect.value) });
    return;
  }
  const expectedMessage = constants[expect.message];
  assert.equal(typeof expectedMessage, 'string', `unknown constant ${expect.message}`);
  assert.deepEqual(result, { ok: false, message: expectedMessage });
}

function registerTable(field, validate) {
  describe(`${field} validation table (fixtures)`, () => {
    for (const entry of cases[field]) {
      const tag = frTag(field, entry.expect);
      const outcome = entry.expect.ok ? `ok_${entry.expect.value}` : entry.expect.message;
      test(`${tag}_${field}_${label(entry.text)}_gives_${outcome}`, () => {
        assertCase(validate, entry);
      });
    }
  });
}

registerTable('price', validatePrice);
registerTable('quantity', validateQuantity);

describe('fixture coverage', () => {
  test('fr5_to_fr10_fixture_has_every_message_for_each_field', () => {
    for (const field of Object.keys(FR_BY_FIELD)) {
      const names = new Set(cases[field].filter((c) => !c.expect.ok).map((c) => c.expect.message));
      assert.equal(names.size, 3, `${field} fixture should cover three messages`);
      assert.ok(cases[field].some((c) => c.expect.ok), `${field} fixture should have valid cases`);
    }
  });
});

describe('message texts and derived limits (NFR-6, FR-5 to FR-10)', () => {
  test('fr5_required_price_text_is_msg1', () => {
    assert.equal(constants.REQUIRED_PRICE_MESSAGE, 'Item price is required.');
  });

  test('fr6_required_quantity_text_is_msg2', () => {
    assert.equal(constants.REQUIRED_QUANTITY_MESSAGE, 'Item quantity is required.');
  });

  test('fr7_invalid_price_text_is_msg3', () => {
    assert.equal(
      constants.INVALID_PRICE_MESSAGE,
      'Item price must be a number greater than 0 with at most 2 decimal places.',
    );
  });

  test('fr8_price_too_large_text_is_msg4', () => {
    assert.equal(constants.PRICE_TOO_LARGE_MESSAGE, 'Item price must not exceed 999,999.99.');
  });

  test('fr9_invalid_quantity_text_is_msg5', () => {
    assert.equal(
      constants.INVALID_QUANTITY_MESSAGE,
      'Item quantity must be a whole number greater than 0.',
    );
  });

  test('fr10_quantity_too_large_text_is_msg6', () => {
    assert.equal(constants.QUANTITY_TOO_LARGE_MESSAGE, 'Item quantity must not exceed 99,999.');
  });

  test('nfr6_derived_digit_counts_match_limits', () => {
    assert.equal(constants.MAX_PRICE_INTEGER_DIGITS, 6);
    assert.equal(constants.MAX_QUANTITY_DIGITS, 5);
  });
});

describe('edge cases: zero padding, long input, whitespace, digits, types (DR-10)', () => {
  const LONG = 100000;

  test('fr10_quantity_with_24_leading_zeros_and_one_is_ok_1', () => {
    assert.deepEqual(validateQuantity('0'.repeat(24) + '1'), { ok: true, value: 1n });
  });

  test('fr9_quantity_0000_gives_msg5', () => {
    assert.deepEqual(validateQuantity('0000'), { ok: false, message: constants.INVALID_QUANTITY_MESSAGE });
  });

  test('fr7_price_000_00_gives_msg3', () => {
    assert.deepEqual(validatePrice('000.00'), { ok: false, message: constants.INVALID_PRICE_MESSAGE });
  });

  test('nfr6_quantity_100000_zeros_then_one_is_ok_1', () => {
    assert.deepEqual(validateQuantity('0'.repeat(LONG) + '1'), { ok: true, value: 1n });
  });

  test('nfr6_price_25_zeros_then_0_01_is_ok_1_cent', () => {
    assert.deepEqual(validatePrice('0'.repeat(25) + '0.01'), { ok: true, value: 1n });
  });

  test('fr7_price_0000_05_is_ok_5_cents', () => {
    assert.deepEqual(validatePrice('0000.05'), { ok: true, value: 5n });
  });

  test('fr9_nbsp_wrapped_quantity_is_accepted_because_trim_defines_whitespace', () => {
    assert.deepEqual(validateQuantity(' 100 '), { ok: true, value: 100n });
  });

  test('fr7_nbsp_wrapped_price_is_accepted_because_trim_defines_whitespace', () => {
    assert.deepEqual(validatePrice(' 1.50 '), { ok: true, value: 150n });
  });

  test('fr8_100000_nines_price_gives_msg4', () => {
    assert.deepEqual(validatePrice('9'.repeat(LONG)), {
      ok: false,
      message: constants.PRICE_TOO_LARGE_MESSAGE,
    });
  });

  test('fr10_100000_nines_quantity_gives_msg6', () => {
    assert.deepEqual(validateQuantity('9'.repeat(LONG)), {
      ok: false,
      message: constants.QUANTITY_TOO_LARGE_MESSAGE,
    });
  });

  test('fr7_full_width_digits_price_gives_msg3', () => {
    assert.deepEqual(validatePrice('１００'), {
      ok: false,
      message: constants.INVALID_PRICE_MESSAGE,
    });
  });

  test('fr9_full_width_digits_quantity_gives_msg5', () => {
    assert.deepEqual(validateQuantity('１００'), {
      ok: false,
      message: constants.INVALID_QUANTITY_MESSAGE,
    });
  });

  test('fr7_arabic_indic_digits_price_gives_msg3', () => {
    assert.deepEqual(validatePrice('١٢٣'), {
      ok: false,
      message: constants.INVALID_PRICE_MESSAGE,
    });
  });

  test('fr9_arabic_indic_digits_quantity_gives_msg5', () => {
    assert.deepEqual(validateQuantity('١٢٣'), {
      ok: false,
      message: constants.INVALID_QUANTITY_MESSAGE,
    });
  });

  test('fr8_20_digit_price_gives_msg4', () => {
    assert.deepEqual(validatePrice('9'.repeat(20)), {
      ok: false,
      message: constants.PRICE_TOO_LARGE_MESSAGE,
    });
  });

  test('fr10_20_digit_quantity_gives_msg6', () => {
    assert.deepEqual(validateQuantity('9'.repeat(20)), {
      ok: false,
      message: constants.QUANTITY_TOO_LARGE_MESSAGE,
    });
  });

  test('fr17_validate_price_with_a_number_throws_type_error', () => {
    assert.throws(() => validatePrice(5), TypeError);
  });

  test('fr17_validate_quantity_with_null_throws_type_error', () => {
    assert.throws(() => validateQuantity(null), TypeError);
  });
});

describe('result shape (architecture section 6)', () => {
  test('fr7_valid_price_result_has_only_ok_and_value', () => {
    assert.deepEqual(Object.keys(validatePrice('1')).sort(), ['ok', 'value']);
  });

  test('fr7_invalid_price_result_has_only_ok_and_message', () => {
    assert.deepEqual(Object.keys(validatePrice('abc')).sort(), ['message', 'ok']);
  });

  test('fr9_failure_has_no_value_and_success_has_no_message', () => {
    assert.equal('value' in validateQuantity('x'), false);
    assert.equal('message' in validateQuantity('1'), false);
  });
});
