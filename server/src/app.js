import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import { errorHandler } from './middleware/error.js';
import authRoutes from './modules/auth/routes.js';
import itemsRoutes from './modules/items/routes.js';
import loansRoutes from './modules/loans/routes.js';
import reviewsRoutes from './modules/reviews/routes.js';
import usersRoutes from './modules/users/routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set('trust proxy', 1);
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api', authRoutes);
app.use('/api', itemsRoutes);
app.use('/api', loansRoutes);
app.use('/api', reviewsRoutes);
app.use('/api', usersRoutes);

// Serve built React frontend in production if present (simplifies single-service deploy)
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use(errorHandler);

export default app;
