#!/usr/bin/env node

/**
 * Database Connection Test
 * Verifies connections to both DEV and UAT databases
 */

require('dotenv').config();
const { Pool } = require('pg');

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

console.log(`\n${colors.cyan}${colors.bold}Database Connection Test${colors.reset}`);
console.log(`${colors.cyan}${'='.repeat(60)}${colors.reset}\n`);

// Test DEV database
async function testDevDatabase() {
  const pool = new Pool({
    host: process.env.DEV_DB_HOST,
    port: process.env.DEV_DB_PORT,
    database: process.env.DEV_DB_NAME,
    user: process.env.DEV_DB_USER,
    password: process.env.DEV_DB_PASSWORD,
    connectionTimeoutMillis: 5000,
  });

  try {
    console.log(`${colors.yellow}Testing DEV Database Connection...${colors.reset}`);
    console.log(`  Host: ${process.env.DEV_DB_HOST}:${process.env.DEV_DB_PORT}`);
    console.log(`  Database: ${process.env.DEV_DB_NAME}`);
    console.log(`  User: ${process.env.DEV_DB_USER}\n`);

    const result = await pool.query('SELECT NOW(), version()');
    const tableCount = await pool.query(`
      SELECT COUNT(*) 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    `);

    console.log(`${colors.green}✓ DEV Database Connected Successfully!${colors.reset}`);
    console.log(`  Server Time: ${result.rows[0].now}`);
    console.log(`  PostgreSQL Version: ${result.rows[0].version.split(',')[0]}`);
    console.log(`  Tables Found: ${tableCount.rows[0].count}\n`);

    await pool.end();
    return true;
  } catch (error) {
    console.log(`${colors.red}✗ DEV Database Connection Failed!${colors.reset}`);
    console.log(`  Error: ${error.message}\n`);
    await pool.end();
    return false;
  }
}

// Test UAT database
async function testUatDatabase() {
  const pool = new Pool({
    host: process.env.UAT_DB_HOST,
    port: process.env.UAT_DB_PORT,
    database: process.env.UAT_DB_NAME,
    user: process.env.UAT_DB_USER,
    password: process.env.UAT_DB_PASSWORD,
    connectionTimeoutMillis: 10000, // Longer timeout for remote connection
    ssl: process.env.UAT_DB_HOST.includes('rds.amazonaws.com') ? { rejectUnauthorized: false } : false,
  });

  try {
    console.log(`${colors.yellow}Testing UAT Database Connection...${colors.reset}`);
    console.log(`  Host: ${process.env.UAT_DB_HOST}:${process.env.UAT_DB_PORT}`);
    console.log(`  Database: ${process.env.UAT_DB_NAME}`);
    console.log(`  User: ${process.env.UAT_DB_USER}`);
    console.log(`  SSL: ${process.env.UAT_DB_HOST.includes('rds.amazonaws.com') ? 'Enabled' : 'Disabled'}\n`);

    const result = await pool.query('SELECT NOW(), version()');
    const tableCount = await pool.query(`
      SELECT COUNT(*) 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    `);

    console.log(`${colors.green}✓ UAT Database Connected Successfully!${colors.reset}`);
    console.log(`  Server Time: ${result.rows[0].now}`);
    console.log(`  PostgreSQL Version: ${result.rows[0].version.split(',')[0]}`);
    console.log(`  Tables Found: ${tableCount.rows[0].count}\n`);

    await pool.end();
    return true;
  } catch (error) {
    console.log(`${colors.red}✗ UAT Database Connection Failed!${colors.reset}`);
    console.log(`  Error: ${error.message}\n`);
    
    if (error.message.includes('timeout')) {
      console.log(`${colors.yellow}  Troubleshooting Tips:${colors.reset}`);
      console.log(`    1. Check if the RDS instance is publicly accessible`);
      console.log(`    2. Verify security group allows inbound traffic on port 5432`);
      console.log(`    3. Check VPC settings and route tables`);
      console.log(`    4. Verify database credentials in .env file\n`);
    }
    
    await pool.end();
    return false;
  }
}

