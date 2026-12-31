const Joi = require("joi");

const registerSchema = Joi.object({
  first_name: Joi.string().trim().min(3).max(32).required(),
  last_name: Joi.string().trim().min(3).max(32).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(8).max(72).required(),
}).unknown(false);

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(1).max(72).required(),
}).unknown(false);

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().min(1).max(72).required(),
  newPassword: Joi.string().min(8).max(72).required(),
  confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required(),
}).unknown(false);

const forgotPasswordSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
}).unknown(false);

const resetPasswordSchema = Joi.object({
  newPassword: Joi.string().min(8).max(72).required(),
  confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required(),
}).unknown(false);

module.exports = {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};
