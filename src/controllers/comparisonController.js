/**
 * Comparison Controller
 * Handles HTTP requests for database schema comparison
 */

const { devPool, uatPool } = require('../config/database');
const schemaService = require('../services/schemaService');
const comparisonService = require('../services/comparisonService');

function isValidName(value) {
  return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(value);
}

function resolveSchemaNames(body = {}) {
  const devSchemaName = body.devSchemaName || body.schemaName || process.env.DEV_DB_SCHEMA || 'public';
  const uatSchemaName = body.uatSchemaName || body.schemaName || process.env.UAT_DB_SCHEMA || 'public';

  return { devSchemaName, uatSchemaName };
}

async function fetchSchemaSafely(pool, tableName, schemaName, databaseName) {
  const timeoutMs = Number(process.env.SCHEMA_FETCH_TIMEOUT_MS || 30000);

  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(`[${databaseName}] Schema fetch timeout after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    const schema = await Promise.race([
      schemaService.getTableSchema(pool, tableName, schemaName, databaseName),
      timeoutPromise
    ]);

    return { success: true, schema };
  } catch (error) {
    return {
      success: false,
      database: databaseName,
      message: error.message
    };
  }
}

class ComparisonController {
  /**
   * Compare table schema between DEV and UAT databases
   * POST /api/compare
   * Body: { tableName: "users" }
   */
  async compareTable(req, res) {
    try {
      const { tableName } = req.body;
      const { devSchemaName, uatSchemaName } = resolveSchemaNames(req.body);

      // Validate input
      if (!tableName) {
        return res.status(400).json({
          success: false,
          error: 'Table name is required',
          message: 'Please provide a table name in the request body'
        });
      }

      // Validate table name format (prevent SQL injection)
      if (!isValidName(tableName)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid table name format',
          message: 'Table name can only contain letters, numbers, and underscores, and must start with a letter or underscore'
        });
      }

      if (!isValidName(devSchemaName) || !isValidName(uatSchemaName)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid schema name format',
          message: 'Schema name can only contain letters, numbers, and underscores, and must start with a letter or underscore'
        });
      }

      console.log(`Comparing table '${tableName}' between DEV(${devSchemaName}) and UAT(${uatSchemaName})...`);

      // Fetch schemas from both databases in parallel and report source-specific failures.
      const [devResult, uatResult] = await Promise.all([
        fetchSchemaSafely(devPool, tableName, devSchemaName, 'DEV'),
        fetchSchemaSafely(uatPool, tableName, uatSchemaName, 'UAT')
      ]);

      if (!devResult.success || !uatResult.success) {
        const databaseErrors = [devResult, uatResult].filter(result => !result.success);

        return res.status(200).json({
          success: false,
          comparisonPossible: false,
          tableName,
          schemaNames: {
            dev: devSchemaName,
            uat: uatSchemaName
          },
          databaseErrors,
          message: 'Schema comparison could not be completed because one or more database schema fetch operations failed.'
        });
      }

      const devSchema = devResult.schema;
      const uatSchema = uatResult.schema;

      // Compare schemas
      const comparisonReport = comparisonService.compareSchemas(devSchema, uatSchema);

      // Determine response status
      const statusCode = comparisonReport.summary.schemasMatch ? 200 : 200;

      console.log(`✅ Comparison complete. Total differences: ${comparisonReport.summary.totalDifferences}`);

      return res.status(statusCode).json({
        success: true,
        schemaNames: {
          dev: devSchemaName,
          uat: uatSchemaName
        },
        report: comparisonReport
      });

    } catch (error) {
      console.error('❌ Error in compareTable:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message
      });
    }
  }

  /**
   * Get schema for a single table from a specific database
   * GET /api/schema/:database/:tableName
   * Params: database (dev|uat), tableName
   */
  async getTableSchema(req, res) {
    try {
      const { database, tableName } = req.params;
      const defaultSchemaByDb = database.toLowerCase() === 'dev'
        ? (process.env.DEV_DB_SCHEMA || 'public')
        : (process.env.UAT_DB_SCHEMA || 'public');
      const schemaName = req.query.schemaName || defaultSchemaByDb;

      // Validate database parameter
      if (!['dev', 'uat'].includes(database.toLowerCase())) {
        return res.status(400).json({
          success: false,
          error: 'Invalid database parameter',
          message: 'Database must be either "dev" or "uat"'
        });
      }

      // Validate table name
      if (!isValidName(tableName)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid table name format',
          message: 'Table name can only contain letters, numbers, and underscores'
        });
      }

      if (!isValidName(schemaName)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid schema name format',
          message: 'Schema name can only contain letters, numbers, and underscores'
        });
      }

      const pool = database.toLowerCase() === 'dev' ? devPool : uatPool;
      const dbName = database.toUpperCase();
      const schema = await schemaService.getTableSchema(pool, tableName, schemaName, dbName);

      return res.status(200).json({
        success: true,
        database: database.toUpperCase(),
        schemaName,
        schema: schema
      });

    } catch (error) {
      console.error('❌ Error in getTableSchema:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message
      });
    }
  }

  /**
   * Compare multiple tables between DEV and UAT databases
   * POST /api/compare/multiple
   * Body: { tableNames: ["users", "orders", "products"] }
   */
  async compareMultipleTables(req, res) {
    try {
      const { tableNames } = req.body;
      const { devSchemaName, uatSchemaName } = resolveSchemaNames(req.body);

      // Validate input
      if (!tableNames || !Array.isArray(tableNames) || tableNames.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Table names array is required',
          message: 'Please provide an array of table names in the request body'
        });
      }

      // Validate all table names
      for (const tableName of tableNames) {
        if (!isValidName(tableName)) {
          return res.status(400).json({
            success: false,
            error: 'Invalid table name format',
            message: `Table name '${tableName}' is invalid. Table names can only contain letters, numbers, and underscores`
          });
        }
      }

      if (!isValidName(devSchemaName) || !isValidName(uatSchemaName)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid schema name format',
          message: 'Schema name can only contain letters, numbers, and underscores, and must start with a letter or underscore'
        });
      }

      console.log(`Comparing ${tableNames.length} tables between DEV(${devSchemaName}) and UAT(${uatSchemaName})...`);

      const results = [];
      let totalTablesWithDifferences = 0;
      let totalDifferences = 0;

      // Compare each table
      for (const tableName of tableNames) {
        try {
          console.log(`  Comparing table: ${tableName}`);

          // Fetch schemas from both databases in parallel and keep source-specific errors.
          const [devResult, uatResult] = await Promise.all([
            fetchSchemaSafely(devPool, tableName, devSchemaName, 'DEV'),
            fetchSchemaSafely(uatPool, tableName, uatSchemaName, 'UAT')
          ]);

          if (!devResult.success || !uatResult.success) {
            const databaseErrors = [devResult, uatResult].filter(result => !result.success);
            results.push({
              tableName: tableName,
              success: false,
              comparisonPossible: false,
              databaseErrors,
              error: 'Schema comparison failed for one or more databases'
            });
            continue;
          }

          const devSchema = devResult.schema;
          const uatSchema = uatResult.schema;

          // Compare schemas
          const comparisonReport = comparisonService.compareSchemas(devSchema, uatSchema);

          if (!comparisonReport.summary.schemasMatch) {
            totalTablesWithDifferences++;
            totalDifferences += comparisonReport.summary.totalDifferences;
          }

          results.push({
            tableName: tableName,
            success: true,
            report: comparisonReport
          });

        } catch (error) {
          console.error(`  ❌ Error comparing table '${tableName}':`, error.message);
          results.push({
            tableName: tableName,
            success: false,
            error: error.message
          });
        }
      }

      const allMatch = results.every(r => r.success && r.report && r.report.summary.schemasMatch);

      console.log(`✅ Batch comparison complete. Tables with differences: ${totalTablesWithDifferences}/${tableNames.length}`);

      return res.status(200).json({
        success: true,
        summary: {
          totalTables: tableNames.length,
          tablesCompared: results.filter(r => r.success).length,
          tablesWithDifferences: totalTablesWithDifferences,
          totalDifferences: totalDifferences,
          allSchemasMatch: allMatch,
          schemaNames: {
            dev: devSchemaName,
            uat: uatSchemaName
          },
          timestamp: new Date().toISOString()
        },
        results: results
      });

    } catch (error) {
      console.error('❌ Error in compareMultipleTables:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message
      });
    }
  }

  /**
   * Health check endpoint
   * GET /api/health
   */
  async healthCheck(req, res) {
    try {
      // Test both database connections
      const devTest = await devPool.query('SELECT 1');
      const uatTest = await uatPool.query('SELECT 1');

      return res.status(200).json({
        success: true,
        message: 'Server is running',
        databases: {
          dev: devTest.rowCount === 1 ? 'Connected' : 'Disconnected',
          uat: uatTest.rowCount === 1 ? 'Connected' : 'Disconnected'
        },
        configuredSchemas: {
          dev: process.env.DEV_DB_SCHEMA || 'public',
          uat: process.env.UAT_DB_SCHEMA || 'public'
        },
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      return res.status(503).json({
        success: false,
        error: 'Database connection error',
        message: error.message
      });
    }
  }
}

module.exports = new ComparisonController();
