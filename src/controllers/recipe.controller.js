import * as recipeService from '../services/recipe.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Controllers only translate between HTTP and the service layer: read the
 * request, call one service function, send the response with the right status
 * code. All business logic lives in recipe.service.js.
 */

/** GET /api/recipes */
export const getAllRecipes = asyncHandler(async (req, res) => {
  const recipes = await recipeService.getAllRecipes(req.query);

  res.status(200).json({
    success: true,
    count: recipes.length,
    data: recipes,
  });
});

/** GET /api/recipes/stats */
export const getStats = asyncHandler(async (req, res) => {
  const stats = await recipeService.getStats();

  res.status(200).json({
    success: true,
    data: stats,
  });
});

/** GET /api/recipes/:id */
export const getRecipeById = asyncHandler(async (req, res) => {
  const recipe = await recipeService.getRecipeById(req.params.id);

  res.status(200).json({
    success: true,
    data: recipe,
  });
});

/** POST /api/recipes */
export const createRecipe = asyncHandler(async (req, res) => {
  const recipe = await recipeService.createRecipe(req.validatedBody);

  res.status(201).json({
    success: true,
    message: 'Recipe created successfully',
    data: recipe,
  });
});

/** PUT /api/recipes/:id */
export const updateRecipe = asyncHandler(async (req, res) => {
  const recipe = await recipeService.updateRecipe(req.params.id, req.validatedBody);

  res.status(200).json({
    success: true,
    message: 'Recipe updated successfully',
    data: recipe,
  });
});

/** PATCH /api/recipes/:id/rating */
export const updateRating = asyncHandler(async (req, res) => {
  const recipe = await recipeService.updateRating(req.params.id, req.validatedBody.rating);

  res.status(200).json({
    success: true,
    message: 'Recipe rating updated successfully',
    data: recipe,
  });
});

/** DELETE /api/recipes/:id */
export const deleteRecipe = asyncHandler(async (req, res) => {
  await recipeService.deleteRecipe(req.params.id);

  res.status(204).send();
});
