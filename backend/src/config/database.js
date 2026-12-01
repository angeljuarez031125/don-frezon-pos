const mysql = require('mysql2/promise');
const env = require('./env');
const logger = require('../utils/logger');

/**
 * MySQL connection pool with promise support.
 * Uses connection pooling for efficient resource management.
 */
const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  database: env.db.name,
  user: env.db.user,
  password: env.db.password,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  // Timezone for TIMESTAMP columns
  timezone: '+00:00',
  // Return dates as strings to avoid timezone issues
  dateStrings: true,
  ...(env.db.ssl ? { ssl: { rejectUnauthorized: env.db.sslRejectUnauthorized } } : {}),
});

/**
 * Test database connection on startup.
 * @returns {Promise<boolean>}
 */
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    logger.info('✅ Database connection established successfully');
    connection.release();
    return true;
  } catch (error) {
    logger.error('❌ Database connection failed:', error.message);
    throw error;
  }
}

module.exports = { pool, testConnection };
