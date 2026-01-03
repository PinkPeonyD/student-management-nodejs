const Joi = require('joi');

const groupSchema = () =>
  Joi.alternatives()
    .try(Joi.string().trim().min(1).max(50), Joi.number().integer().positive())
    .custom((value, helpers) => {
      const normalized = String(value).trim();
      if (!normalized) {
        return helpers.error('any.invalid');
      }
      return normalized;
    });

module.exports = {
  groupSchema,
};
