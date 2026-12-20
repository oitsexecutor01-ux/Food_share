import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import foodRoutes from './routes/foodRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import receiverNeedRoutes from './routes/receiverNeedRoutes.js';
import {
  getAnalyticsData,
  getDashboardStats,
  getDonationHistory,
} from './controllers/userController.js';
import {protect } from './middleware/authMiddleware.js';
import {
  errorHandler,
  notFound,
  sanitizeRequest,
  securityHeaders,
} from './middleware/errorMiddleware.js';
import {startExpiryScheduler } from './utils/expiryMonitor.js';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const defaultAllowedOrigins = [
  'http://localhost:5173',
  'https://food-share-tau-three.vercel.app',
];

const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([...defaultAllowedOrigins, ...configuredOrigins])
);

const isLocalOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

const isVercelOrigin = (origin) =>
  /^https:\/\/food-share(-[a-z0-9-]+)?\.vercel\.app$/i.test(origin);

// Security headers & CORS configuration
app.use(securityHeaders);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      if (
        allowedOrigins.includes(normalized) ||
        isLocalOrigin(normalized) ||
        isVercelOrigin(normalized)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS origin denied: ${origin}`));
    },
    credentials: true,
  })
);

// Body parsers & request sanitization
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(sanitizeRequest);

// Health check endpoints (/health for Render, /api/health for API clients)
const healthResponse = (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    message: 'FoodShare API is running.',
    timestamp: new Date().toISOString(),
  });
};

app.get('/health', healthResponse);
app.get('/api/health', healthResponse);

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/foods', foodRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/receiver-needs', receiverNeedRoutes);
app.get('/api/dashboard/stats', protect, getDashboardStats);
app.get('/api/dashboard/history', protect, getDonationHistory);
app.get('/api/dashboard/analytics', protect, getAnalyticsData);

// Centralized 404 & error handling
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    startExpiryScheduler();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  });
}

export default app;
