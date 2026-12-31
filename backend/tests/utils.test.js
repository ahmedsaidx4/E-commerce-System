const { parsePagination, makePagination } = require("../src/utils/pagination");
const validateEnv = require("../src/config/validateEnv");
const { productValidation, productUpdateValidation } = require("../src/Modules/Products/product.validation");
const { categoryValidation } = require("../src/Modules/Category/category.validation");
const { cartValidate, quantityValidation } = require("../src/Modules/Cart/cart.validate");
const { orderStatusSchema } = require("../src/Modules/Orders/order.validate");
const Cart = require("../src/Modules/Cart/cart.model");
const mergeCartItems = require("../src/Modules/Cart/mergeCartItems");

describe("API validation and pagination", () => {
  test("uses default pagination and exposes stable metadata", () => {
    expect(parsePagination({})).toEqual({ page: 1, limit: 12, skip: 0 });
    expect(makePagination(2, 10, 25)).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });

  test.each([
    [{ page: "0" }, "page"],
    [{ limit: "abc" }, "limit"],
    [{ limit: "101" }, "limit"],
  ])("rejects invalid pagination query %j", (query, name) => {
    expect(() => parsePagination(query)).toThrow(new RegExp(name));
  });

  test("validates product URLs, numeric ranges, and partial updates", () => {
    const valid = {
      name: "T-shirt",
      description: "Cotton",
      price: 19.99,
      category: "64f1c2a9e8b7c6d5e4f3a2b1",
      images: ["https://cdn.example.com/item.webp"],
      stock: 3,
    };
    expect(productValidation.validate(valid).error).toBeUndefined();
    expect(productValidation.validate({ ...valid, stock: 1.5 }).error).toBeDefined();
    expect(productValidation.validate({ ...valid, images: ["javascript:alert(1)"] }).error).toBeDefined();
    expect(productUpdateValidation.validate({}).error).toBeDefined();
    expect(productUpdateValidation.validate({ password: "oops" }).error).toBeDefined();
  });

  test("requires strict positive integer quantities and known order states", () => {
    expect(cartValidate.validate({ product: "64f1c2a9e8b7c6d5e4f3a2b1", quantity: 2 }).error).toBeUndefined();
    expect(cartValidate.validate({ product: "not-an-id", quantity: 1 }).error).toBeDefined();
    expect(quantityValidation.validate({ quantity: 1.2 }).error).toBeDefined();
    expect(orderStatusSchema.validate({ orderStatus: "shipped" }).error).toBeUndefined();
    expect(orderStatusSchema.validate({ orderStatus: "paid" }).error).toBeDefined();
  });

  test("category create schema generates slug in controller and rejects extra fields", () => {
    expect(categoryValidation.validate({ name: "Clothes", description: "Wear" }).error).toBeUndefined();
    expect(categoryValidation.validate({ name: "Clothes", description: "Wear", slug: "x" }).error).toBeDefined();
  });

  test("cart schema enforces one cart per user", () => {
    expect(Cart.schema.indexes().some(([keys, options]) => keys.user === 1 && options.unique === true)).toBe(true);
  });

  test("merges duplicate legacy carts without dropping quantities", () => {
    const items = mergeCartItems([
      { items: [{ product: "p1", quantity: 2, price: 10 }, { product: "p2", quantity: 1, price: 5 }] },
      { items: [{ product: "p1", quantity: 3, price: 12 }] },
    ]);
    expect(items).toEqual([
      { product: "p1", quantity: 5, price: 10 },
      { product: "p2", quantity: 1, price: 5 },
    ]);
  });

  test("validates runtime configuration and transaction pricing settings", () => {
    const env = {
      MONGO_URL: "mongodb://localhost:27017/store",
      JWT_SECRET: "secret-one",
      JWT_REFRESH_SECRET: "secret-two",
      NODE_ENV: "development",
      COOKIE_SAMESITE: "lax",
      COOKIE_SECURE: "false",
    };
    expect(validateEnv(env)).toBe(true);
    expect(() => validateEnv({ ...env, JWT_REFRESH_SECRET: env.JWT_SECRET })).toThrow(/must be different/);
    expect(() => validateEnv({ ...env, SHIPPING_RATE: "2" })).toThrow(/SHIPPING_RATE/);
  });
});
