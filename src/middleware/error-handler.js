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

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  const { status, body } = normalizeError(err);
  res.status(status).json(body);
}

module.exports = errorHandler;
