# Recipes API — Step 1

A RESTful Recipe CRUD API built with Express.js. Recipes are persisted to a JSON
file (no database this step). The project is organised along MVC / separation-of-concerns
lines: routes → controller → service → file store.

## Getting started

```bash
npm install
cp .env.example .env      # optional; PORT defaults to 3000
npm run dev               # nodemon, restarts on change
npm start                 # plain node
```

The server prints the URL it is listening on. Health check: `GET /health`.

## Project structure

```
data/recipes.json                 persisted recipe collection (seeded with 5 recipes)
src/
  server.js                       entry point — loads env, starts the listener
  app.js                          express app assembly, middleware order
  config/constants.js             validation bounds, allowed difficulties & sort fields
  routes/recipe.routes.js         URL → middleware → controller mapping
  controllers/recipe.controller.js  HTTP in / HTTP out only
  services/recipe.service.js      business logic: filter, search, sort, stats, CRUD
  middleware/
    validateRecipe.js             body validation for POST / PUT / PATCH rating
    errorHandler.js               malformed-JSON catcher + global error formatter
    notFoundHandler.js            404 for unmatched routes
    rateLimiter.js                100 requests / 15 min per IP
  utils/
    ApiError.js                   Error carrying an HTTP status code
    asyncHandler.js               forwards async rejections to the error handler
    fileStore.js                  read/write data/recipes.json with error handling
```

The controller never touches the file system; the service never touches `req`/`res`.

## Data model

```json
{
  "id": "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  "title": "Classic Spaghetti Aglio e Olio",
  "description": "A fast Italian pasta dish built on garlic, olive oil and chilli flakes.",
  "ingredients": ["spaghetti", "olive oil", "garlic"],
  "instructions": ["Boil the pasta.", "Fry the garlic.", "Combine."],
  "cookingTime": 20,
  "servings": 2,
  "difficulty": "easy",
  "rating": 4.5,
  "createdAt": "2025-01-05T09:15:00.000Z"
}
```

`id`, `createdAt` and `updatedAt` are owned by the server. They are ignored if sent
in a request body, so a client cannot overwrite them.

## Endpoints

| Method | Path | Description | Success |
|---|---|---|---|
| GET | `/api/recipes` | List recipes; supports filtering, search and sorting | 200 |
| GET | `/api/recipes/stats` | Aggregate statistics | 200 |
| GET | `/api/recipes/:id` | Single recipe | 200 |
| POST | `/api/recipes` | Create a recipe | 201 |
| PUT | `/api/recipes/:id` | Replace a recipe (all fields required) | 200 |
| PATCH | `/api/recipes/:id/rating` | Update only the rating | 200 |
| DELETE | `/api/recipes/:id` | Delete a recipe | 204 (no body) |
| GET | `/health` | Liveness check | 200 |

> Note: `/api/recipes/stats` is registered before `/api/recipes/:id` so the literal
> word `stats` is not matched as an id.

### Query parameters for `GET /api/recipes`

| Parameter | Values | Description |
|---|---|---|
| `difficulty` | `easy` \| `medium` \| `hard` | Exact match filter |
| `maxCookingTime` | positive number | Keeps recipes at or under this many minutes |
| `search` | any text | Case-insensitive match on title **or** description |
| `sortBy` | `createdAt` \| `rating` \| `cookingTime` | Defaults to `createdAt` |
| `order` | `asc` \| `desc` | Defaults to `desc` |

Invalid values return `400` rather than being silently ignored.

```
GET /api/recipes?difficulty=easy&maxCookingTime=30
GET /api/recipes?search=pasta&sortBy=rating&order=desc
```

## Validation rules

| Field | Rule |
|---|---|
| `title` | required, string, 3–100 characters |
| `description` | required, string, 10–500 characters |
| `ingredients` | required, array of at least 1 non-empty string |
| `instructions` | required, array of at least 1 non-empty string |
| `cookingTime` | required, positive number |
| `servings` | required, positive integer |
| `difficulty` | required, one of `easy`, `medium`, `hard` |
| `rating` | optional, number 0–5 (defaults to `0` on create) |

All violations are reported together in one response, so a single request tells you
everything that needs fixing.

## Responses

Success:

```json
{
  "success": true,
  "count": 5,
  "data": [ /* ... */ ]
}
```

Error — every failure, including unknown routes and rate limiting, uses this shape:

```json
{
  "error": true,
  "message": "Validation failed: title is required; servings must be a positive integer",
  "statusCode": 400
}
```

Status codes in use: `200`, `201`, `204`, `400` (validation / malformed JSON /
bad query parameter), `404` (unknown recipe or route), `429` (rate limit),
`500` (unexpected or file-system failure).

## Statistics

`GET /api/recipes/stats`

```json
{
  "success": true,
  "data": {
    "totalRecipes": 5,
    "averageCookingTime": 60,
    "averageRating": 4.6,
    "recipesByDifficulty": { "easy": 2, "medium": 2, "hard": 1 },
    "mostCommonIngredients": [
      { "ingredient": "salt", "count": 5 },
      { "ingredient": "garlic", "count": 4 }
    ]
  }
}
```

Ingredient names are lowercased and trimmed before counting, so `Salt` and `salt `
are treated as the same ingredient.

## Middleware

- **morgan** — logs every request with an ISO timestamp:
  `[2026-07-26T19:19:14.753Z] GET /api/recipes 200 3527 - 6.986 ms`
- **express.json()** followed by a syntax-error catcher, so a malformed body returns
  JSON (`400 Malformed JSON in request body`) instead of Express' default HTML page.
- **express-rate-limit** — 100 requests per IP per 15 minutes on `/api`.
- **Validation** — runs before the controller; the controller only ever sees a clean,
  whitelisted `req.validatedBody`.
- **Error handler** — the single place errors become responses. Unexpected errors are
  logged in full server-side but reported to the client as a generic `500`.

## Manual testing

Useful requests for Postman (or curl). Replace `<id>` with a real recipe id.

```bash
# reads
curl localhost:3000/api/recipes
curl "localhost:3000/api/recipes?difficulty=easy&maxCookingTime=30"
curl "localhost:3000/api/recipes?search=pasta&sortBy=rating&order=desc"
curl localhost:3000/api/recipes/stats
curl localhost:3000/api/recipes/<id>

# create
curl -X POST localhost:3000/api/recipes -H 'Content-Type: application/json' \
  -d '{"title":"Pancakes","description":"Fluffy breakfast pancakes from scratch.","ingredients":["flour","eggs","milk"],"instructions":["Mix","Fry"],"cookingTime":15,"servings":2,"difficulty":"easy"}'

# update / rate / delete
curl -X PUT localhost:3000/api/recipes/<id> -H 'Content-Type: application/json' -d '{ ...all fields... }'
curl -X PATCH localhost:3000/api/recipes/<id>/rating -H 'Content-Type: application/json' -d '{"rating":4.7}'
curl -i -X DELETE localhost:3000/api/recipes/<id>

# error cases
curl -X POST localhost:3000/api/recipes -H 'Content-Type: application/json' -d '{"title":"ab"}'
curl -X POST localhost:3000/api/recipes -H 'Content-Type: application/json' -d '{bad json'
curl localhost:3000/api/recipes/does-not-exist
curl "localhost:3000/api/recipes?difficulty=extreme"
```
