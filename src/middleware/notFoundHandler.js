import { ApiError } from '../utils/ApiError.js';

/**
 * Catches any request that matched no route and hands it to the error handler,
 * so unknown URLs return the same JSON error shape as everything else.
 */
export const notFoundHandler = (req, res, next) => {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
};