// Get list of tables from a database
async function getTableList(pool, dbName) {
  try {
    const result = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name
      LIMIT 10
    `);
    return result.rows.map(row => row.table_name);
  } catch (error) {
    return [];
  }
}

// Compare available tables
async function compareTables() {
  console.log(`${colors.cyan}${'─'.repeat(60)}${colors.reset}`);
  console.log(`${colors.yellow}Comparing Available Tables...${colors.reset}\n`);

  const devPool = new Pool({
    host: process.env.DEV_DB_HOST,
    port: process.env.DEV_DB_PORT,
    database: process.env.DEV_DB_NAME,
    user: process.env.DEV_DB_USER,
    password: process.env.DEV_DB_PASSWORD,
  });

  const uatPool = new Pool({
    host: process.env.UAT_DB_HOST,
    port: process.env.UAT_DB_PORT,
    database: process.env.UAT_DB_NAME,
    user: process.env.UAT_DB_USER,
    password: process.env.UAT_DB_PASSWORD,
    ssl: process.env.UAT_DB_HOST.includes('rds.amazonaws.com') ? { rejectUnauthorized: false } : false,
  });

  try {
    const [devTables, uatTables] = await Promise.all([
      getTableList(devPool, 'DEV'),
      getTableList(uatPool, 'UAT')
    ]);

    if (devTables.length > 0) {
      console.log(`${colors.green}DEV Tables (first 10):${colors.reset}`);
      devTables.forEach(table => console.log(`  • ${table}`));
      console.log('');
    }

    if (uatTables.length > 0) {
      console.log(`${colors.green}UAT Tables (first 10):${colors.reset}`);
      uatTables.forEach(table => console.log(`  • ${table}`));
      console.log('');
    }

    // Find common tables
    const commonTables = devTables.filter(table => uatTables.includes(table));
    if (commonTables.length > 0) {
      console.log(`${colors.cyan}Common Tables (${commonTables.length}):${colors.reset}`);
      commonTables.forEach(table => console.log(`  • ${table}`));
      console.log('');
    }

    await devPool.end();
    await uatPool.end();
  } catch (error) {
    console.log(`${colors.red}Error comparing tables: ${error.message}${colors.reset}\n`);
    await devPool.end();
    await uatPool.end();
  }
}

// Main execution
async function main() {
  const devSuccess = await testDevDatabase();
  const uatSuccess = await testUatDatabase();

  if (devSuccess && uatSuccess) {
    await compareTables();
  }

  console.log(`${colors.cyan}${'='.repeat(60)}${colors.reset}`);
  console.log(`${colors.bold}Connection Test Summary${colors.reset}`);
  console.log(`${colors.cyan}${'='.repeat(60)}${colors.reset}\n`);

  console.log(`DEV Database: ${devSuccess ? colors.green + '✓ Connected' : colors.red + '✗ Failed'}${colors.reset}`);
  console.log(`UAT Database: ${uatSuccess ? colors.green + '✓ Connected' : colors.red + '✗ Failed'}${colors.reset}\n`);

  if (devSuccess && uatSuccess) {
    console.log(`${colors.green}${colors.bold}✓ All database connections successful!${colors.reset}`);
    console.log(`${colors.cyan}You can now start the API server: npm start${colors.reset}\n`);
    process.exit(0);
  } else {
    console.log(`${colors.red}${colors.bold}✗ Some database connections failed!${colors.reset}`);
    console.log(`${colors.yellow}Please check your .env file configuration${colors.reset}\n`);
    process.exit(1);
  }
}

// Run the test
main().catch(error => {
  console.error(`${colors.red}Unexpected error: ${error.message}${colors.reset}`);
  process.exit(1);
});
