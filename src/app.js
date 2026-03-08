/**
 * Express Application Setup
 */

const express = require('express');
const cors = require('cors');
const routes = require('./routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// API Routes
app.use('/api', routes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Database Schema Comparison API',
    version: '1.0.0',
    endpoints: {
      health: 'GET /api/health',
      compare: 'POST /api/compare',
      compareMultiple: 'POST /api/compare/multiple',
      schema: 'GET /api/schema/:database/:tableName'
    },
    documentation: {
      compare: {
        method: 'POST',
        endpoint: '/api/compare',
        body: {
          tableName: 'string (required)',
          schemaName: 'string (optional, applies to both DBs)',
          devSchemaName: 'string (optional)',
          uatSchemaName: 'string (optional)'
        },
        description: 'Compare table structure only (table existence, column names, PK and FK) between DEV and UAT databases. No row/data comparison.'
      },
      compareMultiple: {
        method: 'POST',
        endpoint: '/api/compare/multiple',
        body: {
          tableNames: 'array of strings (required)',
          schemaName: 'string (optional, applies to both DBs)',
          devSchemaName: 'string (optional)',
          uatSchemaName: 'string (optional)'
        },
        description: 'Compare multiple tables structure only (table existence, column names, PK and FK) between DEV and UAT databases in one request. No row/data comparison.'
      },
      schema: {
        method: 'GET',
        endpoint: '/api/schema/:database/:tableName',
        params: {
          database: 'dev | uat',
          tableName: 'string',
          schemaName: 'string (optional query param)'
        },
        description: 'Get schema information for a specific table in a specific database'
      }
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
    message: 'The requested endpoint does not exist'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal Server Error',
    message: err.message
  });
});

module.exports = app;
