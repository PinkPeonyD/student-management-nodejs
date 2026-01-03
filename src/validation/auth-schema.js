const Joi = require('joi');
const { groupSchema } = require('./common');

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  surname: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().email().min(5).max(255).required(),
  password: Joi.string().min(6).max(128).required(),
  age: Joi.number().integer().positive().required(),
  group: groupSchema().required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().min(5).max(255).required(),
  password: Joi.string().min(6).max(128).required(),
});

module.exports = {
  registerSchema,
  loginSchema,
};
