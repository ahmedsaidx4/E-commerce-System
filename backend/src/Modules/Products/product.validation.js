const Joi = require("joi");

const objectId = Joi.string().pattern(/^[0-9a-fA-F]{24}$/);
const fields = {
  name: Joi.string().trim().min(3).max(32),
  description: Joi.string().trim().min(1).max(5000),
  price: Joi.number().min(0),
  compareAtPrice: Joi.number().min(0).allow(null),
  category: objectId,
  images: Joi.array()
    .items(Joi.string().uri({ scheme: ["http", "https"] }).max(2048))
    .max(8),
  stock: Joi.number().integer().min(0),
  sku: Joi.number().integer().min(0).allow(null),
  isActive: Joi.boolean(),
};

const productValidation = Joi.object({
  ...fields,
  name: fields.name.required(),
  description: fields.description.required(),
  price: fields.price.required(),
  category: fields.category.required(),
  stock: fields.stock.required(),
}).unknown(false);

const productUpdateValidation = Joi.object(fields).min(1).unknown(false);

module.exports = { productValidation, productUpdateValidation };
