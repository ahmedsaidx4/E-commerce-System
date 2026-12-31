jest.mock("../src/Modules/User/user.model", () => {
  const User = jest.fn();
  User.findOne = jest.fn();
  User.findById = jest.fn();
  return User;
});
jest.mock("bcrypt", () => ({ hash: jest.fn(), compare: jest.fn() }));
jest.mock("../src/Modules/RefreshSession/refreshSession.model", () => ({ create: jest.fn() }));
jest.mock("../src/Modules/Auth/email.verify", () => ({
  sendEmailVerification: jest.fn(),
  sendForgetPassword: jest.fn(),
}));

const User = require("../src/Modules/User/user.model");
const bcrypt = require("bcrypt");
const RefreshSession = require("../src/Modules/RefreshSession/refreshSession.model");
const { sendEmailVerification } = require("../src/Modules/Auth/email.verify");
const controller = require("../src/Modules/Auth/auth.controller");
const invoke = require("./helpers/invoke");

const makeUser = (overrides = {}) => ({
  _id: "u1",
  first_name: "Mona",
  last_name: "Saleh",
  email: "mona@example.com",
  password: "hashed-password",
  role: "User",
  accountStatus: "Active",
  emailVerificationStatus: false,
  save: jest.fn().mockResolvedValue(undefined),
  ...overrides,
});

describe("auth account verification flow", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = "auth-access-secret-test";
    process.env.JWT_REFRESH_SECRET = "auth-refresh-secret-test";
    process.env.COOKIE_SAMESITE = "lax";
    process.env.COOKIE_SECURE = "false";
  });

  beforeEach(() => {
    jest.clearAllMocks();
    RefreshSession.create.mockResolvedValue({});
    bcrypt.hash.mockResolvedValue("hashed-password");
  });

  test("registers and starts a session before the email is verified", async () => {
    const user = makeUser();
    User.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });
    User.mockImplementationOnce(() => user);

    const response = await invoke(controller.register, {
      body: { first_name: "Mona", last_name: "Saleh", email: "mona@example.com", password: "password123" },
    });

    expect(response.statusCode).toBe(201);
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user.emailVerificationStatus).toBe(false);
    expect(response.body.message).toMatch(/verify your email before checkout/i);
    expect(sendEmailVerification).toHaveBeenCalledWith(user);
  });

  test("allows login with correct credentials while email verification is pending", async () => {
    const user = makeUser();
    User.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(user) });
    bcrypt.compare.mockResolvedValue(true);

    const response = await invoke(controller.login, {
      body: { email: user.email, password: "password123" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.body.data.user.emailVerificationStatus).toBe(false);
    expect(RefreshSession.create).toHaveBeenCalledTimes(1);
    expect(sendEmailVerification).not.toHaveBeenCalled();
  });

  test("resends a verification email from the authenticated account", async () => {
    const user = makeUser({ emailVerificationLastSentAt: new Date(Date.now() - 61_000) });
    User.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(user) });

    const response = await invoke(controller.resendEmailVerification, { user: { id: "u1" } });

    expect(response.statusCode).toBe(200);
    expect(sendEmailVerification).toHaveBeenCalledWith(user);
  });

  test("applies a cooldown to repeated verification email requests", async () => {
    const user = makeUser({ emailVerificationLastSentAt: new Date() });
    User.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(user) });

    await expect(invoke(controller.resendEmailVerification, { user: { id: "u1" } }))
      .rejects.toMatchObject({ statusCode: 429, code: "VERIFICATION_EMAIL_COOLDOWN" });
    expect(sendEmailVerification).not.toHaveBeenCalled();
  });
});
