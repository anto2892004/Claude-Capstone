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
