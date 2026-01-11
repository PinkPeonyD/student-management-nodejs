const Joi = require('joi');

const createGradeSchema = Joi.object({
  studentId: Joi.number().integer().positive().required(),
  subjectId: Joi.number().integer().positive().required(),
  grade: Joi.number().integer().min(0).max(100).required(),
  evaluatedAt: Joi.date().optional(),
});

const studentIdParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = {
  createGradeSchema,
  studentIdParamSchema,
};
