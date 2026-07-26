import { ApiError } from '../utils/ApiError.js';

/**
 * Translates the SyntaxError that express.json() throws on unparseable bodies
 * into our own 400. Must be registered directly after express.json(), otherwise
 * a malformed body produces Express' default HTML error page.
 */
export const jsonSyntaxErrorHandler = (err, req, res, next) => {
  if (err instanceof SyntaxError && 'body' in err) {
    return next(ApiError.badRequest('Malformed JSON in request body'));
  }
  next(err);
};

/**
 * The single place where errors turn into responses. Registered last, after all
 * routes.
 *
 * Operational errors (ApiError) are reported as-is. Anything else is an
 * unexpected bug, so the client only ever sees a generic 500 - internal details
 * never leak - while the full error is logged to the server console.
 */
export const errorHandler = (err, req, res, next) => {
  const isOperational = err instanceof ApiError;
  const statusCode = isOperational ? err.statusCode : 500;
  const message = isOperational ? err.message : 'Internal server error';

  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${statusCode}`);
  console.error(err.stack || err);

  const payload = {
    error: true,
    message,
    statusCode,
  };

  // Stack traces are a debugging aid only - never expose them in production.
  if (process.env.NODE_ENV !== 'production' && !isOperational) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
};
