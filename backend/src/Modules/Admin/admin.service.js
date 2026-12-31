const mongoose = require("mongoose");
const User = require("../User/user.model");
const Cart = require("../Cart/cart.model");
const Order = require("../Orders/order.model");
const RefreshSession = require("../RefreshSession/refreshSession.model");
const asyncWrapper = require("../../Middleware/errorHandler");
const appError = require("../../utils/appError");
const roleState = require("../../utils/roleState");
const { sanitizeUser, sanitizeUsers } = require("../../utils/sanitizeUser");
const { parsePagination, sendPaged } = require("../../utils/pagination");

const addAdmin = asyncWrapper(async (req, res, next) => {
  const user = await User.findById(req.params.userId).exec();
  if (!user) return next(new appError("User not found.", 404, "FAIL"));
  if (user.role === roleState.Admin) {
    return next(new appError("User is already an administrator.", 409, "FAIL"));
  }
  if (user.accountStatus !== "Active") {
    return next(new appError("An inactive user cannot be promoted.", 400, "FAIL"));
  }
  user.role = roleState.Admin;
  await user.save();
  return res.status(200).json({ status: "success", data: { user: sanitizeUser(user) } });
});

const deleteAdmin = asyncWrapper(async (req, res, next) => {
  const user = await User.findById(req.params.userId).exec();
  if (!user) return next(new appError("User not found.", 404, "FAIL"));
  if (String(req.user.id) === String(user._id)) {
    return next(new appError("You cannot remove your own administrator role.", 400, "FAIL"));
  }
  if (user.role !== roleState.Admin) {
    return next(new appError("User is not an administrator.", 409, "FAIL"));
  }
  if ((await User.countDocuments({ role: roleState.Admin })) <= 1) {
    return next(new appError("The last administrator cannot be removed.", 409, "FAIL"));
  }
  user.role = roleState.User;
  await user.save();
  return res.status(200).json({ status: "success", data: { user: sanitizeUser(user) } });
});

const getAllAdmin = asyncWrapper(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { role: roleState.Admin };
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).limit(limit).skip(skip).exec(),
    User.countDocuments(filter),
  ]);
  return sendPaged(res, "admins", sanitizeUsers(users), page, limit, total);
});

const getAllUsers = asyncWrapper(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).limit(limit).skip(skip).exec(),
    User.countDocuments(filter),
  ]);
  return sendPaged(res, "users", sanitizeUsers(users), page, limit, total);
});

const getSingleUsers = asyncWrapper(async (req, res, next) => {
  const user = await User.findById(req.params.userId).exec();
  if (!user) return next(new appError("User not found.", 404, "FAIL"));
  return res.status(200).json({ status: "success", data: { user: sanitizeUser(user) } });
});

const deleteUser = asyncWrapper(async (req, res, next) => {
  const user = await User.findById(req.params.userId).exec();
  if (!user) return next(new appError("User not found.", 404, "FAIL"));
  if (user.role === roleState.Admin) {
    return next(new appError("Remove administrator access before deleting the user.", 409, "FAIL"));
  }
  const orderCount = await Order.countDocuments({ user: user._id });
  if (orderCount > 0) {
    return next(new appError("This user has order history. Deactivate the account to preserve order records.", 409, "FAIL"));
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Cart.deleteMany({ user: user._id }, { session });
      await RefreshSession.deleteMany({ userId: user._id }, { session });
      await User.deleteOne({ _id: user._id }, { session });
    });
  } finally {
    await session.endSession();
  }
  return res.status(200).json({ status: "success", data: { deleted: true } });
});

const updateUserStatus = asyncWrapper(async (req, res, next) => {
  const { accountStatus } = req.body;
  const user = await User.findById(req.params.userId).exec();
  if (!user) return next(new appError("User not found.", 404, "FAIL"));
  if (user.role === roleState.Admin && accountStatus === "inActive" && String(req.user.id) === String(user._id)) {
    return next(new appError("You cannot deactivate your own administrator account.", 400, "FAIL"));
  }
  user.accountStatus = accountStatus;
  await user.save();
  if (accountStatus === "inActive") {
    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }
  return res.status(200).json({
    status: "success",
    data: { user: sanitizeUser(user) },
  });
});

module.exports = { addAdmin, deleteAdmin, getAllAdmin, deleteUser, getAllUsers, getSingleUsers, updateUserStatus };
