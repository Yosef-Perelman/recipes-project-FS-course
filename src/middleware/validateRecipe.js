import {
  DIFFICULTIES,
  TITLE_MIN,
  TITLE_MAX,
  DESCRIPTION_MIN,
  DESCRIPTION_MAX,
  RATING_MIN,
  RATING_MAX,
} from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';

/** True when every entry of `value` is a non-empty string. */
const isNonEmptyStringArray = (value) =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((item) => typeof item === 'string' && item.trim().length > 0);

const validateTitle = (title, errors) => {
  if (title === undefined || title === null) {
    errors.push('title is required');
  } else if (typeof title !== 'string') {
    errors.push('title must be a string');
  } else if (title.trim().length < TITLE_MIN || title.trim().length > TITLE_MAX) {
    errors.push(`title must be between ${TITLE_MIN} and ${TITLE_MAX} characters`);
  }
};

const validateDescription = (description, errors) => {
  if (description === undefined || description === null) {
    errors.push('description is required');
  } else if (typeof description !== 'string') {
    errors.push('description must be a string');
  } else if (
    description.trim().length < DESCRIPTION_MIN ||
    description.trim().length > DESCRIPTION_MAX
  ) {
    errors.push(
      `description must be between ${DESCRIPTION_MIN} and ${DESCRIPTION_MAX} characters`
    );
  }
};

const validateStringList = (value, field, errors) => {
  if (value === undefined || value === null) {
    errors.push(`${field} is required`);
  } else if (!Array.isArray(value)) {
    errors.push(`${field} must be an array`);
  } else if (value.length === 0) {
    errors.push(`${field} must contain at least 1 item`);
  } else if (!isNonEmptyStringArray(value)) {
    errors.push(`${field} must contain only non-empty strings`);
  }
};

const validateCookingTime = (cookingTime, errors) => {
  if (cookingTime === undefined || cookingTime === null) {
    errors.push('cookingTime is required');
  } else if (typeof cookingTime !== 'number' || !Number.isFinite(cookingTime)) {
    errors.push('cookingTime must be a number');
  } else if (cookingTime <= 0) {
    errors.push('cookingTime must be a positive number');
  }
};

const validateServings = (servings, errors) => {
  if (servings === undefined || servings === null) {
    errors.push('servings is required');
  } else if (typeof servings !== 'number' || !Number.isFinite(servings)) {
    errors.push('servings must be a number');
  } else if (!Number.isInteger(servings) || servings <= 0) {
    errors.push('servings must be a positive integer');
  }
};

const validateDifficulty = (difficulty, errors) => {
  if (difficulty === undefined || difficulty === null) {
    errors.push('difficulty is required');
  } else if (typeof difficulty !== 'string') {
    errors.push('difficulty must be a string');
  } else if (!DIFFICULTIES.includes(difficulty)) {
    errors.push(`difficulty must be one of: ${DIFFICULTIES.join(', ')}`);
  }
};

/** `rating` is optional on create/update; when present it must be 0-5. */
const validateOptionalRating = (rating, errors) => {
  if (rating === undefined || rating === null) return;

  if (typeof rating !== 'number' || !Number.isFinite(rating)) {
    errors.push('rating must be a number');
  } else if (rating < RATING_MIN || rating > RATING_MAX) {
    errors.push(`rating must be between ${RATING_MIN} and ${RATING_MAX}`);
  }
};

/**
 * Validates a full recipe body, used by both POST (create) and PUT (replace).
 *
 * All violations are collected before responding so the client sees everything
 * that is wrong in a single round trip. On success a whitelisted, trimmed copy
 * of the body is exposed as `req.validatedBody` - this prevents a client from
 * injecting server-owned fields such as `id` or `createdAt`.
 */
export const validateRecipe = (req, res, next) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return next(ApiError.badRequest('Request body must be a JSON object'));
  }

  const errors = [];
  const { title, description, ingredients, instructions, cookingTime, servings, difficulty, rating } =
    body;

  validateTitle(title, errors);
  validateDescription(description, errors);
  validateStringList(ingredients, 'ingredients', errors);
  validateStringList(instructions, 'instructions', errors);
  validateCookingTime(cookingTime, errors);
  validateServings(servings, errors);
  validateDifficulty(difficulty, errors);
  validateOptionalRating(rating, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest(`Validation failed: ${errors.join('; ')}`));
  }

  req.validatedBody = {
    title: title.trim(),
    description: description.trim(),
    ingredients: ingredients.map((item) => item.trim()),
    instructions: instructions.map((item) => item.trim()),
    cookingTime,
    servings,
    difficulty,
    ...(rating === undefined || rating === null ? {} : { rating }),
  };

  next();
};

/** Validates the body of PATCH /api/recipes/:id/rating. */
export const validateRating = (req, res, next) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return next(ApiError.badRequest('Request body must be a JSON object'));
  }

  const errors = [];
  const { rating } = body;

  if (rating === undefined || rating === null) {
    errors.push('rating is required');
  } else {
    validateOptionalRating(rating, errors);
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest(`Validation failed: ${errors.join('; ')}`));
  }

  req.validatedBody = { rating };
  next();
};
