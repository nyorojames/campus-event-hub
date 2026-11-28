// Load environment variables from server/.env before reading process.env
import 'dotenv/config';
import express from 'express';
import sessionMiddleware from './middleware/session.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import accessRoutes from './routes/accessRoutes.js';
import { me } from './controllers/authController.js';

const app = express();
const port = process.env.PORT || 3000;

// Core middleware
app.use(express.json());
app.use(sessionMiddleware);

// API routes
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.get('/api/me', me);
app.use('/api', accessRoutes);

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
