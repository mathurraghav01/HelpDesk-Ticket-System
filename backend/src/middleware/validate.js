const ApiError = require('../utils/ApiError');

// validate(schema, 'body' | 'query' | 'params')
module.exports = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return next(ApiError.badRequest('Validation failed', details));
  }
  // Express 4: query is writable; keep parsed values in req.valid as well
  req.valid = { ...(req.valid || {}), [source]: result.data };
  if (source === 'body') req.body = result.data;
  next();
};
