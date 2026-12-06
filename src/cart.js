const sameProduct = (a, b) => String(a) === String(b);

export function addProductToCart(cart, product) {
  const existing = cart.find(item => sameProduct(item.product_id, product.id));
  if (!existing) {
    return [...cart, {
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      quantity: 1,
      subtotal: product.price,
      unit: product.unit || "pc"
    }];
  }

  return cart.map(item => sameProduct(item.product_id, product.id)
    ? { ...item, quantity: item.quantity + 1, subtotal: (item.quantity + 1) * item.price }
    : item);
}

export function updateCartQuantity(cart, id, delta) {
  return cart.flatMap(item => {
    if (!sameProduct(item.product_id, id)) return [item];
    const quantity = item.quantity + delta;
    return quantity <= 0 ? [] : [{ ...item, quantity, subtotal: quantity * item.price }];
  });
}

export function removeCartItem(cart, id) {
  return cart.filter(item => !sameProduct(item.product_id, id));
}

export function cartQuantity(cart, id) {
  return cart.find(item => sameProduct(item.product_id, id))?.quantity || 0;
}
