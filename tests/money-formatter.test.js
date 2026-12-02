import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { formatCents } from '../src/money-formatter.js';

describe('formatCents output (FR-11, NFR-5)', () => {
  const cases = [
    [0n, '0.00'],
    [1n, '0.01'],
    [99n, '0.99'],
    [100n, '1.00'],
    [30000n, '300.00'],
    [99999n, '999.99'],
    [100000n, '1,000.00'],
    [123456789n, '1,234,567.89'],
    [9899999900001n, '98,999,999,000.01'],
    [9999899900001n, '99,998,999,000.01'],
  ];

  for (const [cents, expected] of cases) {
    test(`fr11_nfr5_${cents}_cents_formats_as_${expected.replace(/[^0-9]/g, '_')}`, () => {
      assert.equal(formatCents(cents), expected);
    });
  }

  test('nfr5_output_has_no_currency_symbol_or_spaces', () => {
    assert.match(formatCents(123456789n), /^[0-9,]+\.[0-9]{2}$/);
  });

  test('fr11_value_beyond_number_precision_stays_exact', () => {
    assert.equal(formatCents(12345678901234567890123n), '123,456,789,012,345,678,901.23');
  });
});

describe('formatCents rejects wrong argument types (NFR-5)', () => {
  const invalid = [
    ['number', 5],
    ['string', '5'],
    ['negative_bigint', -1n],
    ['null', null],
    ['undefined', undefined],
  ];

  for (const [label, candidate] of invalid) {
    test(`nfr5_${label}_throws_type_error_without_echo`, () => {
      assert.throws(
        () => formatCents(candidate),
        (error) =>
          error instanceof TypeError && error.message === 'formatCents expects a non-negative BigInt.',
      );
    });
  }
});
