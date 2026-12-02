import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  INVALID_PRICE_MESSAGE,
  INVALID_QUANTITY_MESSAGE,
  REQUIRED_PRICE_MESSAGE,
} from '../src/billing-constants.js';
import { calculateBill } from '../src/bill-calculator.js';

describe('calculateBill totals (FR-4, FR-11, NFR-5)', () => {
  const cases = [
    ['100', '3', '300.00'],
    ['19.99', '3', '59.97'],
    ['0.10', '3', '0.30'],
    // 99,999,999 cents x 99,999 = 9,999,899,900,001 cents, shown as 99,998,999,000.01.
    ['999999.99', '99999', '99,998,999,000.01'],
    ['0.01', '1', '0.01'],
    ['007.50', '2', '15.00'],
    ['  100  ', ' 3 ', '300.00'],
  ];

  for (const [price, quantity, total] of cases) {
    test(`fr11_price_${JSON.stringify(price)}_x_quantity_${JSON.stringify(quantity)}_gives_${total}`, () => {
      assert.deepEqual(calculateBill(price, quantity), { ok: true, totalText: total });
    });
  }
});

describe('calculateBill maximum total is exact (FR-11)', () => {
  test('fr11_maximum_total_matches_independent_bigint_product', () => {
    const expectedCents = 99999999n * 99999n;
    assert.equal(expectedCents, 9999899900001n);
    assert.deepEqual(calculateBill('999999.99', '99999'), {
      ok: true,
      totalText: '99,998,999,000.01',
    });
  });
});

describe('calculateBill failures (FR-13, FR-14, FR-17)', () => {
  test('fr13_both_invalid_returns_two_errors_and_no_total', () => {
    const result = calculateBill('-5', '2.5');
    assert.deepEqual(result, {
      ok: false,
      errors: { price: INVALID_PRICE_MESSAGE, quantity: INVALID_QUANTITY_MESSAGE },
    });
    assert.equal('totalText' in result, false);
  });

  test('fr14_invalid_price_only_gives_price_error_and_null_quantity_error', () => {
    const result = calculateBill('', '3');
    assert.deepEqual(result, {
      ok: false,
      errors: { price: REQUIRED_PRICE_MESSAGE, quantity: null },
    });
    assert.equal('totalText' in result, false);
  });

  test('fr14_invalid_quantity_only_gives_quantity_error_and_null_price_error', () => {
    const result = calculateBill('100', '0');
    assert.deepEqual(result, {
      ok: false,
      errors: { price: null, quantity: INVALID_QUANTITY_MESSAGE },
    });
    assert.equal('totalText' in result, false);
  });

  test('fr17_whitespace_only_fields_are_evaluated_as_required_not_thrown', () => {
    const result = calculateBill('   ', '   ');
    assert.equal(result.ok, false);
    assert.equal(typeof result.errors.price, 'string');
    assert.equal(typeof result.errors.quantity, 'string');
  });

  test('fr14_over_limit_total_is_never_computed_for_invalid_field', () => {
    const result = calculateBill('1000000', '99999');
    assert.equal(result.ok, false);
    assert.equal(result.errors.quantity, null);
  });
});

describe('calculateBill holds no state (NFR-6)', () => {
  test('fr13_successive_calls_with_different_inputs_do_not_affect_each_other', () => {
    const first = calculateBill('100', '3');
    const failed = calculateBill('abc', 'x');
    const second = calculateBill('50', '3');
    const firstAgain = calculateBill('100', '3');
    assert.deepEqual(first, { ok: true, totalText: '300.00' });
    assert.equal(failed.ok, false);
    assert.deepEqual(second, { ok: true, totalText: '150.00' });
    assert.deepEqual(firstAgain, first);
  });

  test('nfr6_hostile_text_never_throws_and_is_not_echoed', () => {
    const hostile = '<img src=x onerror=alert(1)>';
    const result = calculateBill(hostile, hostile);
    assert.equal(result.ok, false);
    assert.equal(JSON.stringify(result).includes('<img'), false);
  });
});
