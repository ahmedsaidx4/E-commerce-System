jest.mock("../src/Modules/Category/category.model", () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  countDocuments: jest.fn(),
}));
jest.mock("../src/Modules/Products/product.model", () => ({
  updateMany: jest.fn(),
  countDocuments: jest.fn(),
}));

const Category = require("../src/Modules/Category/category.model");
const Product = require("../src/Modules/Products/product.model");
const mongoose = require("mongoose");
const controller = require("../src/Modules/Category/category.controller");
const invoke = require("./helpers/invoke");

const session = {
  withTransaction: jest.fn(async (callback) => callback()),
  endSession: jest.fn(),
};

describe("category lifecycle", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(mongoose, "startSession").mockResolvedValue(session);
  });

  test("returns only active categories with pagination metadata", async () => {
    const query = {
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([{ name: "Clothes" }]),
    };
    Category.find.mockReturnValue(query);
    Category.countDocuments.mockResolvedValue(1);
    const response = await invoke(controller.getCategories, { query: {} });
    expect(Category.find).toHaveBeenCalledWith({ isActive: true });
    expect(response.body.pagination.total).toBe(1);
  });

  test("category deactivation tags only currently active products, then reactivation restores only tagged products", async () => {
    const category = {
      _id: "c1",
      isActive: true,
      save: jest.fn().mockResolvedValue(undefined),
    };
    Category.findById.mockReturnValue({ session: jest.fn().mockResolvedValue(category) });
    Product.updateMany.mockResolvedValue({ modifiedCount: 2 });
    await invoke(controller.deActiveCategory, { params: { cid: "c1" } });
    expect(Product.updateMany).toHaveBeenCalledWith(
      { category: "c1", isActive: true },
      { $set: { isActive: false, categoryDeactivated: true } },
      { session },
    );

    category.isActive = false;
    Category.findById.mockReturnValue({ session: jest.fn().mockResolvedValue(category) });
    await invoke(controller.patchCategory, { params: { cid: "c1" }, body: { isActive: true } });
    expect(Product.updateMany).toHaveBeenLastCalledWith(
      { category: "c1", categoryDeactivated: true },
      { $set: { isActive: true, categoryDeactivated: false } },
      { session },
    );
  });

  test("refuses to delete a category that still has products", async () => {
    const category = { _id: "c1" };
    Category.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(category) });
    Product.countDocuments.mockResolvedValue(1);
    await expect(invoke(controller.deleteCategory, { params: { cid: "c1" } }))
      .rejects.toMatchObject({ statusCode: 409 });
  });
});
