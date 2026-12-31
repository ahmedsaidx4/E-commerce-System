const joi = require("joi");
const cartValidate = joi.object({
  product: joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
  quantity: joi.number().integer().min(1).required(),
}).unknown(false);

const quantityValidation = joi.object({
  quantity: joi.number().integer().min(1).required(),
}).unknown(false);

module.exports = { cartValidate, quantityValidation };
