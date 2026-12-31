const Joi = require("joi");

const categoryFields = {
  name: Joi.string().trim().min(3).max(32),
  description: Joi.string().trim().min(1).max(1000),
  isActive: Joi.boolean(),
};

const categoryValidation = Joi.object({
  name: categoryFields.name.required(),
  description: categoryFields.description.required(),
  isActive: categoryFields.isActive,
}).unknown(false);

const categoryUpdateValidation = Joi.object(categoryFields)
  .min(1)
  .unknown(false);

module.exports = { categoryValidation, categoryUpdateValidation };
