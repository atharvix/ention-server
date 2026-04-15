const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');
const swaggerSpec = require('./config/swagger');
const { requestLogger } = require('./common/middleware/logger.middleware');
const { errorHandler, notFoundHandler } = require('./common/middleware/error.middleware');
const { apiLimiter } = require('./common/middleware/rateLimiter.middleware');
const routes = require('./routes');
const path = require('path');

const app = express();

// Basic security and parsing
app.use(helmet());
app.use(cors({
  origin: config.cors.origins,
  credentials: true
}));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser(config.security.cookieSecret));

// Static files (uploads)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Logging
app.use(requestLogger);

// Rate Limiting
app.use('/api/', apiLimiter);

// Swagger Documentation
if (config.swagger.enabled) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', environment: config.app.env, timestamp: new Date() });
});

// API Routes
app.use('/api/v1', routes);

// Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
