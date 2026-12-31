jest.mock("mongoose", () => ({ startSession: jest.fn() }));
jest.mock("../src/Modules/Orders/order.model", () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  countDocuments: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
}));
jest.mock("../src/Modules/Cart/cart.model", () => ({
  findOne: jest.fn(),
  deleteOne: jest.fn(),
}));
jest.mock("../src/Modules/Products/product.model", () => ({
  findById: jest.fn(),
  updateOne: jest.fn(),
}));
jest.mock("../src/Modules/User/user.model", () => ({ findById: jest.fn() }));

const mongoose = require("mongoose");
const Order = require("../src/Modules/Orders/order.model");
const Cart = require("../src/Modules/Cart/cart.model");
const Product = require("../src/Modules/Products/product.model");
const User = require("../src/Modules/User/user.model");
const controller = require("../src/Modules/Orders/order.controller");
const invoke = require("./helpers/invoke");

const buildSession = () => ({
  withTransaction: jest.fn(async (callback) => callback()),
  endSession: jest.fn().mockResolvedValue(undefined),
});

describe("order API controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.SHIPPING_RATE = "0.1";
    process.env.TAX_AMOUNT = "20";
    process.env.CURRENCY = "EGP";
    User.findById.mockReturnValue({ select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue({ emailVerificationStatus: true }) }) });
  });

  test("scopes single-order lookup to the authenticated user", async () => {
    const order = { _id: "o1", user: "u1" };
    Order.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(order) });
    const response = await invoke(controller.getSingleOrders, {
      params: { orderId: "o1" },
      user: { id: "u1" },
    });
    expect(Order.findOne).toHaveBeenCalledWith({ _id: "o1", user: "u1" });
    expect(response.body.data.order).toBe(order);
  });

  test("creates order, decrements inventory, and removes cart in one transaction", async () => {
    const session = buildSession();
    mongoose.startSession.mockResolvedValue(session);
    const cart = { _id: "cart1", items: [{ product: "p1", quantity: 2 }] };
    Cart.findOne.mockReturnValue({ session: jest.fn().mockResolvedValue(cart) });
    Product.findById.mockReturnValue({
      session: jest.fn().mockResolvedValue({ _id: "p1", isActive: true, name: "Shirt", price: 50, stock: 5 }),
    });
    Product.updateOne.mockResolvedValue({ modifiedCount: 1 });
    const order = { _id: "o1", subtotal: 100, shippingFee: 10, tax: 20, total: 130, currency: "EGP" };
    Order.create.mockResolvedValue([order]);
    Cart.deleteOne.mockResolvedValue({ deletedCount: 1 });

    const response = await invoke(controller.checkout, {
      user: { id: "u1" },
      body: { shippingAddress: "123 Example Street" },
    });

    expect(session.withTransaction).toHaveBeenCalledTimes(1);
    expect(Product.updateOne).toHaveBeenCalledWith(
      { _id: "p1", isActive: true, stock: { $gte: 2 } },
      { $inc: { stock: -2 } },
      { session },
    );
    expect(Order.create).toHaveBeenCalledWith([expect.objectContaining({ total: 130, currency: "EGP" })], { session });
    expect(Cart.deleteOne).toHaveBeenCalledWith({ _id: "cart1", user: "u1" }, { session });
    expect(response.statusCode).toBe(201);
    expect(response.body.data.order).toBe(order);
    expect(session.endSession).toHaveBeenCalled();
  });

  test("does not create an order when conditional stock decrement fails", async () => {
    const session = buildSession();
    mongoose.startSession.mockResolvedValue(session);
    Cart.findOne.mockReturnValue({
      session: jest.fn().mockResolvedValue({ _id: "cart1", items: [{ product: "p1", quantity: 4 }] }),
    });
    Product.findById.mockReturnValue({
      session: jest.fn().mockResolvedValue({ _id: "p1", isActive: true, name: "Shirt", price: 50 }),
    });
    Product.updateOne.mockResolvedValue({ modifiedCount: 0 });

    await expect(invoke(controller.checkout, {
      user: { id: "u1" }, body: { shippingAddress: "123 Example Street" },
    })).rejects.toMatchObject({ statusCode: 409 });
    expect(Order.create).not.toHaveBeenCalled();
    expect(Cart.deleteOne).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalled();
  });

  test("blocks checkout before starting a transaction when email is not verified", async () => {
    User.findById.mockReturnValue({ select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue({ emailVerificationStatus: false }) }) });

    await expect(invoke(controller.checkout, {
      user: { id: "u1" }, body: { shippingAddress: "123 Example Street" },
    })).rejects.toMatchObject({ statusCode: 403, code: "EMAIL_NOT_VERIFIED" });
    expect(mongoose.startSession).not.toHaveBeenCalled();
  });

  test("cancelling an order restores inventory and terminal states cannot move", async () => {
    const session = buildSession();
    mongoose.startSession.mockResolvedValue(session);
    const order = {
      orderStatus: "processing",
      items: [{ product: "p1", quantity: 3 }],
      save: jest.fn().mockResolvedValue(undefined),
    };
    Order.findById.mockReturnValue({ session: jest.fn().mockResolvedValue(order) });
    Product.updateOne.mockResolvedValue({ modifiedCount: 1 });
    const response = await invoke(controller.updateOrderStatus, {
      params: { orderId: "o1" }, body: { orderStatus: "cancelled" },
    });
    expect(Product.updateOne).toHaveBeenCalledWith({ _id: "p1" }, { $inc: { stock: 3 } }, { session });
    expect(order.orderStatus).toBe("cancelled");
    expect(response.body.data.order).toBe(order);

    const delivered = { orderStatus: "delivered", items: [], save: jest.fn() };
    Order.findById.mockReturnValue({ session: jest.fn().mockResolvedValue(delivered) });
    await expect(invoke(controller.updateOrderStatus, {
      params: { orderId: "o2" }, body: { orderStatus: "cancelled" },
    })).rejects.toMatchObject({ statusCode: 409 });
  });
});
