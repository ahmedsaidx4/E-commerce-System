const User = require("./user.model");
const RefreshSession = require("../RefreshSession/refreshSession.model");
const bcrypt = require("bcrypt");
const asyncWrapper = require("../../Middleware/errorHandler");
const appError = require("../../utils/appError");
const { sanitizeUser } = require("../../utils/sanitizeUser");
const { clearRefreshCookieOptions } = require("../../utils/cookieOptions");
const fs = require("node:fs");
const path = require("node:path");

const profile = asyncWrapper(async (req, res, next) => {
  const userId = req.user.id;
  const user = await User.findById({ _id: userId }, { password: false }).exec();
  if (!user) {
    return next(new appError("User not found", 404, "FAIL"));
  }
  return res.status(200).json({
    status: "success",
    data: {
      user: sanitizeUser(user),
    },
  });
});

const editProfile = asyncWrapper(async (req, res, next) => {
  const userId = req.user.id;
  if (!req.file && !Object.keys(req.body).length) {
    return next(new appError("Provide profile details or a new image.", 400, "FAIL"));
  }
  const user = await User.findById(userId).exec();
  if (!user) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return next(new appError("user not found", 404, "FAIL"));
  }
  const previousImage = user.image;
  if (req.body.first_name !== undefined) user.first_name = req.body.first_name;
  if (req.body.last_name !== undefined) user.last_name = req.body.last_name;
  if (req.file) user.image = `/uploads/avatars/${req.file.filename}`;
  await user.save();
  if (req.file && previousImage?.startsWith("/uploads/avatars/")) {
    const oldPath = path.join(__dirname, "../../", previousImage.replace(/^\//, ""));
    if (oldPath !== req.file.path) fs.unlink(oldPath, () => {});
  }
  return res.status(200).json({
    status: "success",
    data: {
      user: sanitizeUser(user),
    },
  });
});

const deActive = asyncWrapper(async (req, res, next) => {
  const user = await User.findById(req.user.id).exec();
  if (!user) {
    return next(new appError("user not found", 404, "ERROR"));
  }
  const { password } = req.body;
  if (!password) {
    return next(new appError("Sorry, please enter password", 401, "ERROR"));
  }
  const matchedPassword = await bcrypt.compare(password, user.password);
  if (!matchedPassword) {
    return next(new appError("Sorry, password incorrect", 401, "ERROR"));
  }
  user.accountStatus = "inActive";
  await user.save();
  await RefreshSession.updateMany(
    {
      userId: user._id,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );

  res.clearCookie("refreshToken", clearRefreshCookieOptions());
  res.clearCookie("connect.sid");

  return res.status(200).json({
    status: "success",
    message: "Account De-activate succeeded, Logged out from all devices.",
  });
});
module.exports = {
  profile,
  editProfile,
  deActive,
};
