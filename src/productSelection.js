export function selectedProductQuantity(cart, productId) {
  return Math.max(0, cart.find(item => item.product_id === productId)?.quantity || 0);
}
