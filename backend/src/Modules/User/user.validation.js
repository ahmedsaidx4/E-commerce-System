const joi = require("joi");

const editProfileSchema = joi.object({
  first_name: joi.string().trim().min(3).max(32),
  last_name: joi.string().trim().min(3).max(32),
}).min(1).unknown(false);
module.exports = { editProfileSchema };
