const Joi = require('joi');

const baseStudentSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  age: Joi.number().integer().positive().required(),
  group: Joi.alternatives()
    .try(Joi.string().trim().min(1).max(50), Joi.number().integer().positive())
    .custom((value, helpers) => {
      const normalized = String(value).trim();
      if (!normalized) {
        return helpers.error('any.invalid');
      }
      return normalized;
    })
    .required(),
});

const createStudentSchema = baseStudentSchema;
const updateStudentSchema = baseStudentSchema.fork(
  ['name', 'age', 'group'],
  (schema) => schema.optional()
);
const replaceStudentsSchema = Joi.array().items(baseStudentSchema).required();

const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const groupParamSchema = Joi.object({
  id: Joi.alternatives()
    .try(Joi.string().trim().min(1).max(50), Joi.number().integer().positive())
    .custom((value, helpers) => {
      const normalized = String(value).trim();
      if (!normalized) {
        return helpers.error('any.invalid');
      }
      return normalized;
    })
    .required(),
});

module.exports = {
  createStudentSchema,
  updateStudentSchema,
  replaceStudentsSchema,
  idParamSchema,
  groupParamSchema,
};
