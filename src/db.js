const { Pool } = require('pg');
const dotenv = require('dotenv');
const Logger = require('./utils/Logger');

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not configured');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const logger = new Logger(false, false);

pool.on('error', (err) => {
  logger.error('Unexpected Postgres error', err);
});

module.exports = pool;
