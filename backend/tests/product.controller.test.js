jest.mock("../src/Modules/Products/product.model", () => ({
  find: jest.fn(),
  countDocuments: jest.fn(),
  findOne: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  create: jest.fn(),
}));
jest.mock("../src/Modules/Category/category.model", () => ({ findOne: jest.fn() }));

const Product = require("../src/Modules/Products/product.model");
const Category = require("../src/Modules/Category/category.model");
const controller = require("../src/Modules/Products/product.controller");
const invoke = require("./helpers/invoke");

const listQuery = (items) => ({
  limit: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  sort: jest.fn().mockReturnThis(),
  exec: jest.fn().mockResolvedValue(items),
});

describe("product API controller", () => {
  beforeEach(() => jest.clearAllMocks());

  test("filters inactive items, scopes nested category, and returns pagination", async () => {
    const query = listQuery([{ _id: "p1", name: "Shirt" }]);
    Product.find.mockReturnValue(query);
    Product.countDocuments.mockResolvedValue(21);

    const response = await invoke(controller.getProducts, {
      params: { cid: "category-1" },
      query: { page: "2", limit: "10" },
    });

    expect(Product.find).toHaveBeenCalledWith({ isActive: true, category: "category-1" }, undefined);
    expect(response.body.pagination).toEqual({
      page: 2,
      limit: 10,
      total: 21,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });
    expect(response.body.data.products).toHaveLength(1);
  });

  test("returns a validation error for unsupported sort fields", async () => {
    await expect(invoke(controller.getProducts, { params: {}, query: { sort: "password" } }))
      .rejects.toMatchObject({ statusCode: 400, code: "VALIDATION_ERROR" });
  });

  test("finds only active products on the product detail route", async () => {
    const product = { _id: "p1", isActive: true };
    Product.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(product) });
    const response = await invoke(controller.getSingleProduct, { params: { productId: "p1" } });
    expect(Product.findOne).toHaveBeenCalledWith({ _id: "p1", isActive: true });
    expect(response.body.data.product).toBe(product);
  });

  test("requires an active category before creating a product", async () => {
    Category.findOne.mockResolvedValue(null);
    await expect(invoke(controller.postProducts, {
      body: { name: "Shirt", description: "Cotton", price: 10, category: "c1", stock: 2 },
    })).rejects.toMatchObject({ statusCode: 404 });
    expect(Product.create).not.toHaveBeenCalled();
  });

  test("soft-deletes products so order history keeps its reference", async () => {
    const product = { _id: "p1", isActive: false };
    Product.findByIdAndUpdate.mockResolvedValue(product);
    const response = await invoke(controller.deleteProduct, { params: { productId: "p1" } });
    expect(Product.findByIdAndUpdate).toHaveBeenCalledWith("p1", { isActive: false }, { new: true, runValidators: true });
    expect(response.body.data.product).toBe(product);
  });
});
