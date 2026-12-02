import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  INVALID_PRICE_MESSAGE,
  INVALID_QUANTITY_MESSAGE,
  REQUIRED_PRICE_MESSAGE,
} from '../src/billing-constants.js';
import { BillFormController } from '../src/bill-form-controller.js';
import { createFakeElement } from './helpers/fake-elements.js';

const hostileInputs = JSON.parse(
  readFileSync(new URL('./fixtures/hostile-inputs.json', import.meta.url), 'utf8'),
);

const ELEMENT_NAMES = [
  'priceInput',
  'quantityInput',
  'calculateButton',
  'priceError',
  'quantityError',
  'totalValue',
];

function buildForm(price = '', quantity = '') {
  const elements = {};
  const probes = {};
  for (const name of ELEMENT_NAMES) {
    const initial = name === 'priceInput' ? price : name === 'quantityInput' ? quantity : '';
    const { element, probe } = createFakeElement(initial);
    elements[name] = element;
    probes[name] = probe;
  }
  const controller = new BillFormController(elements);
  controller.init();
  return { controller, probes };
}

function enter(probes, price, quantity) {
  probes.priceInput.value = price;
  probes.quantityInput.value = quantity;
}

function clickWith(probes, price, quantity) {
  enter(probes, price, quantity);
  probes.calculateButton.click();
}

describe('controller success and failure rendering (FR-4, FR-12, FR-14)', () => {
  test('fr4_success_shows_300_00_and_no_messages', () => {
    const { probes } = buildForm();
    clickWith(probes, '100', '3');
    assert.equal(probes.totalValue.textContent, '300.00');
    assert.equal(probes.priceError.textContent, '');
    assert.equal(probes.quantityError.textContent, '');
    assert.equal(probes.priceInput.hasAttribute('aria-invalid'), false);
    assert.equal(probes.quantityInput.hasAttribute('aria-invalid'), false);
  });

  test('fr14_failure_after_success_removes_the_old_total', () => {
    const { probes } = buildForm();
    clickWith(probes, '100', '3');
    clickWith(probes, '100', '');
    assert.equal(probes.totalValue.textContent, '');
    assert.equal(probes.quantityError.textContent, 'Item quantity is required.');
  });

  test('fr13_both_invalid_show_msg3_and_msg5_each_in_its_own_element', () => {
    const { probes } = buildForm();
    clickWith(probes, '-5', '2.5');
    assert.equal(probes.priceError.textContent, INVALID_PRICE_MESSAGE);
    assert.equal(probes.quantityError.textContent, INVALID_QUANTITY_MESSAGE);
    assert.equal(probes.totalValue.textContent, '');
  });

  test('fr13_only_price_invalid_shows_one_message_and_leaves_the_other_empty', () => {
    const { probes } = buildForm();
    clickWith(probes, '', '3');
    assert.equal(probes.priceError.textContent, REQUIRED_PRICE_MESSAGE);
    assert.equal(probes.quantityError.textContent, '');
    assert.equal(probes.priceInput.getAttribute('aria-invalid'), 'true');
    assert.equal(probes.quantityInput.hasAttribute('aria-invalid'), false);
    assert.equal(probes.totalValue.textContent, '');
  });

  test('fr13_only_quantity_invalid_shows_one_message_and_leaves_the_other_empty', () => {
    const { probes } = buildForm();
    clickWith(probes, '100', '2.5');
    assert.equal(probes.priceError.textContent, '');
    assert.equal(probes.quantityError.textContent, INVALID_QUANTITY_MESSAGE);
    assert.equal(probes.priceInput.hasAttribute('aria-invalid'), false);
    assert.equal(probes.quantityInput.getAttribute('aria-invalid'), 'true');
  });
});

describe('controller clear-then-render (FR-15, FR-16)', () => {
  test('fr15_two_identical_failing_clicks_show_each_message_once', () => {
    const { probes } = buildForm();
    clickWith(probes, '-5', '2.5');
    probes.calculateButton.click();
    assert.equal(probes.priceError.textContent, INVALID_PRICE_MESSAGE);
    assert.equal(probes.quantityError.textContent, INVALID_QUANTITY_MESSAGE);
  });

  test('fr15_messages_are_cleared_by_a_later_valid_click', () => {
    const { probes } = buildForm();
    clickWith(probes, '-5', '2.5');
    clickWith(probes, '100', '3');
    assert.equal(probes.priceError.textContent, '');
    assert.equal(probes.quantityError.textContent, '');
    assert.equal(probes.totalValue.textContent, '300.00');
  });

  test('fr16_changing_a_field_without_a_click_leaves_the_total_unchanged', () => {
    const { probes } = buildForm();
    clickWith(probes, '100', '3');
    enter(probes, '100', '4');
    assert.equal(probes.totalValue.textContent, '300.00');
  });

  test('fr16_no_total_is_shown_before_any_click', () => {
    const { probes } = buildForm('100', '3');
    assert.equal(probes.totalValue.textContent, '');
  });

  test('fr16_s6_recalculating_replaces_the_total', () => {
    const { probes } = buildForm();
    clickWith(probes, '100', '3');
    clickWith(probes, '100', '4');
    assert.equal(probes.totalValue.textContent, '400.00');
    clickWith(probes, '50', '3');
    assert.equal(probes.totalValue.textContent, '150.00');
  });
});

