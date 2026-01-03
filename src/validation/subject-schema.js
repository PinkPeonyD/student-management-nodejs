const Joi = require('joi');

const subjectSchema = Joi.object({
  subject_name: Joi.string().trim().min(2).max(100).required(),
});

const subjectIdParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = {
  subjectSchema,
  subjectIdParamSchema,
};
