import { BillFormController } from './bill-form-controller.js';

export const ELEMENT_IDS = {
  priceInput: 'price-input',
  quantityInput: 'quantity-input',
  calculateButton: 'calculate-button',
  priceError: 'price-error',
  quantityError: 'quantity-error',
  totalValue: 'total-value',
};

function findElement(documentLike, id) {
  const element = documentLike.getElementById(id);
  if (element === null) {
    throw new Error(`Required element "${id}" is missing from the page.`);
  }
  return element;
}

/** Looks up the six elements by id, builds and initialises the controller, and returns it. */
export function startApp(documentLike) {
  const elements = {};
  for (const [name, id] of Object.entries(ELEMENT_IDS)) {
    elements[name] = findElement(documentLike, id);
  }
  const controller = new BillFormController(elements);
  controller.init();
  return controller;
}
