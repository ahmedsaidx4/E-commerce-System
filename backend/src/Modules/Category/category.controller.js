const mongoose = require("mongoose");
const Category = require("./category.model");
const Product = require("../Products/product.model");
const asyncWrapper = require("../../Middleware/errorHandler");
const appError = require("../../utils/appError");
const slugify = require("slugify");
const { parsePagination, sendPaged } = require("../../utils/pagination");

const syncProductActivation = async (categoryId, active, session) => {
  if (active) {
    await Product.updateMany(
      { category: categoryId, categoryDeactivated: true },
      { $set: { isActive: true, categoryDeactivated: false } },
      { session },
    );
  } else {
    await Product.updateMany(
      { category: categoryId, isActive: true },
      { $set: { isActive: false, categoryDeactivated: true } },
      { session },
    );
  }
};

const getCategories = asyncWrapper(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { isActive: true };
  const [categories, total] = await Promise.all([
    Category.find(filter).sort({ name: 1 }).limit(limit).skip(skip).exec(),
    Category.countDocuments(filter),
  ]);
  return sendPaged(res, "categories", categories, page, limit, total);
});

const getAdminCategories = asyncWrapper(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.isActive !== undefined) {
    if (!["true", "false"].includes(String(req.query.isActive))) {
      throw new appError("isActive must be true or false.", 400, "FAIL", "VALIDATION_ERROR");
    }
    filter.isActive = String(req.query.isActive) === "true";
  }
  const [categories, total] = await Promise.all([
    Category.find(filter).sort({ name: 1 }).limit(limit).skip(skip).exec(),
    Category.countDocuments(filter),
  ]);
  return sendPaged(res, "categories", categories, page, limit, total);
});

const getSingleCategory = asyncWrapper(async (req, res, next) => {
  const category = await Category.findOne({ _id: req.params.cid, isActive: true }).exec();
  if (!category) return next(new appError("Category not found.", 404, "FAIL"));
  return res.status(200).json({ status: "success", data: { category } });
});

const postCategories = asyncWrapper(async (req, res) => {
  const { name, description, isActive = true } = req.body;
  const category = await Category.create({
    name,
    slug: slugify(name, { lower: true, strict: true }),
    description,
    isActive,
  });
  return res.status(201).json({ status: "success", data: { category } });
});

const patchCategory = asyncWrapper(async (req, res, next) => {
  const updates = { ...req.body };
  if (updates.name !== undefined) updates.slug = slugify(updates.name, { lower: true, strict: true });
  const session = await mongoose.startSession();
  let category;
  try {
    await session.withTransaction(async () => {
      category = await Category.findById(req.params.cid).session(session);
      if (!category) throw new appError("Category not found.", 404, "FAIL");
      const wasActive = category.isActive;
      Object.assign(category, updates);
      await category.save({ session });
      if (updates.isActive !== undefined && updates.isActive !== wasActive) {
        await syncProductActivation(category._id, updates.isActive, session);
      }
    });
  } finally {
    await session.endSession();
  }
  return res.status(200).json({ status: "success", data: { category } });
});

const deleteCategory = asyncWrapper(async (req, res, next) => {
  const category = await Category.findById(req.params.cid).exec();
  if (!category) return next(new appError("Category not found.", 404, "FAIL"));
  const productCount = await Product.countDocuments({ category: category._id });
  if (productCount > 0) {
    return next(new appError("Category has products. Deactivate it instead of deleting it.", 409, "FAIL"));
  }
  await category.deleteOne();
  return res.status(200).json({ status: "success", data: { deleted: true } });
});

const deActiveCategory = asyncWrapper(async (req, res, next) => {
  const session = await mongoose.startSession();
  let category;
  try {
    await session.withTransaction(async () => {
      category = await Category.findById(req.params.cid).session(session);
      if (!category) throw new appError("Category not found.", 404, "FAIL");
      if (category.isActive) {
        category.isActive = false;
        await category.save({ session });
        await syncProductActivation(category._id, false, session);
      }
    });
  } finally {
    await session.endSession();
  }
  return res.status(200).json({ status: "success", data: { category } });
});

module.exports = { getCategories, getAdminCategories, postCategories, getSingleCategory, patchCategory, deleteCategory, deActiveCategory };
