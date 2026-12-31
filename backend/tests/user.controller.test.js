jest.mock("../src/Modules/User/user.model", () => ({ findById: jest.fn() }));

const User = require("../src/Modules/User/user.model");
const controller = require("../src/Modules/User/user.controller");
const invoke = require("./helpers/invoke");

describe("current user profile updates", () => {
  beforeEach(() => jest.clearAllMocks());

  test("updates account names and stores an uploaded avatar URL", async () => {
    const user = {
      _id: "u1",
      first_name: "Mona",
      last_name: "Saleh",
      email: "mona@example.com",
      role: "User",
      accountStatus: "Active",
      emailVerificationStatus: false,
      image: null,
      save: jest.fn().mockResolvedValue(undefined),
    };
    User.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(user) });

    const response = await invoke(controller.editProfile, {
      user: { id: "u1" },
      body: { first_name: "Mona Rose", last_name: "Saleh" },
      file: { filename: "avatar.webp", path: "uploads/avatar.webp" },
    });

    expect(user.first_name).toBe("Mona Rose");
    expect(user.image).toBe("/uploads/avatars/avatar.webp");
    expect(user.save).toHaveBeenCalledTimes(1);
    expect(response.body.data.user.image).toBe("/uploads/avatars/avatar.webp");
  });

  test("rejects an update without profile changes or an avatar", async () => {
    await expect(invoke(controller.editProfile, { user: { id: "u1" }, body: {} }))
      .rejects.toMatchObject({ statusCode: 400 });
    expect(User.findById).not.toHaveBeenCalled();
  });
});
