import { v4 as uuidv4 } from 'uuid';

import {
  DIFFICULTIES,
  SORT_FIELDS,
  SORT_ORDERS,
  TOP_INGREDIENTS_LIMIT,
} from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { readRecipes, writeRecipes } from '../utils/fileStore.js';

/** Finds a recipe's position in the collection or throws a 404. */
const findIndexOrThrow = (recipes, id) => {
  const index = recipes.findIndex((recipe) => recipe.id === id);
  if (index === -1) {
    throw ApiError.notFound(`Recipe with id '${id}' not found`);
  }
  return index;
};

const applyDifficultyFilter = (recipes, difficulty) => {
  if (!difficulty) return recipes;

  if (!DIFFICULTIES.includes(difficulty)) {
    throw ApiError.badRequest(`difficulty must be one of: ${DIFFICULTIES.join(', ')}`);
  }
  return recipes.filter((recipe) => recipe.difficulty === difficulty);
};

const applyMaxCookingTimeFilter = (recipes, maxCookingTime) => {
  if (maxCookingTime === undefined) return recipes;

  const limit = Number(maxCookingTime);
  if (!Number.isFinite(limit) || limit <= 0) {
    throw ApiError.badRequest('maxCookingTime must be a positive number');
  }
  return recipes.filter((recipe) => recipe.cookingTime <= limit);
};

const applySearch = (recipes, search) => {
  if (!search) return recipes;

  const term = String(search).toLowerCase().trim();
  if (!term) return recipes;

  return recipes.filter(
    (recipe) =>
      recipe.title.toLowerCase().includes(term) ||
      recipe.description.toLowerCase().includes(term)
  );
};

const applySort = (recipes, sortBy = 'createdAt', order = 'desc') => {
  if (!SORT_FIELDS.includes(sortBy)) {
    throw ApiError.badRequest(`sortBy must be one of: ${SORT_FIELDS.join(', ')}`);
  }
  if (!SORT_ORDERS.includes(order)) {
    throw ApiError.badRequest(`order must be one of: ${SORT_ORDERS.join(', ')}`);
  }

  const direction = order === 'asc' ? 1 : -1;

  // Sorting a copy keeps the caller's array untouched.
  return [...recipes].sort((a, b) => {
    const left = sortBy === 'createdAt' ? new Date(a.createdAt).getTime() : a[sortBy] ?? 0;
    const right = sortBy === 'createdAt' ? new Date(b.createdAt).getTime() : b[sortBy] ?? 0;

    if (left < right) return -1 * direction;
    if (left > right) return 1 * direction;
    return 0;
  });
};

/**
 * Returns all recipes, optionally filtered, searched and sorted.
 * Supported query keys: difficulty, maxCookingTime, search, sortBy, order.
 */
export const getAllRecipes = async (query = {}) => {
  const { difficulty, maxCookingTime, search, sortBy, order } = query;

  let recipes = await readRecipes();
  recipes = applyDifficultyFilter(recipes, difficulty);
  recipes = applyMaxCookingTimeFilter(recipes, maxCookingTime);
  recipes = applySearch(recipes, search);
  recipes = applySort(recipes, sortBy ?? 'createdAt', order ?? 'desc');

  return recipes;
};

export const getRecipeById = async (id) => {
  const recipes = await readRecipes();
  return recipes[findIndexOrThrow(recipes, id)];
};

/** Creates a recipe, assigning the server-owned id, rating default and timestamp. */
export const createRecipe = async (data) => {
  const recipes = await readRecipes();

  const recipe = {
    id: uuidv4(),
    ...data,
    rating: data.rating ?? 0,
    createdAt: new Date().toISOString(),
  };

  recipes.push(recipe);
  await writeRecipes(recipes);

  return recipe;
};

/**
 * Replaces a recipe with the validated payload. `id` and `createdAt` belong to
 * the server and always survive the update; `rating` is preserved when the
 * payload omits it.
 */
export const updateRecipe = async (id, data) => {
  const recipes = await readRecipes();
  const index = findIndexOrThrow(recipes, id);
  const existing = recipes[index];

  const updated = {
    ...existing,
    ...data,
    id: existing.id,
    rating: data.rating ?? existing.rating ?? 0,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  recipes[index] = updated;
  await writeRecipes(recipes);

  return updated;
};

/** Updates only a recipe's rating (PATCH /:id/rating). */
export const updateRating = async (id, rating) => {
  const recipes = await readRecipes();
  const index = findIndexOrThrow(recipes, id);

  const updated = {
    ...recipes[index],
    rating,
    updatedAt: new Date().toISOString(),
  };

  recipes[index] = updated;
  await writeRecipes(recipes);

  return updated;
};

export const deleteRecipe = async (id) => {
  const recipes = await readRecipes();
  const index = findIndexOrThrow(recipes, id);

  recipes.splice(index, 1);
  await writeRecipes(recipes);
};

/** Aggregate statistics across the whole collection. */
export const getStats = async () => {
  const recipes = await readRecipes();
  const total = recipes.length;

  // Guard the empty collection so the averages are 0 rather than NaN.
  if (total === 0) {
    return {
      totalRecipes: 0,
      averageCookingTime: 0,
      averageRating: 0,
      recipesByDifficulty: Object.fromEntries(DIFFICULTIES.map((level) => [level, 0])),
      mostCommonIngredients: [],
    };
  }

  const totalCookingTime = recipes.reduce((sum, recipe) => sum + recipe.cookingTime, 0);
  const totalRating = recipes.reduce((sum, recipe) => sum + (recipe.rating ?? 0), 0);

  const recipesByDifficulty = Object.fromEntries(DIFFICULTIES.map((level) => [level, 0]));
  for (const recipe of recipes) {
    if (recipe.difficulty in recipesByDifficulty) {
      recipesByDifficulty[recipe.difficulty] += 1;
    }
  }

  // Ingredients are normalised so "Salt" and "salt " count as the same thing.
  const ingredientCounts = new Map();
  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients ?? []) {
      const key = String(ingredient).toLowerCase().trim();
      if (!key) continue;
      ingredientCounts.set(key, (ingredientCounts.get(key) ?? 0) + 1);
    }
  }

  const mostCommonIngredients = [...ingredientCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, TOP_INGREDIENTS_LIMIT)
    .map(([ingredient, count]) => ({ ingredient, count }));

  return {
    totalRecipes: total,
    averageCookingTime: Math.round((totalCookingTime / total) * 10) / 10,
    averageRating: Math.round((totalRating / total) * 10) / 10,
    recipesByDifficulty,
    mostCommonIngredients,
  };
};
