const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { registerEventHandlers } = require('./events/handlers');

function createApp() {
  const app = express();
  registerEventHandlers();

  app.use(helmet());
  app.use(cors({ origin: env.clientUrl.split(','), credentials: false }));
  app.use(express.json({ limit: '100kb' }));
  if (env.nodeEnv !== 'test') app.use(morgan('dev'));

  // Brute-force protection on auth endpoints
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.nodeEnv === 'test' ? 10000 : 50,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many attempts, try again later' },
  });

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authLimiter, require('./routes/auth'));
  app.use('/api/tickets', require('./routes/tickets'));
  app.use('/api/admin', require('./routes/admin'));
  app.use('/api/notifications', require('./routes/notifications'));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
