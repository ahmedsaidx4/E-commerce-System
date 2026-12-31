jest.mock("../src/Modules/Admin/../User/user.model", () => ({
  findById: jest.fn(),
  countDocuments: jest.fn(),
  findOne: jest.fn(),
  deleteOne: jest.fn(),
}));
jest.mock("../src/Modules/Cart/cart.model", () => ({ deleteMany: jest.fn() }));
jest.mock("../src/Modules/Orders/order.model", () => ({ countDocuments: jest.fn() }));
jest.mock("../src/Modules/RefreshSession/refreshSession.model", () => ({ deleteMany: jest.fn(), updateMany: jest.fn() }));
jest.mock("mongoose", () => ({ startSession: jest.fn() }));

const User = require("../src/Modules/User/user.model");
const Order = require("../src/Modules/Orders/order.model");
const mongoose = require("mongoose");
const service = require("../src/Modules/Admin/admin.service");
const invoke = require("./helpers/invoke");

describe("administrator safeguards", () => {
  beforeEach(() => jest.clearAllMocks());

  test("allows removing another administrator but blocks self-removal", async () => {
    const target = { _id: "admin2", role: "Admin", save: jest.fn().mockResolvedValue(undefined) };
    User.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(target) });
    User.countDocuments.mockResolvedValue(2);

    const response = await invoke(service.deleteAdmin, {
      params: { userId: "admin2" }, user: { id: "admin1" },
    });
    expect(target.role).toBe("User");
    expect(response.body.data.user.id).toBe("admin2");

    await expect(invoke(service.deleteAdmin, {
      params: { userId: "admin2" }, user: { id: "admin2" },
    })).rejects.toMatchObject({ statusCode: 400 });
  });

  test("prevents deleting users with orders to preserve order history", async () => {
    const user = { _id: "u1", role: "User" };
    User.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(user) });
    Order.countDocuments.mockResolvedValue(1);
    await expect(invoke(service.deleteUser, { params: { userId: "u1" } }))
      .rejects.toMatchObject({ statusCode: 409 });
    expect(mongoose.startSession).not.toHaveBeenCalled();
  });
});
