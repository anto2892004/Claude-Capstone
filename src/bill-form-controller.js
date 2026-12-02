import { calculateBill } from './bill-calculator.js';

const INVALID_ATTRIBUTE = 'aria-invalid';
const CLICK_EVENT = 'click';

/** Wires the six page elements to calculateBill and renders the total or per-field messages. */
export class BillFormController {
  constructor({ priceInput, quantityInput, calculateButton, priceError, quantityError, totalValue }) {
    this.priceInput = priceInput;
    this.quantityInput = quantityInput;
    this.calculateButton = calculateButton;
    this.priceError = priceError;
    this.quantityError = quantityError;
    this.totalValue = totalValue;
  }

  /** Registers the single click listener on the calculate button. */
  init() {
    this.calculateButton.addEventListener(CLICK_EVENT, () => this.handleCalculate());
  }

  handleCalculate() {
    this.clearView();
    const result = calculateBill(this.priceInput.value, this.quantityInput.value);
    if (result.ok) {
      this.totalValue.textContent = result.totalText;
      return;
    }
    this.showError(this.priceInput, this.priceError, result.errors.price);
    this.showError(this.quantityInput, this.quantityError, result.errors.quantity);
  }

  clearView() {
    this.priceError.textContent = '';
    this.quantityError.textContent = '';
    this.totalValue.textContent = '';
    this.priceInput.removeAttribute(INVALID_ATTRIBUTE);
    this.quantityInput.removeAttribute(INVALID_ATTRIBUTE);
  }

  showError(input, errorElement, message) {
    if (message === null) {
      return;
    }
    errorElement.textContent = message;
    input.setAttribute(INVALID_ATTRIBUTE, 'true');
  }
}
