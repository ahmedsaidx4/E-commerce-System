jest.mock("../src/Modules/User/user.model", () => ({
  countDocuments: jest.fn(),
  exists: jest.fn(),
  create: jest.fn(),
}));
jest.mock("bcrypt", () => ({ hash: jest.fn() }));

const User = require("../src/Modules/User/user.model");
const bcrypt = require("bcrypt");
const createInitialAdmin = require("../src/Modules/Admin/createInitialAdmin");

const env = {
  ADMIN_FIRST_NAME: "Store",
  ADMIN_LAST_NAME: "Owner",
  ADMIN_EMAIL: "ADMIN@example.com",
  ADMIN_PASSWORD: "correct-horse-battery",
};

describe("first administrator bootstrap", () => {
  beforeEach(() => jest.clearAllMocks());

  test("creates a verified admin only when there are no admins or matching users", async () => {
    User.countDocuments.mockResolvedValue(0);
    User.exists.mockResolvedValue(null);
    bcrypt.hash.mockResolvedValue("hashed-password");
    User.create.mockResolvedValue({ email: "admin@example.com" });

    const admin = await createInitialAdmin(env);
    expect(User.create).toHaveBeenCalledWith(expect.objectContaining({
      email: "admin@example.com",
      password: "hashed-password",
      role: "Admin",
      emailVerificationStatus: true,
    }));
    expect(admin.email).toBe("admin@example.com");
  });

  test("refuses to run if an administrator already exists", async () => {
    User.countDocuments.mockResolvedValue(1);
    await expect(createInitialAdmin(env)).rejects.toThrow(/already exists/);
    expect(User.create).not.toHaveBeenCalled();
  });

  test("does not silently promote an existing user", async () => {
    User.countDocuments.mockResolvedValue(0);
    User.exists.mockResolvedValue({ _id: "user1" });
    await expect(createInitialAdmin(env)).rejects.toThrow(/No account was changed/);
    expect(User.create).not.toHaveBeenCalled();
  });
});
