/**
 * Server Entry Point
 * Starts the Express server
 */

require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

const server = app.listen(PORT, () => {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║   Database Schema Comparison API Server             ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');
  console.log(`🚀 Server running in ${NODE_ENV} mode`);
  console.log(`🌐 Server URL: http://localhost:${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api`);
  console.log(`💓 Health Check: http://localhost:${PORT}/api/health`);
  console.log('\n📝 Available Endpoints:');
  console.log(`   POST   /api/compare`);
  console.log(`   POST   /api/compare/multiple`);
  console.log(`   GET    /api/schema/:database/:tableName`);
  console.log(`   GET    /api/health`);
  console.log('\n🔧 Available Scripts:');
  console.log(`   npm test              - Run API tests`);
  console.log(`   npm run compare       - Batch compare tables`);
  console.log(`   npm run compare:all   - Compare all tables`);
  console.log('\n──────────────────────────────────────────────────────\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n🛑 SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('✅ HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n🛑 SIGINT signal received: closing HTTP server');
  server.close(() => {
    console.log('✅ HTTP server closed');
    process.exit(0);
  });
});

module.exports = server;
