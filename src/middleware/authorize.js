const { unauthorized, sendError } = require('./utils');

const authorizeRoles =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) {
      return unauthorized(res);
    }

    if (!roles.includes(req.user.role)) {
      return sendError(res, 403, 'Access denied');
    }

    return next();
  };

/**
 * Allow access when the current student owns the resource or has one of the required roles.
 * @param {(req: import('express').Request) => string|number|undefined|null} getTargetStudentId
 * @param  {...string} roles
 * @returns
 */
const allowSelfOrRoles =
  (getTargetStudentId, ...roles) =>
  (req, res, next) => {
    if (!req.user) {
      return unauthorized(res);
    }

    const targetId = getTargetStudentId(req);
    if (
      targetId !== undefined &&
      targetId !== null &&
      req.user.studentId &&
      String(targetId) === String(req.user.studentId)
    ) {
      return next();
    }

    if (roles.includes(req.user.role)) {
      return next();
    }

    return sendError(res, 403, 'Access denied');
  };

module.exports = {
  authorizeRoles,
  allowSelfOrRoles,
};
