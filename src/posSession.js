export function clearLegacyProductClicks(localStorage) {
  localStorage?.removeItem("product_clicks");
}

export function clearPosSession(sessionStorage, localStorage) {
  sessionStorage.removeItem("vendaura_cart");
  sessionStorage.removeItem("vendaura_splits");
  clearLegacyProductClicks(localStorage);
}
