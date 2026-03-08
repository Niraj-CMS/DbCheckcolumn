const { Pool } = require('pg');
require('dotenv').config();

function parsePostgresUrl(connectionString) {
  if (!connectionString) {
    return null;
  }

  try {
    const parsed = new URL(connectionString);
    const schema = parsed.searchParams.get('schema') || undefined;

    return {
      host: parsed.hostname,
      port: Number(parsed.port || 5432),
      database: parsed.pathname.replace(/^\//, ''),
      user: decodeURIComponent(parsed.username || ''),
      password: decodeURIComponent(parsed.password || ''),
      schema,
    };
  } catch (error) {
    console.warn('Invalid postgres connection URL:', error.message);
    return null;
  }
}

const devUrlConfig = parsePostgresUrl(process.env.DEV_DATABASE_URL || process.env.DATABASE_URL);
const uatUrlConfig = parsePostgresUrl(process.env.UAT_DATABASE_URL);

const devConfig = {
  // URL-based config takes precedence when provided.
  host: devUrlConfig?.host || process.env.DEV_DB_HOST,
  port: Number(devUrlConfig?.port || process.env.DEV_DB_PORT || 5432),
  database: devUrlConfig?.database || process.env.DEV_DB_NAME,
  user: devUrlConfig?.user || process.env.DEV_DB_USER,
  password: devUrlConfig?.password || process.env.DEV_DB_PASSWORD,
};

const uatConfig = {
  // URL-based config takes precedence when provided.
  host: uatUrlConfig?.host || process.env.UAT_DB_HOST,
  port: Number(uatUrlConfig?.port || process.env.UAT_DB_PORT || 5432),
  database: uatUrlConfig?.database || process.env.UAT_DB_NAME,
  user: uatUrlConfig?.user || process.env.UAT_DB_USER,
  password: uatUrlConfig?.password || process.env.UAT_DB_PASSWORD,
};

// If schema is provided in URL, use it only when explicit schema env var is missing.
if (!process.env.DEV_DB_SCHEMA && devUrlConfig?.schema) {
  process.env.DEV_DB_SCHEMA = devUrlConfig.schema;
}

if (!process.env.UAT_DB_SCHEMA && uatUrlConfig?.schema) {
  process.env.UAT_DB_SCHEMA = uatUrlConfig.schema;
}

// Development Database Pool
const devPool = new Pool({
  host: devConfig.host,
  port: devConfig.port,
  database: devConfig.database,
  user: devConfig.user,
  password: devConfig.password,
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
  host: uatConfig.host,
  port: uatConfig.port,
  database: uatConfig.database,
  user: uatConfig.user,
  password: uatConfig.password,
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
