import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import auth from './routes/auth.js';
import projects from './routes/projects.js';
import operations from './routes/operations.js';
import { authenticate, errorHandler } from './middleware/index.js';

const app = express();
app.use(helmet(), cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }), express.json({ limit: '100kb' }));
app.use('/api/auth', auth);
app.use('/api/projects', authenticate, projects);
app.use('/api', authenticate, operations);
app.use(errorHandler);
export default app;
