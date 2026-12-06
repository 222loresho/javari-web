import test from "node:test";
import assert from "node:assert/strict";
import { addProductToCart, updateCartQuantity, removeCartItem, cartQuantity } from "../src/cart.js";

const product = { id: 12, name: "Tea", price: 50, unit: "cup" };

test("product badge count increments with each product click", () => {
  let cart = addProductToCart([], product);
  assert.equal(cartQuantity(cart, product.id), 1);
  cart = addProductToCart(cart, product);
  assert.equal(cartQuantity(cart, product.id), 2);
  assert.equal(cart[0].subtotal, 100);
});

test("minus decrements badge and removes it at zero, including string IDs", () => {
  const cart = addProductToCart(addProductToCart([], product), product);
  const decremented = updateCartQuantity(cart, "12", -1);
  assert.equal(cartQuantity(decremented, product.id), 1);
  const removed = updateCartQuantity(decremented, product.id, -1);
  assert.equal(cartQuantity(removed, product.id), 0);
  assert.deepEqual(removed, []);
});

test("remove and clear make the product badge disappear", () => {
  const cart = addProductToCart([], product);
  assert.equal(cartQuantity(removeCartItem(cart, product.id), product.id), 0);
  assert.equal(cartQuantity([], product.id), 0);
});
