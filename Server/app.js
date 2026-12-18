const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const mongoose = require('mongoose');

const { notFound, errorHandler } = require('./middleware/error.middleware');
const { sanitizeBody } = require('./middleware/sanitize.middleware');
const { writeLimiter } = require('./middleware/rateLimit.middleware');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const projectRoutes = require('./routes/project.routes');
const taskRoutes = require('./routes/task.routes');
const bugRoutes = require('./routes/bug.routes');
const reviewRoutes = require('./routes/review.routes');
const releaseRoutes = require('./routes/release.routes');
const commentRoutes = require('./routes/comment.routes');
const activityLogRoutes = require('./routes/activityLog.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const notificationRoutes = require('./routes/notification.routes');

const app = express();
const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = new Set(
  (configuredOrigins.length > 0
    ? configuredOrigins
    : process.env.NODE_ENV === 'production'
      ? []
      : ['http://localhost:5173']
  ).map((origin) => {
    let parsedOrigin;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error(`Invalid CLIENT_URL origin: ${origin}`);
    }

    if (!['http:', 'https:'].includes(parsedOrigin.protocol)) {
      throw new Error(`CLIENT_URL must use HTTP or HTTPS: ${origin}`);
    }
    return parsedOrigin.origin;
  })
);

morgan.token('safe-url', (req) => req.originalUrl.split('?')[0]);
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      const error = new Error('Origin is not allowed by CORS');
      error.statusCode = 403;
      return callback(error);
    },
    credentials: true,
    exposedHeaders: ['X-Total-Count']
  })
);
app.use(express.json({ limit: '10kb' }));
app.use(sanitizeBody);
app.use(cookieParser());
app.use(
  morgan(
    process.env.NODE_ENV === 'production'
      ? ':method :safe-url :status :res[content-length] - :response-time ms'
      : 'dev'
  )
);

app.get('/api/health', (req, res) => {
  const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'DevTrack API',
    database,
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', writeLimiter, taskRoutes);
app.use('/api/bugs', writeLimiter, bugRoutes);
app.use('/api/reviews', writeLimiter, reviewRoutes);
app.use('/api/releases', releaseRoutes);
app.use('/api/comments', writeLimiter, commentRoutes);
app.use('/api/activity-logs', activityLogRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;