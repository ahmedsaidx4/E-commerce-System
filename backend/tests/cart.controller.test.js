jest.mock("../src/Modules/Cart/cart.model", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));
jest.mock("../src/Modules/Products/product.model", () => ({ findById: jest.fn() }));

const Cart = require("../src/Modules/Cart/cart.model");
const Product = require("../src/Modules/Products/product.model");
const controller = require("../src/Modules/Cart/cart.controller");
const invoke = require("./helpers/invoke");

describe("cart API", () => {
  beforeEach(() => jest.clearAllMocks());

  test("returns one stable empty-cart shape when a user has no cart", async () => {
    Cart.findOne.mockReturnValue({ populate: jest.fn().mockResolvedValue(null) });
    const response = await invoke(controller.getCart, { user: { id: "u1" } });
    expect(response.body.data.cart).toEqual({ id: null, items: [], itemCount: 0, subtotal: 0 });
  });

  test("calculates cart totals using current product prices", () => {
    const snapshot = controller.cartSnapshot({
      _id: "cart1",
      items: [
        { product: { _id: "p1", name: "Shirt", price: 12.5 }, price: 10, quantity: 2 },
        { product: { _id: "p2", name: "Hat", price: 5 }, price: 5, quantity: 1 },
      ],
    });
    expect(snapshot.itemCount).toBe(3);
    expect(snapshot.subtotal).toBe(30);
    expect(snapshot.items[0].subtotal).toBe(25);
  });

  test("rejects adding a quantity above stock and does not create a cart", async () => {
    Product.findById.mockResolvedValue({ _id: "p1", isActive: true, stock: 1, price: 10 });
    Cart.findOne.mockResolvedValue({
      items: [{ product: { toString: () => "p1" }, quantity: 1 }],
    });
    await expect(invoke(controller.postItem, {
      params: {}, user: { id: "u1" }, body: { product: "p1", quantity: 1 },
    })).rejects.toMatchObject({ statusCode: 409 });
    expect(Cart.create).not.toHaveBeenCalled();
  });

  test("rejects inactive products from cart additions", async () => {
    Product.findById.mockResolvedValue({ _id: "p1", isActive: false, stock: 1, price: 10 });
    await expect(invoke(controller.postItem, {
      user: { id: "u1" }, body: { product: "p1", quantity: 1 },
    })).rejects.toMatchObject({ statusCode: 404 });
  });
});
