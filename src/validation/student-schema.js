const Joi = require('joi');
const { groupSchema } = require('./common');

const baseStudentSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  age: Joi.number().integer().positive().required(),
  group: groupSchema().required(),
  userId: Joi.string().uuid().required(),
});

const createStudentSchema = baseStudentSchema;
const updateStudentSchema = baseStudentSchema.fork(
  ['name', 'age', 'group', 'userId'],
  (schema) => schema.optional()
);
const replaceStudentsSchema = Joi.array().items(baseStudentSchema).required();

const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const groupParamSchema = Joi.object({
  id: groupSchema().required(),
});

module.exports = {
  createStudentSchema,
  updateStudentSchema,
  replaceStudentsSchema,
  idParamSchema,
  groupParamSchema,
};
