const Product = require("./product.model");
const asyncWrapper = require("../../Middleware/errorHandler");
const appError = require("../../utils/appError");
const Category = require("../Category/category.model");
const slugify = require("slugify");
const { parsePagination, sendPaged } = require("../../utils/pagination");

const publicFields = new Set([
  "name", "description", "price", "compareAtPrice", "category", "images",
  "stock", "sku", "slug", "createdAt", "updatedAt",
]);
const sortableFields = new Set(["name", "price", "createdAt", "updatedAt"]);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

const getProducts = asyncWrapper(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { isActive: true };
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  if (search) {
    const safeSearch = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: safeSearch }, { description: safeSearch }];
  }

  const categoryId = req.params.cid || req.query.category;
  if (categoryId) filter.category = categoryId;

  const priceFilter = {};
  for (const [name, value, operator] of [
    ["minPrice", req.query.minPrice, "$gte"],
    ["maxPrice", req.query.maxPrice, "$lte"],
  ]) {
    if (value === undefined) continue;
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) {
      throw new appError(`${name} must be a non-negative number.`, 400, "FAIL", "VALIDATION_ERROR");
    }
    priceFilter[operator] = number;
  }
  if (priceFilter.$gte !== undefined && priceFilter.$lte !== undefined && priceFilter.$gte > priceFilter.$lte) {
    throw new appError("minPrice cannot be greater than maxPrice.", 400, "FAIL", "VALIDATION_ERROR");
  }
  if (Object.keys(priceFilter).length) filter.price = priceFilter;

  const sort = {};
  for (const rawField of String(req.query.sort || "-createdAt").split(",")) {
    const field = rawField.trim();
    const key = field.replace(/^-/, "");
    if (!sortableFields.has(key)) {
      throw new appError(`Sorting by ${key} is not supported.`, 400, "FAIL", "VALIDATION_ERROR");
    }
    sort[key] = field.startsWith("-") ? -1 : 1;
  }

  let projection;
  if (req.query.fields) {
    const fields = String(req.query.fields).split(",").map((field) => field.trim()).filter(Boolean);
    const unsupported = fields.find((field) => !publicFields.has(field));
    if (unsupported) {
      throw new appError(`Selecting ${unsupported} is not supported.`, 400, "FAIL", "VALIDATION_ERROR");
    }
    projection = [...new Set(["_id", ...fields])].join(" ");
  }

  const [products, total] = await Promise.all([
    Product.find(filter, projection).limit(limit).skip(skip).sort(sort).exec(),
    Product.countDocuments(filter),
  ]);
  return sendPaged(res, "products", products, page, limit, total);
});

const getAdminProducts = asyncWrapper(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.isActive !== undefined) {
    if (!["true", "false"].includes(String(req.query.isActive))) {
      throw new appError("isActive must be true or false.", 400, "FAIL", "VALIDATION_ERROR");
    }
    filter.isActive = String(req.query.isActive) === "true";
  }
  if (req.query.category) filter.category = req.query.category;
  if (req.query.search) {
    const safeSearch = new RegExp(escapeRegex(String(req.query.search).trim()), "i");
    filter.$or = [{ name: safeSearch }, { description: safeSearch }];
  }
  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug")
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .exec(),
    Product.countDocuments(filter),
  ]);
  return sendPaged(res, "products", products, page, limit, total);
});

const getSingleProduct = asyncWrapper(async (req, res, next) => {
  const productId = req.params.productId || req.params.cid;
  const product = await Product.findOne({ _id: productId, isActive: true }).exec();
  if (!product) return next(new appError("Product not found.", 404, "FAIL"));
  return res.status(200).json({ status: "success", data: { product } });
});

const postProducts = asyncWrapper(async (req, res, next) => {
  const { name, description, price, compareAtPrice, category, images, stock, sku } = req.body;
  const categoryInMongo = await Category.findOne({ _id: category, isActive: true });
  if (!categoryInMongo) return next(new appError("Active category not found.", 404, "FAIL"));
  const product = await Product.create({
    name,
    description,
    price: roundMoney(price),
    compareAtPrice: compareAtPrice === undefined ? undefined : roundMoney(compareAtPrice),
    category,
    images: images || [],
    slug: slugify(name, { lower: true, strict: true }),
    stock,
    sku,
  });
  return res.status(201).json({ status: "success", data: { product } });
});

const patchProduct = asyncWrapper(async (req, res, next) => {
  const updates = { ...req.body };
  if (updates.name !== undefined) updates.slug = slugify(updates.name, { lower: true, strict: true });
  if (updates.category !== undefined) {
    const category = await Category.findOne({ _id: updates.category, isActive: true });
    if (!category) return next(new appError("Active category not found.", 404, "FAIL"));
  }
  if (updates.isActive === true && updates.category === undefined) {
    const current = await Product.findById(req.params.productId || req.params.cid).select("category");
    if (!current) return next(new appError("Product not found.", 404, "FAIL"));
    const category = await Category.findOne({ _id: current.category, isActive: true });
    if (!category) return next(new appError("Product cannot be activated while its category is inactive.", 409, "FAIL"));
  }
  if (updates.price !== undefined) updates.price = roundMoney(updates.price);
  if (updates.compareAtPrice !== undefined && updates.compareAtPrice !== null) {
    updates.compareAtPrice = roundMoney(updates.compareAtPrice);
  }
  const product = await Product.findByIdAndUpdate(req.params.productId || req.params.cid, updates, {
    new: true,
    runValidators: true,
    context: "query",
  });
  if (!product) return next(new appError("Product not found.", 404, "FAIL"));
  return res.status(200).json({ status: "success", data: { product } });
});

const deleteProduct = asyncWrapper(async (req, res, next) => {
  const product = await Product.findByIdAndUpdate(
    req.params.productId || req.params.cid,
    { isActive: false },
    { new: true, runValidators: true },
  );
  if (!product) return next(new appError("Product not found.", 404, "FAIL"));
  return res.status(200).json({ status: "success", data: { product } });
});

module.exports = { getProducts, getAdminProducts, getSingleProduct, postProducts, patchProduct, deleteProduct };
