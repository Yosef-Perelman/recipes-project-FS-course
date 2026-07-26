/**
 * Single source of truth for the recipe validation rules and allowed values.
 * Middleware, services and the README all refer back to these constants so the
 * rules cannot drift apart.
 */

export const DIFFICULTIES = ['easy', 'medium', 'hard'];

export const TITLE_MIN = 3;
export const TITLE_MAX = 100;

export const DESCRIPTION_MIN = 10;
export const DESCRIPTION_MAX = 500;

export const RATING_MIN = 0;
export const RATING_MAX = 5;

/** Fields a client may sort the recipe list by. */
export const SORT_FIELDS = ['createdAt', 'rating', 'cookingTime'];

export const SORT_ORDERS = ['asc', 'desc'];

/** How many entries `mostCommonIngredients` returns in the stats endpoint. */
export const TOP_INGREDIENTS_LIMIT = 5;
