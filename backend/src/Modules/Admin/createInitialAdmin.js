const bcrypt = require("bcrypt");
const User = require("../User/user.model");
const roleState = require("../../utils/roleState");

const createInitialAdmin = async (env = process.env) => {
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;
  const firstName = env.ADMIN_FIRST_NAME?.trim();
  const lastName = env.ADMIN_LAST_NAME?.trim();
  if (!email || !password || !firstName || !lastName) {
    throw new Error("ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FIRST_NAME, and ADMIN_LAST_NAME are required.");
  }
  if (password.length < 8 || password.length > 72) {
    throw new Error("ADMIN_PASSWORD must be between 8 and 72 characters.");
  }
  if (await User.countDocuments({ role: roleState.Admin })) {
    throw new Error("An administrator already exists. Initial admin creation is disabled.");
  }
  if (await User.exists({ email })) {
    throw new Error("A user with ADMIN_EMAIL already exists. No account was changed.");
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  return User.create({
    first_name: firstName,
    last_name: lastName,
    email,
    password: hashedPassword,
    role: roleState.Admin,
    emailVerificationStatus: true,
    accountStatus: "Active",
    register_Date: new Date(),
  });
};

module.exports = createInitialAdmin;
