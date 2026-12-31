const Cart = require("./cart.model");
const Product = require("../Products/product.model");
const asyncWrapper = require("../../Middleware/errorHandler");
const appError = require("../../utils/appError");

const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

const cartSnapshot = (cart) => {
  const items = (cart?.items || []).map((item) => {
    const product = item.product && typeof item.product === "object" ? item.product : null;
    const price = product?.price ?? item.price;
    const quantity = item.quantity;
    return {
      product: product || item.product,
      quantity,
      price,
      subtotal: roundMoney(price * quantity),
    };
  });
  return {
    id: cart?._id?.toString?.() || null,
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: roundMoney(items.reduce((total, item) => total + item.subtotal, 0)),
  };
};

const getPopulatedCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate(
    "items.product",
    "name slug price images stock isActive",
  );
  return cartSnapshot(cart);
};

const getCart = asyncWrapper(async (req, res) => {
  const cart = await getPopulatedCart(req.user.id);
  return res.status(200).json({ status: "success", data: { cart } });
});

const findOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (cart) return cart;
  try {
    return await Cart.create({ user: userId, items: [] });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return Cart.findOne({ user: userId });
  }
};

const postItem = asyncWrapper(async (req, res, next) => {
  const { product: productId, quantity } = req.body;
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    return next(new appError("Active product not found.", 404, "FAIL"));
  }
  const cart = await findOrCreateCart(req.user.id);
  const item = cart.items.find((entry) => entry.product.toString() === productId);
  const nextQuantity = (item?.quantity || 0) + quantity;
  if (nextQuantity > product.stock) {
    return next(new appError("Requested quantity exceeds available stock.", 409, "FAIL"));
  }
  if (item) {
    item.quantity = nextQuantity;
    item.price = product.price;
  } else {
    cart.items.push({ product: product._id, quantity, price: product.price });
  }
  await cart.save();
  return res.status(200).json({
    status: "success",
    data: { cart: await getPopulatedCart(req.user.id) },
  });
});

const patchItem = asyncWrapper(async (req, res, next) => {
  const { quantity } = req.body;
  const product = await Product.findById(req.params.productId);
  if (!product || !product.isActive) {
    return next(new appError("Active product not found.", 404, "FAIL"));
  }
  if (quantity > product.stock) {
    return next(new appError("Requested quantity exceeds available stock.", 409, "FAIL"));
  }
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) return next(new appError("Cart not found.", 404, "FAIL"));
  const item = cart.items.find((entry) => entry.product.toString() === req.params.productId);
  if (!item) return next(new appError("Product is not in your cart.", 404, "FAIL"));
  item.quantity = quantity;
  item.price = product.price;
  await cart.save();
  return res.status(200).json({
    status: "success",
    data: { cart: await getPopulatedCart(req.user.id) },
  });
});

const deleteItem = asyncWrapper(async (req, res, next) => {
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) return next(new appError("Cart not found.", 404, "FAIL"));
  const itemIndex = cart.items.findIndex(
    (item) => item.product.toString() === req.params.productId,
  );
  if (itemIndex === -1) return next(new appError("Product is not in your cart.", 404, "FAIL"));
  cart.items.splice(itemIndex, 1);
  await cart.save();
  return res.status(200).json({
    status: "success",
    data: { cart: await getPopulatedCart(req.user.id) },
  });
});

module.exports = { getCart, postItem, patchItem, deleteItem, cartSnapshot };
