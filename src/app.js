import express from 'express';
import morgan from 'morgan';

import recipeRoutes from './routes/recipe.routes.js';
import { errorHandler, jsonSyntaxErrorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { apiLimiter } from './middleware/rateLimiter.js';

const app = express();

// --- Logging -------------------------------------------------------------
// A custom token gives every request line an ISO timestamp.
morgan.token('timestamp', () => new Date().toISOString());
app.use(morgan('[:timestamp] :method :url :status :res[content-length] - :response-time ms'));

// --- Body parsing --------------------------------------------------------
app.use(express.json());
// Registered immediately after the parser so unparseable JSON becomes our 400.
app.use(jsonSyntaxErrorHandler);

// --- Rate limiting -------------------------------------------------------
app.use('/api', apiLimiter);

// --- Routes --------------------------------------------------------------
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/recipes', recipeRoutes);

// --- Error handling (must stay last) -------------------------------------
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
