// Load environment variables from server/.env before reading process.env
import 'dotenv/config';
import express from 'express';
import sessionMiddleware from './middleware/session.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';

const app = express();
const port = process.env.PORT || 3000;

// Core middleware
app.use(express.json());
app.use(sessionMiddleware);

// API route modules
app.use('/api', healthRoutes);
app.use('/api', authRoutes);

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
