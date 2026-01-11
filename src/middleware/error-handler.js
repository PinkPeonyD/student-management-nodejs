function normalizeError(err) {
  if (!err) return { status: 500, body: { error: 'Internal Server Error' } };

  if (err.status && err.body) {
    return err;
  }

  const status =
    err.status ||
    (err.message?.toLowerCase().includes('not found') ? 404 : 500);
  const body = {
    error: err.message || 'Internal Server Error',
    ...(err.details ? { details: err.details } : {}),
  };
  return { status, body };
}

const createErrorHandler =
  (logger = console) =>
  // eslint-disable-next-line no-unused-vars
  (err, req, res, _next) => {
    const { status, body } = normalizeError(err);
    if (logger?.error) {
      logger.error(
        `Request failed: ${req.method} ${req.originalUrl}`,
        body.error
      );
    }
    res.status(status).json(body);
  };

module.exports = createErrorHandler;
