const jwt = require("jsonwebtoken");
const appError = require("../utils/appError");
const User = require("../Modules/User/user.model");

const verifyToken = async (req, res, next) => {
  const authHeader =
    req.headers["Authorization"] || req.headers["authorization"];
  const match = typeof authHeader === "string" && authHeader.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) {
    return next(new appError("Sorry, Token Required.", 401, "ERROR"));
  }
  let decoded;
  try {
    decoded = jwt.verify(match[1], process.env.JWT_SECRET);
  } catch (err) {
    return next(new appError("Invalid or expired access token.", 401, "ERROR"));
  }

  const user = await User.findById(decoded.id).select("email role accountStatus password_changedAt");
  if (!user) {
    return next(new appError("User not found.", 401, "ERROR"));
  }
  if (user.accountStatus !== "Active") {
    return next(new appError("Account is inactive.", 403, "ERROR"));
  }
  if (user.password_changedAt && decoded.iat < Math.floor(new Date(user.password_changedAt).getTime() / 1000)) {
    return next(new appError("Password changed. Please log in again.", 401, "ERROR"));
  }

  req.user = {
    id: user._id,
    email: user.email,
    role: user.role,
  };
  return next();
};
module.exports = verifyToken;
