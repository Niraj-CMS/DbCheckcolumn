/**
 * API Routes
 * Defines all API endpoints for database schema comparison
 */

const express = require('express');
const router = express.Router();
const comparisonController = require('../controllers/comparisonController');

// Health check endpoint
router.get('/health', comparisonController.healthCheck);

// Compare multiple tables between DEV and UAT databases
router.post('/compare/multiple', comparisonController.compareMultipleTables);

// Compare table between DEV and UAT databases
router.post('/compare', comparisonController.compareTable);

// Get schema for a specific table in a specific database
router.get('/schema/:database/:tableName', comparisonController.getTableSchema);

module.exports = router;
