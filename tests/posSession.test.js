import test from "node:test";
import assert from "node:assert/strict";
import { clearPosSession } from "../src/posSession.js";

test("clears cart and payment state when starting a fresh POS login", () => {
  const sessionValues = new Map([
    ["vendaura_cart", JSON.stringify([{ product_id: 12, quantity: 2 }])],
    ["vendaura_cart_v2", JSON.stringify([{ product_id: 15, quantity: 3 }])],
    ["vendaura_splits", JSON.stringify([{ method: "cash", amount: "100" }])],
    ["unrelated-setting", "keep"]
  ]);
  const sessionStorage = { removeItem: key => sessionValues.delete(key) };

  clearPosSession(sessionStorage);

  assert.equal(sessionValues.has("vendaura_cart"), false);
  assert.equal(sessionValues.has("vendaura_cart_v2"), false);
  assert.equal(sessionValues.has("vendaura_splits"), false);
  assert.equal(sessionValues.get("unrelated-setting"), "keep");
});
