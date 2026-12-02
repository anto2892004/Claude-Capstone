import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeDocument, createFakeElement } from './helpers/fake-elements.js';

describe('fake element rejects members outside the declared five', () => {
  for (const member of ['id', 'classList', 'innerHTML']) {
    test(`nfr10_get_of_${member}_throws`, () => {
      const { element } = createFakeElement();
      assert.throws(() => element[member], /does not allow member/);
    });

    test(`nfr10_set_of_${member}_throws`, () => {
      const { element } = createFakeElement();
      assert.throws(() => {
        element[member] = 'x';
      }, /does not allow member/);
    });
  }

  test('nfr10_symbol_keys_and_then_return_undefined', () => {
    const { element } = createFakeElement();
    assert.equal(element[Symbol.toStringTag], undefined);
    assert.equal(element[Symbol('probe')], undefined);
    assert.equal(element.then, undefined);
  });

  test('nfr10_symbol_key_set_is_ignored', () => {
    const { element, probe } = createFakeElement();
    element[Symbol('probe')] = 'x';
    assert.deepEqual(probe.calls, []);
  });
});

describe('fake element coercion follows the real DOM', () => {
  test('nfr10_set_attribute_stores_a_string', () => {
    const { element, probe } = createFakeElement();
    element.setAttribute('aria-invalid', true);
    assert.equal(probe.getAttribute('aria-invalid'), 'true');
    assert.equal(probe.hasAttribute('aria-invalid'), true);
  });

  test('nfr10_remove_attribute_removes_it', () => {
    const { element, probe } = createFakeElement();
    element.setAttribute('aria-invalid', 'true');
    element.removeAttribute('aria-invalid');
    assert.equal(probe.hasAttribute('aria-invalid'), false);
    assert.equal(probe.getAttribute('aria-invalid'), null);
  });

  test('nfr3_text_content_null_reads_back_as_empty_string', () => {
    const { element, probe } = createFakeElement();
    element.textContent = 'Item price is required.';
    element.textContent = null;
    assert.equal(element.textContent, '');
    assert.equal(probe.textContent, '');
  });

  test('nfr7_text_content_stores_markup_as_plain_text', () => {
    const { element, probe } = createFakeElement();
    element.textContent = '<b>x</b>';
    assert.equal(probe.textContent, '<b>x</b>');
  });

  test('nfr10_initial_value_is_readable_and_probe_can_change_it', () => {
    const { element, probe } = createFakeElement('100');
    assert.equal(element.value, '100');
    probe.value = '3';
    assert.equal(element.value, '3');
  });
});

describe('fake element events and call log', () => {
  test('nfr10_probe_click_runs_listener_added_through_add_event_listener', () => {
    const { element, probe } = createFakeElement();
    let clickCount = 0;
    element.addEventListener('click', () => {
      clickCount += 1;
    });
    probe.click();
    assert.equal(clickCount, 1);
    assert.equal(probe.listenerCount(), 1);
  });

  test('nfr10_probe_click_without_listener_does_nothing', () => {
    const { probe } = createFakeElement();
    probe.click();
    assert.equal(probe.listenerCount(), 0);
  });

  test('nfr10_calls_log_lists_touched_members_only', () => {
    const { element, probe } = createFakeElement();
    element.value;
    element.textContent = 'x';
    element.setAttribute('a', 'b');
    assert.deepEqual(probe.calls, ['value', 'textContent', 'setAttribute']);
    probe.value;
    probe.getAttribute('a');
    assert.deepEqual(probe.calls, ['value', 'textContent', 'setAttribute']);
  });
});

describe('fake document', () => {
  test('nfr10_get_element_by_id_returns_null_for_unlisted_id', () => {
    const { document } = createFakeDocument(['a']);
    assert.equal(document.getElementById('b'), null);
  });

  test('nfr10_get_element_by_id_returns_the_same_element_for_listed_id', () => {
    const { document, probes } = createFakeDocument(['a']);
    const element = document.getElementById('a');
    element.textContent = 'hello';
    assert.equal(probes.a.textContent, 'hello');
    assert.equal(document.getElementById('a'), element);
  });

  test('nfr10_inherited_object_keys_are_not_treated_as_ids', () => {
    const { document } = createFakeDocument(['a']);
    assert.equal(document.getElementById('constructor'), null);
  });
});
