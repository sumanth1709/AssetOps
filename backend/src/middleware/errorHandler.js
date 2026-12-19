function notFound(req, res) {
  res
    .status(404)
    .json({
      success: false,
      message: `Route ${req.originalUrl} not found`,
      errors: [],
    });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = error.status || 500;
  let message = error.message || 'Unexpected server error';
  let errors = error.errors || [];

  if (error.name === 'CastError') {
    status = 400;
    message = 'Invalid MongoDB ObjectId';
  } else if (error.code === 11000) {
    status = 409;
    message = 'A record with that unique value already exists';
  } else if (error.name === 'ValidationError') {
    status = 400;
    message = 'Validation failed';
    errors = Object.values(error.errors).map((item) => item.message);
  }

  if (status >= 500) {
    console.error(error);
    message = 'Unexpected server error';
    errors = [];
  }
  res.status(status).json({ success: false, message, errors });
}

module.exports = { notFound, errorHandler };
