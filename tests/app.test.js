import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  INVALID_PRICE_MESSAGE,
  INVALID_QUANTITY_MESSAGE,
  REQUIRED_PRICE_MESSAGE,
  REQUIRED_QUANTITY_MESSAGE,
} from '../src/billing-constants.js';
import { ELEMENT_IDS, startApp } from '../src/app.js';
import { BillFormController } from '../src/bill-form-controller.js';
import { createFakeDocument } from './helpers/fake-elements.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const idList = Object.values(ELEMENT_IDS);

function htmlIds(markup) {
  return Array.from(markup.matchAll(/<[a-z][^>]*?\sid="([^"]+)"/g), (match) => match[1]);
}

function launch() {
  const { document, probes } = createFakeDocument(idList);
  const controller = startApp(document);
  return { controller, probes };
}

function submit(probes, price, quantity) {
  probes[ELEMENT_IDS.priceInput].value = price;
  probes[ELEMENT_IDS.quantityInput].value = quantity;
  probes[ELEMENT_IDS.calculateButton].click();
}

function assertNoTotal(probes) {
  assert.equal(probes[ELEMENT_IDS.totalValue].textContent, '');
}

describe('app wiring (FR-1 to FR-4, NFR-6)', () => {
  test('fr1_fr2_fr3_ids_in_index_html_equal_the_element_ids_constant', () => {
    assert.deepEqual(htmlIds(html).sort(), [...idList].sort());
  });

  test('fr4_startApp_returns_a_controller_with_one_click_listener_on_the_button', () => {
    const { controller, probes } = launch();
    assert.ok(controller instanceof BillFormController);
    assert.equal(probes[ELEMENT_IDS.calculateButton].listenerCount(), 1);
    for (const id of idList.filter((candidate) => candidate !== ELEMENT_IDS.calculateButton)) {
      assert.equal(probes[id].listenerCount(), 0);
    }
  });

  for (const missing of idList) {
    test(`nfr6_startApp_throws_naming_missing_id_${missing}_and_nothing_else`, () => {
      const { document } = createFakeDocument(idList.filter((id) => id !== missing));
      assert.throws(
        () => startApp(document),
        (error) => {
          assert.ok(error instanceof Error);
          assert.equal(error.message, `Required element "${missing}" is missing from the page.`);
          assert.equal(error.message.includes('\n'), false);
          assert.equal(/\bat\s|[A-Za-z]:\\|\/Users\/|\/home\//.test(error.message), false);
          return true;
        },
      );
    });
  }
});

describe('end-to-end scenarios through startApp (S-1 to S-6)', () => {
  test('s1_calculates_300_00', () => {
    const { probes } = launch();
    submit(probes, '100', '3');
    assert.equal(probes[ELEMENT_IDS.totalValue].textContent, '300.00');
    assert.equal(probes[ELEMENT_IDS.priceError].textContent, '');
    assert.equal(probes[ELEMENT_IDS.quantityError].textContent, '');
  });

  test('s2_empty_price_shows_msg1_no_total', () => {
    const { probes } = launch();
    submit(probes, '', '3');
    assert.equal(probes[ELEMENT_IDS.priceError].textContent, REQUIRED_PRICE_MESSAGE);
    assert.equal(probes[ELEMENT_IDS.quantityError].textContent, '');
    assertNoTotal(probes);
  });

  test('s3_empty_quantity_shows_msg2_no_total', () => {
    const { probes } = launch();
    submit(probes, '100', '');
    assert.equal(probes[ELEMENT_IDS.quantityError].textContent, REQUIRED_QUANTITY_MESSAGE);
    assert.equal(probes[ELEMENT_IDS.priceError].textContent, '');
    assertNoTotal(probes);
  });

  test('s4a_negative_price_shows_msg3', () => {
    const { probes } = launch();
    submit(probes, '-5', '3');
    assert.equal(probes[ELEMENT_IDS.priceError].textContent, INVALID_PRICE_MESSAGE);
    assert.equal(probes[ELEMENT_IDS.quantityError].textContent, '');
    assertNoTotal(probes);
  });

  test('s4b_negative_quantity_shows_msg5', () => {
    const { probes } = launch();
    submit(probes, '100', '-3');
    assert.equal(probes[ELEMENT_IDS.quantityError].textContent, INVALID_QUANTITY_MESSAGE);
    assert.equal(probes[ELEMENT_IDS.priceError].textContent, '');
    assertNoTotal(probes);
  });

  test('s5_decimal_quantity_shows_msg5', () => {
    const { probes } = launch();
    submit(probes, '100', '2.5');
    assert.equal(probes[ELEMENT_IDS.quantityError].textContent, INVALID_QUANTITY_MESSAGE);
    assert.equal(probes[ELEMENT_IDS.priceError].textContent, '');
    assertNoTotal(probes);
  });

  test('s6_recalculate_replaces_total', () => {
    const { probes } = launch();
    submit(probes, '100', '3');
    assert.equal(probes[ELEMENT_IDS.totalValue].textContent, '300.00');
    probes[ELEMENT_IDS.quantityInput].value = '4';
    assert.equal(probes[ELEMENT_IDS.totalValue].textContent, '300.00');
    probes[ELEMENT_IDS.calculateButton].click();
    assert.equal(probes[ELEMENT_IDS.totalValue].textContent, '400.00');
  });
});
