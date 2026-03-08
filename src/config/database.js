const { Pool } = require('pg');
require('dotenv').config();

// Development Database Pool
const devPool = new Pool({
  host: process.env.DEV_DB_HOST,
  port: process.env.DEV_DB_PORT,
  database: process.env.DEV_DB_NAME,
  user: process.env.DEV_DB_USER,
  password: process.env.DEV_DB_PASSWORD,
  max: 20,
  idleTimeoutMillis: 60000,
  connectionTimeoutMillis: 60000,
  statement_timeout: 300000, // 5 minutes for complex schema queries
  query_timeout: 300000,
  // DEV database is local - no SSL needed
  ssl: false,
});

// UAT Database Pool (AWS RDS)
const uatPool = new Pool({
  host: process.env.UAT_DB_HOST,
  port: process.env.UAT_DB_PORT,
  database: process.env.UAT_DB_NAME,
  user: process.env.UAT_DB_USER,
  password: process.env.UAT_DB_PASSWORD,
  max: 20,
  idleTimeoutMillis: 60000,
  connectionTimeoutMillis: 90000, // 90 seconds for remote RDS
  statement_timeout: 300000, // 5 minutes for complex schema queries
  query_timeout: 300000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
  // UAT is AWS RDS - SSL required but don't verify certificate
  ssl: { rejectUnauthorized: false },
});

// Test connections
devPool.on('connect', () => {
  console.log('✅ Connected to Development Database');
});

devPool.on('error', (err) => {
  console.error('❌ Development Database connection error:', err);
});

uatPool.on('connect', () => {
  console.log('✅ Connected to UAT Database');
});

uatPool.on('error', (err) => {
  console.error('❌ UAT Database connection error:', err);
});

module.exports = {
  devPool,
  uatPool,
};
