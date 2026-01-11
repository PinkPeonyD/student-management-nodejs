const sendError = (res, status, message, details) =>
  res.status(status).json({ error: message, ...(details ? { details } : {}) });

const unauthorized = (res, message = 'Authentication required') =>
  sendError(res, 401, message);

module.exports = {
  sendError,
  unauthorized,
};
