import test from "node:test";
import assert from "node:assert/strict";
import { clearPosSession } from "../src/posSession.js";

test("clears cart and payment state when starting a fresh POS login", () => {
  const values = new Map([
    ["vendaura_cart", JSON.stringify([{ product_id: 12, quantity: 2 }])],
    ["vendaura_splits", JSON.stringify([{ method: "cash", amount: "100" }])],
    ["unrelated-setting", "keep"]
  ]);
  const storage = { removeItem: key => values.delete(key) };

  clearPosSession(storage);

  assert.equal(values.has("vendaura_cart"), false);
  assert.equal(values.has("vendaura_splits"), false);
  assert.equal(values.get("unrelated-setting"), "keep");
});
