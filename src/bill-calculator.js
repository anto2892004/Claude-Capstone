import { validatePrice, validateQuantity } from './input-validator.js';
import { formatCents } from './money-formatter.js';

function messageOrNull(validation) {
  return validation.ok ? null : validation.message;
}

/** Validates both texts and returns { ok: true, totalText } or { ok: false, errors: { price, quantity } }. */
export function calculateBill(priceText, quantityText) {
  const price = validatePrice(priceText);
  const quantity = validateQuantity(quantityText);
  if (price.ok && quantity.ok) {
    return { ok: true, totalText: formatCents(price.value * quantity.value) };
  }
  return {
    ok: false,
    errors: { price: messageOrNull(price), quantity: messageOrNull(quantity) },
  };
}
