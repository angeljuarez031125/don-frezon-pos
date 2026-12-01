const app = require('./app');
const env = require('./config/env');
const { testConnection } = require('./config/database');
const logger = require('./utils/logger');

async function startServer() {
  try {
    // Test database connection
    await testConnection();

    // Start HTTP server
    app.listen(env.port, () => {
      logger.info(`🍓 Don Frezón API running on port ${env.port}`);
      logger.info(`   Environment: ${env.nodeEnv}`);
      logger.info(`   CORS origin: ${env.corsOrigin}`);
    });
  } catch (error) {
    logger.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
}

// Handle unhandled rejections
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error.message);
  process.exit(1);
});

startServer();
