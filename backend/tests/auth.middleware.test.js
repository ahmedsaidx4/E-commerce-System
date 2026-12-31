jest.mock("../src/Modules/User/user.model", () => ({ findById: jest.fn() }));

const jwt = require("jsonwebtoken");
const User = require("../src/Modules/User/user.model");
const verifyToken = require("../src/Middleware/verifyToken");
const invoke = require("./helpers/invoke");

describe("bearer authentication middleware", () => {
  beforeAll(() => { process.env.JWT_SECRET = "access-secret-for-tests"; });
  beforeEach(() => jest.clearAllMocks());

  test("rejects tokens sent without the Bearer scheme", async () => {
    await expect(invoke(verifyToken, { headers: { authorization: "Basic abc" } }))
      .rejects.toMatchObject({ statusCode: 401 });
    expect(User.findById).not.toHaveBeenCalled();
  });

  test("accepts a valid access token and populates the current user", async () => {
    const user = { _id: "u1", email: "user@example.com", role: "User", accountStatus: "Active" };
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });
    const token = jwt.sign({ id: "u1" }, process.env.JWT_SECRET, { expiresIn: "1m" });
    const response = await invoke(verifyToken, {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(response.statusCode).toBe(200);
    expect(User.findById).toHaveBeenCalledWith("u1");
  });

  test("blocks an inactive account even if its token is valid", async () => {
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({ _id: "u1", accountStatus: "inActive" }),
    });
    const token = jwt.sign({ id: "u1" }, process.env.JWT_SECRET, { expiresIn: "1m" });
    await expect(invoke(verifyToken, {
      headers: { authorization: `Bearer ${token}` },
    })).rejects.toMatchObject({ statusCode: 403 });
  });
});
