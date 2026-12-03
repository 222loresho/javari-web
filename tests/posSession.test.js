import test from "node:test";
import assert from "node:assert/strict";
import { clearPosSession } from "../src/posSession.js";

test("clears cart and payment state when starting a fresh POS login", () => {
  const sessionValues = new Map([
    ["vendaura_cart", JSON.stringify([{ product_id: 12, quantity: 2 }])],
    ["vendaura_splits", JSON.stringify([{ method: "cash", amount: "100" }])],
    ["unrelated-setting", "keep"]
  ]);
  const localValues = new Map([["product_clicks", "{\"12\":3}"]]);
  const sessionStorage = { removeItem: key => sessionValues.delete(key) };
  const localStorage = { removeItem: key => localValues.delete(key) };

  clearPosSession(sessionStorage, localStorage);

  assert.equal(sessionValues.has("vendaura_cart"), false);
  assert.equal(sessionValues.has("vendaura_splits"), false);
  assert.equal(sessionValues.get("unrelated-setting"), "keep");
  assert.equal(localValues.has("product_clicks"), false);
});
