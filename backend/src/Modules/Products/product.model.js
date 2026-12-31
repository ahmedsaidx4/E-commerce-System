const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "product require"],
      trim: true,
      unique: [true, " product must be unique"],
      minLength: 3,
      maxLength: 32,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: true,
    },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    category: {
      type: mongoose.Schema.ObjectId,
      ref: "Category",
      required: [true, "category require"],
    },
    images: {
      type: [{ type: String, trim: true }],
      default: [],
      validate: {
        validator: (images) => images.length <= 8,
        message: "A product can have at most 8 images.",
      },
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Stock must be an integer.",
      },
    },
    sku: {
      type: Number,
    },
    isActive: { type: Boolean, default: true },
    categoryDeactivated: { type: Boolean, default: false, select: false },
  },
  { timestamps: true },
);
productSchema.index({ category: 1, isActive: 1, createdAt: -1 });
productSchema.index({ isActive: 1, createdAt: -1 });
module.exports = mongoose.model("Product", productSchema);
