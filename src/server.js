const app = require('./app');
const config = require('./config');
const logger = require('./config/logger');
const prisma = require('./config/database');

const startServer = async () => {
  try {
    // Check DB connection
    await prisma.$connect();
    logger.info('Connected to PostgreSQL Database');

    // Start server
    const server = app.listen(config.app.port, () => {
      logger.info(`Server running in ${config.app.env} mode on port ${config.app.port}`);
      if (config.swagger.enabled) {
        logger.info(`API Documentation available at http://localhost:${config.app.port}/api-docs`);
      }
    });

    // Graceful shutdown
    const gracefulShutdown = async () => {
      logger.info('Shutting down server gracefully...');
      server.close(async () => {
        logger.info('HTTP server closed.');
        await prisma.$disconnect();
        process.exit(0);
      });
    };

    process.on('SIGTERM', gracefulShutdown);
    process.on('SIGINT', gracefulShutdown);

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
