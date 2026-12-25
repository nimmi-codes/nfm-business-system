import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import customerRoutes from './routes/customers.js';
import jobRoutes from './routes/jobs.js';
import moneyRoutes from './routes/money.js';
import staffRoutes from './routes/staff.js';
import userRoutes from './routes/users.js';
import { requireLogin, requireManager, requireOwner } from './middleware/auth.js';
import { HttpError } from './lib/validate.js';

const ALLOWED_ORIGINS = ['http://localhost:5173'];

export function createApp() {
  const app = express();
  app.use(cors({ origin: ALLOWED_ORIGINS }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes);

  // Every business route checks the role here, on every request.
  app.use('/api/customers', requireLogin, requireManager, customerRoutes);
  app.use('/api/jobs', requireLogin, requireManager, jobRoutes);
  app.use('/api/money', requireLogin, requireManager, moneyRoutes);
  app.use('/api/staff', requireLogin, requireManager, staffRoutes);
  app.use('/api/users', requireLogin, requireOwner, userRoutes);

  app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

  app.use((err, req, res, next) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ message: err.message, errors: err.errors });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ message: 'The data sent could not be read' });
    }
    console.error(err);
    res.status(500).json({ message: 'Something went wrong on the server. Please try again.' });
  });

  return app;
}
