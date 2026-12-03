import test from "node:test";
import assert from "node:assert/strict";
import { selectedProductQuantity } from "../src/productSelection.js";

test("shows the selected quantity for a product in the cart", () => {
  const cart = [{ product_id: 12, quantity: 3 }];

  assert.equal(selectedProductQuantity(cart, 12), 3);
});

test("shows no selector badge when the cart is empty", () => {
  assert.equal(selectedProductQuantity([], 12), 0);
});

test("shows no selector badge for a product removed from a nonempty cart", () => {
  const cart = [{ product_id: 7, quantity: 1 }];

  assert.equal(selectedProductQuantity(cart, 12), 0);
});

test("shows no selector badge when the product quantity is zero", () => {
  const cart = [{ product_id: 12, quantity: 0 }];

  assert.equal(selectedProductQuantity(cart, 12), 0);
});
