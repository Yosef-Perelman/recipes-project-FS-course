import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ApiError } from './ApiError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Resolved from this file's location rather than process.cwd(), so the server
 * finds its data file no matter which directory it was started from.
 */
const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'recipes.json');

/**
 * Reads every recipe from disk.
 *
 * A missing file is not an error: it is created as an empty collection the
 * first time it is needed. Corrupt JSON, on the other hand, is a real problem
 * and is surfaced as a 500 rather than silently discarding the user's data.
 */
export const readRecipes = async () => {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      throw ApiError.internal('Recipe data file is corrupted: expected an array');
    }
    return parsed;
  } catch (error) {
    if (error.code === 'ENOENT') {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(DATA_FILE, '[]', 'utf-8');
      return [];
    }
    if (error instanceof SyntaxError) {
      throw ApiError.internal('Recipe data file contains invalid JSON');
    }
    if (error instanceof ApiError) throw error;

    throw ApiError.internal(`Failed to read recipe data: ${error.message}`);
  }
};

/** Persists the full recipe collection back to disk. */
export const writeRecipes = async (recipes) => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(recipes, null, 2), 'utf-8');
  } catch (error) {
    throw ApiError.internal(`Failed to save recipe data: ${error.message}`);
  }
};
