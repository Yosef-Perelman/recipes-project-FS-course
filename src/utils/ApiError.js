/**
 * An error that carries the HTTP status code it should be reported with.
 *
 * Anything thrown that is an ApiError is considered "operational" - an expected
 * failure we can safely describe to the client. Everything else is treated as a
 * bug and reported as a generic 500 by the error handler.
 */
export class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message) {
    return new ApiError(400, message);
  }

  static notFound(message) {
    return new ApiError(404, message);
  }

  static internal(message) {
    return new ApiError(500, message);
  }
}
