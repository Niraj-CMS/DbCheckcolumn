#!/usr/bin/env node

/**
 * Batch Table Comparison Script
 * Compare multiple tables between DEV and UAT databases
 * 
 * Usage:
 *   node batch-compare.js users orders products customers
 *   node batch-compare.js --all (compares all tables in DEV database)
 */

const http = require('http');
const { devPool } = require('./src/config/database');

const BASE_URL = 'http://localhost';
const PORT = process.env.PORT || 3000;

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  bold: '\x1b[1m',
};

/**
 * Make HTTP request to compare multiple tables
 */
function compareMultipleTables(tableNames) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ tableNames });

    const options = {
      hostname: 'localhost',
      port: PORT,
      path: '/api/compare/multiple',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length,
      },
    };

    const req = http.request(options, (res) => {
      let body = '';

      res.on('data', (chunk) => {
        body += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(body);
          resolve(response);
        } catch (error) {
          reject(new Error(`Failed to parse response: ${error.message}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.write(data);
    req.end();
  });
}

/**
 * Get all tables from DEV database
 */
async function getAllTables() {
  const query = `
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
    ORDER BY table_name;
  `;

  try {
    const result = await devPool.query(query);
    return result.rows.map(row => row.table_name);
  } catch (error) {
    console.error(`${colors.red}Error fetching tables: ${error.message}${colors.reset}`);
    return [];
  }
}

/**
 * Print detailed report
 */
function printDetailedReport(report) {
  console.log(`\n${colors.bold}Table: ${report.tableName}${colors.reset}`);
  console.log(`${colors.cyan}${'─'.repeat(60)}${colors.reset}`);

  if (!report.summary.devExists || !report.summary.uatExists) {
    if (!report.summary.devExists) {
      console.log(`${colors.red}  ✗ Table does not exist in DEV database${colors.reset}`);
    }
    if (!report.summary.uatExists) {
      console.log(`${colors.red}  ✗ Table does not exist in UAT database${colors.reset}`);
    }
    return;
  }

  if (report.summary.schemasMatch) {
    console.log(`${colors.green}  ✓ Schemas match perfectly${colors.reset}`);
    return;
  }

  console.log(`${colors.yellow}  Found ${report.summary.totalDifferences} difference(s)${colors.reset}\n`);

  // Column differences
  if (report.differences.columns.length > 0) {
    console.log(`  ${colors.magenta}Column Differences (${report.differences.columns.length}):${colors.reset}`);
    report.differences.columns.forEach(diff => {
      console.log(`    ${colors.red}●${colors.reset} ${diff.message}`);
    });
    console.log('');
  }

  // Primary key differences
  if (report.differences.primaryKeys.length > 0) {
    console.log(`  ${colors.magenta}Primary Key Differences (${report.differences.primaryKeys.length}):${colors.reset}`);
    report.differences.primaryKeys.forEach(diff => {
      console.log(`    ${colors.red}●${colors.reset} ${diff.message}`);
    });
    console.log('');
  }

  // Foreign key differences
  if (report.differences.foreignKeys.length > 0) {
    console.log(`  ${colors.magenta}Foreign Key Differences (${report.differences.foreignKeys.length}):${colors.reset}`);
    report.differences.foreignKeys.forEach(diff => {
      console.log(`    ${colors.red}●${colors.reset} ${diff.message}`);
    });
    console.log('');
  }

  // Index differences
  if (report.differences.indexes.length > 0) {
    console.log(`  ${colors.magenta}Index Differences (${report.differences.indexes.length}):${colors.reset}`);
    report.differences.indexes.forEach(diff => {
      console.log(`    ${colors.red}●${colors.reset} ${diff.message}`);
    });
    console.log('');
  }

  // Constraint differences
  if (report.differences.constraints.length > 0) {
    console.log(`  ${colors.magenta}Constraint Differences (${report.differences.constraints.length}):${colors.reset}`);
    report.differences.constraints.forEach(diff => {
      console.log(`    ${colors.red}●${colors.reset} ${diff.message}`);
    });
    console.log('');
  }
}

/**
 * Print summary
 */
function printSummary(summary, results) {
  console.log(`\n${colors.yellow}${'═'.repeat(60)}${colors.reset}`);
  console.log(`${colors.bold}${colors.yellow}COMPARISON SUMMARY${colors.reset}`);
  console.log(`${colors.yellow}${'═'.repeat(60)}${colors.reset}\n`);

  console.log(`Total Tables Compared: ${colors.cyan}${summary.tablesCompared}${colors.reset}`);
  console.log(`Tables with Differences: ${colors.yellow}${summary.tablesWithDifferences}${colors.reset}`);
  console.log(`Tables Matching: ${colors.green}${summary.tablesCompared - summary.tablesWithDifferences}${colors.reset}`);
  console.log(`Total Differences Found: ${colors.red}${summary.totalDifferences}${colors.reset}`);

  if (summary.allSchemasMatch) {
    console.log(`\n${colors.green}${colors.bold}✓ All table schemas match perfectly!${colors.reset}\n`);
  } else {
    console.log(`\n${colors.red}${colors.bold}✗ Schema differences detected${colors.reset}\n`);
    
    const tablesWithDiffs = results.filter(r => r.success && r.report && !r.report.summary.schemasMatch);
    console.log(`${colors.yellow}Tables with differences:${colors.reset}`);
    tablesWithDiffs.forEach(r => {
      console.log(`  ${colors.red}●${colors.reset} ${r.tableName} (${r.report.summary.totalDifferences} differences)`);
    });
    console.log('');
  }
}

/**
 * Main function
 */
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log(`${colors.yellow}Usage:${colors.reset}`);
    console.log(`  node batch-compare.js <table1> <table2> <table3> ...`);
    console.log(`  node batch-compare.js --all`);
    console.log('');
    console.log(`${colors.yellow}Examples:${colors.reset}`);
    console.log(`  node batch-compare.js users orders products`);
    console.log(`  node batch-compare.js --all`);
    process.exit(1);
  }

  console.log(`${colors.blue}╔════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.blue}║   Batch Table Schema Comparison                        ║${colors.reset}`);
  console.log(`${colors.blue}╚════════════════════════════════════════════════════════╝${colors.reset}\n`);

  let tableNames = [];

  // Check if --all flag is used
  if (args.includes('--all')) {
    console.log(`${colors.cyan}Fetching all tables from DEV database...${colors.reset}`);
    tableNames = await getAllTables();
    
    if (tableNames.length === 0) {
      console.log(`${colors.red}No tables found in DEV database${colors.reset}`);
      process.exit(1);
    }
    
    console.log(`${colors.green}Found ${tableNames.length} table(s)${colors.reset}\n`);
  } else {
    tableNames = args;
  }

  console.log(`${colors.cyan}Comparing ${tableNames.length} table(s)...${colors.reset}`);
  console.log(`${colors.cyan}Tables: ${tableNames.join(', ')}${colors.reset}\n`);

  try {
    const response = await compareMultipleTables(tableNames);

    if (!response.success) {
      console.error(`${colors.red}Error: ${response.message}${colors.reset}`);
      process.exit(1);
    }

    // Print detailed report for each table
    response.results.forEach(result => {
      if (result.success && result.report) {
        printDetailedReport(result.report);
      } else {
        console.log(`\n${colors.bold}Table: ${result.tableName}${colors.reset}`);
        console.log(`${colors.cyan}${'─'.repeat(60)}${colors.reset}`);
        console.log(`${colors.red}  ✗ Error: ${result.error}${colors.reset}`);
      }
    });

    // Print summary
    printSummary(response.summary, response.results);

    // Close database connection
    await devPool.end();

    // Exit with appropriate code
    process.exit(response.summary.allSchemasMatch ? 0 : 1);

  } catch (error) {
    console.error(`${colors.red}Error: ${error.message}${colors.reset}`);
    console.error(`${colors.yellow}Make sure the API server is running on ${BASE_URL}:${PORT}${colors.reset}`);
    await devPool.end();
    process.exit(1);
  }
}

// Run the script
main();
