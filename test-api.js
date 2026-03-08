#!/usr/bin/env node

/**
 * API Test Script
 * Tests all endpoints of the Database Schema Comparison API
 */

const http = require('http');

const BASE_URL = 'http://localhost';
const PORT = process.env.PORT || 3000;

// ANSI color codes for pretty output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

/**
 * Make HTTP request
 */
function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: PORT,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let body = '';

      res.on('data', (chunk) => {
        body += chunk;
      });

      res.on('end', () => {
        try {
          const response = {
            statusCode: res.statusCode,
            headers: res.headers,
            body: body ? JSON.parse(body) : null,
          };
          resolve(response);
        } catch (error) {
          reject(new Error(`Failed to parse response: ${error.message}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

/**
 * Print test result
 */
function printResult(testName, passed, message = '') {
  const status = passed 
    ? `${colors.green}✓ PASS${colors.reset}` 
    : `${colors.red}✗ FAIL${colors.reset}`;
  
  console.log(`${status} ${testName}`);
  
  if (message) {
    console.log(`  ${colors.cyan}${message}${colors.reset}`);
  }
}

/**
 * Print section header
 */
function printHeader(text) {
  console.log(`\n${colors.yellow}${'='.repeat(60)}${colors.reset}`);
  console.log(`${colors.yellow}${text}${colors.reset}`);
  console.log(`${colors.yellow}${'='.repeat(60)}${colors.reset}\n`);
}

/**
 * Run all tests
 */
async function runTests() {
  console.log(`\n${colors.blue}╔════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.blue}║   Database Schema Comparison API - Test Suite         ║${colors.reset}`);
  console.log(`${colors.blue}╚════════════════════════════════════════════════════════╝${colors.reset}\n`);
  console.log(`Testing API at: ${BASE_URL}:${PORT}\n`);

  let passed = 0;
  let failed = 0;

  try {
    // Test 1: Health Check
    printHeader('Test 1: Health Check Endpoint');
    try {
      const response = await makeRequest('GET', '/api/health');
      const success = response.statusCode === 200 && response.body.success;
      
      printResult(
        'GET /api/health',
        success,
        success 
          ? `DEV: ${response.body.databases.dev}, UAT: ${response.body.databases.uat}`
          : `Status: ${response.statusCode}`
      );
      
      success ? passed++ : failed++;
    } catch (error) {
      printResult('GET /api/health', false, error.message);
      failed++;
    }

    // Test 2: Root Endpoint
    printHeader('Test 2: Root Endpoint (Documentation)');
    try {
      const response = await makeRequest('GET', '/');
      const success = response.statusCode === 200;
      
      printResult(
        'GET /',
        success,
        success ? 'API documentation retrieved' : `Status: ${response.statusCode}`
      );
      
      success ? passed++ : failed++;
    } catch (error) {
      printResult('GET /', false, error.message);
      failed++;
    }

    // Test 3: Compare Table - Valid Request
    printHeader('Test 3: Compare Table Schema (Valid)');
    try {
      const response = await makeRequest('POST', '/api/compare', {
        tableName: 'users',
      });
      
      const success = response.statusCode === 200 && response.body.success;
      
      if (success && response.body.report) {
        const report = response.body.report;
        const matchStatus = report.summary.schemasMatch ? 'MATCH' : 'DIFFERENCES FOUND';
        
        printResult(
          'POST /api/compare (users)',
          success,
          `${matchStatus} - Total Differences: ${report.summary.totalDifferences}`
        );
        
        if (!report.summary.schemasMatch) {
          console.log(`  ${colors.cyan}Column differences: ${report.differences.columns.length}${colors.reset}`);
          console.log(`  ${colors.cyan}Primary key differences: ${report.differences.primaryKeys.length}${colors.reset}`);
          console.log(`  ${colors.cyan}Foreign key differences: ${report.differences.foreignKeys.length}${colors.reset}`);
          console.log(`  ${colors.cyan}Index differences: ${report.differences.indexes.length}${colors.reset}`);
          console.log(`  ${colors.cyan}Constraint differences: ${report.differences.constraints.length}${colors.reset}`);
        }
      } else {
        printResult('POST /api/compare (users)', false, `Status: ${response.statusCode}`);
      }
      
      success ? passed++ : failed++;
    } catch (error) {
      printResult('POST /api/compare (users)', false, error.message);
      failed++;
    }

    // Test 4: Compare Table - Invalid Table Name
    printHeader('Test 4: Compare Table (Invalid Table Name)');
    try {
      const response = await makeRequest('POST', '/api/compare', {
        tableName: 'invalid_table_name_12345',
      });
      
      const success = response.statusCode === 200 && response.body.success;
      
      printResult(
        'POST /api/compare (invalid table)',
        success,
        success ? 'Correctly handled non-existent table' : `Status: ${response.statusCode}`
      );
      
      success ? passed++ : failed++;
    } catch (error) {
      printResult('POST /api/compare (invalid table)', false, error.message);
      failed++;
    }

    // Test 5: Compare Table - Missing Table Name
    printHeader('Test 5: Compare Table (Missing Parameter)');
    try {
      const response = await makeRequest('POST', '/api/compare', {});
      const success = response.statusCode === 400 && !response.body.success;
      
      printResult(
        'POST /api/compare (no table name)',
        success,
        success ? 'Correctly rejected missing parameter' : `Status: ${response.statusCode}`
      );
      
      success ? passed++ : failed++;
    } catch (error) {
      printResult('POST /api/compare (no table name)', false, error.message);
      failed++;
    }

    // Test 6: Get Schema - DEV Database
    printHeader('Test 6: Get Schema from DEV Database');
    try {
      const response = await makeRequest('GET', '/api/schema/dev/users');
      const success = response.statusCode === 200 && response.body.success;
      
      if (success && response.body.schema) {
        const schema = response.body.schema;
        printResult(
          'GET /api/schema/dev/users',
          success,
          `Columns: ${schema.columns ? schema.columns.length : 0}, ` +
          `Primary Keys: ${schema.primaryKeys ? schema.primaryKeys.length : 0}, ` +
          `Foreign Keys: ${schema.foreignKeys ? schema.foreignKeys.length : 0}`
        );
      } else {
        printResult('GET /api/schema/dev/users', false, `Status: ${response.statusCode}`);
      }
      
      success ? passed++ : failed++;
    } catch (error) {
      printResult('GET /api/schema/dev/users', false, error.message);
      failed++;
    }

    // Test 7: Get Schema - UAT Database
    printHeader('Test 7: Get Schema from UAT Database');
    try {
      const response = await makeRequest('GET', '/api/schema/uat/users');
      const success = response.statusCode === 200 && response.body.success;
      
      if (success && response.body.schema) {
        const schema = response.body.schema;
        printResult(
          'GET /api/schema/uat/users',
          success,
          `Columns: ${schema.columns ? schema.columns.length : 0}, ` +
          `Primary Keys: ${schema.primaryKeys ? schema.primaryKeys.length : 0}, ` +
          `Foreign Keys: ${schema.foreignKeys ? schema.foreignKeys.length : 0}`
        );
      } else {
        printResult('GET /api/schema/uat/users', false, `Status: ${response.statusCode}`);
      }
      
      success ? passed++ : failed++;
    } catch (error) {
      printResult('GET /api/schema/uat/users', false, error.message);
      failed++;
    }

    // Test 8: Get Schema - Invalid Database Parameter
    printHeader('Test 8: Get Schema (Invalid Database)');
    try {
      const response = await makeRequest('GET', '/api/schema/invalid/users');
      const success = response.statusCode === 400 && !response.body.success;
      
      printResult(
        'GET /api/schema/invalid/users',
        success,
        success ? 'Correctly rejected invalid database parameter' : `Status: ${response.statusCode}`
      );
      
      success ? passed++ : failed++;
    } catch (error) {
      printResult('GET /api/schema/invalid/users', false, error.message);
      failed++;
    }

    // Test 9: 404 Not Found
    printHeader('Test 9: Non-Existent Endpoint');
    try {
      const response = await makeRequest('GET', '/api/nonexistent');
      const success = response.statusCode === 404;
      
      printResult(
        'GET /api/nonexistent',
        success,
        success ? 'Correctly returned 404' : `Status: ${response.statusCode}`
      );
      
      success ? passed++ : failed++;
    } catch (error) {
      printResult('GET /api/nonexistent', false, error.message);
      failed++;
    }

  } catch (error) {
    console.error(`\n${colors.red}Fatal error during testing: ${error.message}${colors.reset}`);
  }

  // Print summary
  console.log(`\n${colors.yellow}${'='.repeat(60)}${colors.reset}`);
  console.log(`${colors.yellow}Test Summary${colors.reset}`);
  console.log(`${colors.yellow}${'='.repeat(60)}${colors.reset}\n`);
  
  const total = passed + failed;
  const passRate = total > 0 ? ((passed / total) * 100).toFixed(1) : 0;
  
  console.log(`${colors.green}Passed:${colors.reset} ${passed}`);
  console.log(`${colors.red}Failed:${colors.reset} ${failed}`);
  console.log(`${colors.blue}Total:${colors.reset} ${total}`);
  console.log(`${colors.cyan}Pass Rate:${colors.reset} ${passRate}%\n`);

  if (failed === 0) {
    console.log(`${colors.green}✓ All tests passed!${colors.reset}\n`);
  } else {
    console.log(`${colors.red}✗ Some tests failed.${colors.reset}\n`);
  }

  process.exit(failed > 0 ? 1 : 0);
}

// Run tests
console.log('Starting API tests...');
setTimeout(runTests, 1000); // Give server time to start if just launched
