const mergeCartItems = (carts) => {
  const merged = new Map();
  for (const cart of carts) {
    for (const item of cart.items || []) {
      const productId = item.product?.toString?.() || String(item.product);
      const existing = merged.get(productId);
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        merged.set(productId, {
          product: item.product,
          quantity: item.quantity,
          price: item.price,
        });
      }
    }
  }
  return [...merged.values()];
};

module.exports = mergeCartItems;
