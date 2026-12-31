const mongoose = require("mongoose");
const Order = require("./order.model");
const Cart = require("../Cart/cart.model");
const Product = require("../Products/product.model");
const User = require("../User/user.model");
const asyncWrapper = require("../../Middleware/errorHandler");
const appError = require("../../utils/appError");
const { parsePagination, sendPaged } = require("../../utils/pagination");

const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const statusTransitions = {
  pending: new Set(["confirmed", "cancelled"]),
  confirmed: new Set(["processing", "cancelled"]),
  processing: new Set(["shipped", "cancelled"]),
  shipped: new Set(["delivered"]),
  delivered: new Set(),
  cancelled: new Set(),
};

const listOrders = async (filter, query, res, key = "orders") => {
  const { page, limit, skip } = parsePagination(query);
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).limit(limit).skip(skip).exec(),
    Order.countDocuments(filter),
  ]);
  return sendPaged(res, key, orders, page, limit, total);
};

const getOrders = asyncWrapper(async (req, res) =>
  listOrders({ user: req.user.id }, req.query, res),
);

const getSingleOrders = asyncWrapper(async (req, res, next) => {
  const order = await Order.findOne({ _id: req.params.orderId, user: req.user.id }).exec();
  if (!order) return next(new appError("Order not found.", 404, "FAIL"));
  return res.status(200).json({ status: "success", data: { order } });
});

const checkout = asyncWrapper(async (req, res) => {
  const user = await User.findById(req.user.id).select("emailVerificationStatus").lean();
  if (!user) throw new appError("User not found.", 404, "FAIL");
  if (!user.emailVerificationStatus) {
    throw new appError("Verify your email before placing an order.", 403, "FAIL", "EMAIL_NOT_VERIFIED");
  }
  const session = await mongoose.startSession();
  let createdOrder;
  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: req.user.id }).session(session);
      if (!cart) throw new appError("Cart not found.", 404, "FAIL");
      if (!cart.items.length) throw new appError("Cart is empty.", 400, "FAIL");

      const orderItems = [];
      let subtotal = 0;
      for (const item of cart.items) {
        const product = await Product.findById(item.product).session(session);
        if (!product || !product.isActive) {
          throw new appError("A product in the cart is no longer available.", 409, "FAIL");
        }
        const inventoryUpdate = await Product.updateOne(
          { _id: product._id, isActive: true, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { session },
        );
        if (inventoryUpdate.modifiedCount !== 1) {
          throw new appError(`Insufficient stock for ${product.name}.`, 409, "FAIL");
        }
        const itemSubtotal = roundMoney(product.price * item.quantity);
        orderItems.push({
          product: product._id,
          name: product.name,
          price: product.price,
          quantity: item.quantity,
          subtotal: itemSubtotal,
        });
        subtotal += itemSubtotal;
      }

      subtotal = roundMoney(subtotal);
      const shippingRate = Number(process.env.SHIPPING_RATE ?? 0.1);
      const taxAmount = Number(process.env.TAX_AMOUNT ?? 20);
      const shippingFee = roundMoney(subtotal * shippingRate);
      const tax = roundMoney(taxAmount);
      const order = await Order.create(
        [{
          user: req.user.id,
          shippingAddress: req.body.shippingAddress,
          items: orderItems,
          subtotal,
          discount: 0,
          shippingFee,
          tax,
          total: roundMoney(subtotal + shippingFee + tax),
          currency: process.env.CURRENCY || "EGP",
          paymentStatus: "pending",
          orderStatus: "pending",
        }],
        { session },
      );
      createdOrder = order[0];

      const cartDelete = await Cart.deleteOne({ _id: cart._id, user: req.user.id }, { session });
      if (cartDelete.deletedCount !== 1) {
        throw new appError("Cart changed during checkout. Please try again.", 409, "FAIL");
      }
    });
  } finally {
    await session.endSession();
  }
  return res.status(201).json({ status: "success", data: { order: createdOrder } });
});

const getAllOrders = asyncWrapper(async (req, res) => {
  const filter = {};
  if (req.query.status) {
    if (!Object.prototype.hasOwnProperty.call(statusTransitions, req.query.status)) {
      throw new appError("status is not a supported order status.", 400, "FAIL", "VALIDATION_ERROR");
    }
    filter.orderStatus = req.query.status;
  }
  return listOrders(filter, req.query, res);
});

const updateOrderStatus = asyncWrapper(async (req, res, next) => {
  const session = await mongoose.startSession();
  let updatedOrder;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(req.params.orderId).session(session);
      if (!order) throw new appError("Order not found.", 404, "FAIL");
      const nextStatus = req.body.orderStatus;
      if (!statusTransitions[order.orderStatus]?.has(nextStatus)) {
        throw new appError(`Order cannot move from ${order.orderStatus} to ${nextStatus}.`, 409, "FAIL");
      }
      if (nextStatus === "cancelled") {
        for (const item of order.items) {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
            { session },
          );
        }
      }
      order.orderStatus = nextStatus;
      await order.save({ session });
      updatedOrder = order;
    });
  } finally {
    await session.endSession();
  }
  return res.status(200).json({ status: "success", data: { order: updatedOrder } });
});

module.exports = { getOrders, getSingleOrders, checkout, getAllOrders, updateOrderStatus, statusTransitions };
