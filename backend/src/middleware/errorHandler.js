const { ZodError } = require('zod');
const ApiError = require('../utils/ApiError');

const notFound = (req, _res, next) => next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  let status = err.status || 500;
  let message = err.message;
  let details = err.details;

  if (err instanceof ZodError) { status = 400; message = 'Validation failed'; }
  else if (err.code === 11000) { status = 409; message = 'Email is already registered'; }
  else if (err.name === 'CastError') { status = 400; message = 'Invalid identifier'; }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Malformed JSON body'; }

  if (status >= 500) {
    console.error(err);
    message = 'Internal server error'; // never leak internals
    details = undefined;
  }
  res.status(status).json({ success: false, message, ...(details && { errors: details }) });
};

module.exports = { notFound, errorHandler };