describe('controller field values and ARIA state (FR-14, NFR-3)', () => {
  test('fr14_field_values_are_never_cleared_on_failure_or_success', () => {
    const { probes } = buildForm();
    clickWith(probes, '-5', '2.5');
    assert.equal(probes.priceInput.value, '-5');
    assert.equal(probes.quantityInput.value, '2.5');
    clickWith(probes, ' 100 ', ' 3 ');
    assert.equal(probes.priceInput.value, ' 100 ');
    assert.equal(probes.quantityInput.value, ' 3 ');
  });

  test('nfr3_aria_invalid_is_true_on_failing_fields_and_absent_after_a_valid_click', () => {
    const { probes } = buildForm();
    clickWith(probes, '-5', '2.5');
    assert.equal(probes.priceInput.getAttribute('aria-invalid'), 'true');
    assert.equal(probes.quantityInput.getAttribute('aria-invalid'), 'true');
    clickWith(probes, '100', '3');
    assert.equal(probes.priceInput.hasAttribute('aria-invalid'), false);
    assert.equal(probes.quantityInput.hasAttribute('aria-invalid'), false);
  });

  test('fr3_init_adds_exactly_one_click_listener_to_the_button_only', () => {
    const { probes } = buildForm();
    assert.equal(probes.calculateButton.listenerCount(), 1);
    for (const name of ELEMENT_NAMES.filter((n) => n !== 'calculateButton')) {
      assert.equal(probes[name].listenerCount(), 0, `${name} must have no click listener`);
    }
  });
});

describe('controller safety and recovery (FR-12, NFR-2, NFR-6, NFR-7)', () => {
  function everyTextAndAttribute(probes) {
    return ELEMENT_NAMES.flatMap((name) => [
      probes[name].textContent,
      probes[name].getAttribute('aria-invalid') ?? '',
    ]);
  }

  assert.ok(hostileInputs.length >= 6);

  hostileInputs.forEach((hostile, index) => {
    test(`nfr7_hostile_entry_${index}_in_price_is_never_rendered`, () => {
      const { probes } = buildForm();
      clickWith(probes, hostile, '3');
      assert.equal(probes.priceError.textContent, INVALID_PRICE_MESSAGE);
      assert.equal(probes.totalValue.textContent, '');
      for (const text of everyTextAndAttribute(probes)) {
        assert.equal(text.includes(hostile), false);
      }
    });

    test(`nfr7_hostile_entry_${index}_in_quantity_is_never_rendered`, () => {
      const { probes } = buildForm();
      clickWith(probes, '100', hostile);
      assert.equal(probes.quantityError.textContent, INVALID_QUANTITY_MESSAGE);
      assert.equal(probes.totalValue.textContent, '');
      for (const text of everyTextAndAttribute(probes)) {
        assert.equal(text.includes(hostile), false);
      }
    });
  });

  test('nfr6_alternating_hostile_and_valid_input_always_ends_with_the_correct_total', () => {
    const { probes } = buildForm();
    hostileInputs.forEach((hostile) => {
      clickWith(probes, hostile, hostile);
      assert.equal(probes.totalValue.textContent, '');
      clickWith(probes, '19.99', '3');
      assert.equal(probes.totalValue.textContent, '59.97');
      assert.equal(probes.priceError.textContent, '');
      assert.equal(probes.quantityError.textContent, '');
    });
  });

  test('nfr2_handler_updates_the_dom_before_click_returns_and_returns_no_promise', () => {
    const { controller, probes } = buildForm('100', '3');
    probes.calculateButton.click();
    assert.equal(probes.totalValue.textContent, '300.00');
    const returned = controller.handleCalculate();
    assert.equal(returned, undefined);
    assert.equal(probes.totalValue.textContent, '300.00');
  });

  test('fr12_only_the_five_allowed_members_are_touched', () => {
    const allowed = new Set(['value', 'textContent', 'setAttribute', 'removeAttribute', 'addEventListener']);
    const { probes } = buildForm();
    clickWith(probes, '-5', '2.5');
    clickWith(probes, '100', '3');
    for (const name of ELEMENT_NAMES) {
      assert.ok(probes[name].calls.length > 0 || name === 'calculateButton');
      for (const member of probes[name].calls) {
        assert.ok(allowed.has(member), `${name} touched ${member}`);
      }
    }
  });
});
