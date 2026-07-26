import rateLimit from 'express-rate-limit';

/**
 * Basic protection against abuse: 100 requests per IP per 15 minutes.
 * Rejections use the same error envelope as the rest of the API.
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: true,
    message: 'Too many requests, please try again later',
    statusCode: 429,
  },
});
