export const POS_CART_STORAGE_KEY = "vendaura_cart_v2";

export function clearPosCart(sessionStorage) {
  sessionStorage.removeItem(POS_CART_STORAGE_KEY);
  // Discard the legacy persisted cart so old badge quantities cannot be restored.
  sessionStorage.removeItem("vendaura_cart");
}

export function clearPosSession(sessionStorage) {
  clearPosCart(sessionStorage);
  sessionStorage.removeItem("vendaura_splits");
}
