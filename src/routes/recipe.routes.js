import { Router } from 'express';

import {
  getAllRecipes,
  getStats,
  getRecipeById,
  createRecipe,
  updateRecipe,
  updateRating,
  deleteRecipe,
} from '../controllers/recipe.controller.js';
import { validateRecipe, validateRating } from '../middleware/validateRecipe.js';

const router = Router();

// '/stats' must be declared before '/:id', otherwise Express matches the
// literal word "stats" as an id and the request 404s.
router.get('/stats', getStats);

router.route('/').get(getAllRecipes).post(validateRecipe, createRecipe);

router
  .route('/:id')
  .get(getRecipeById)
  .put(validateRecipe, updateRecipe)
  .delete(deleteRecipe);

router.patch('/:id/rating', validateRating, updateRating);

export default router;
