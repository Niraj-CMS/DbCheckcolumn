const { devPool, uatPool } = require('./src/config/database');
const schemaService = require('./src/services/schemaService');
require('dotenv').config();

async function fetchSchemaSafely(pool, tableName, schemaName, databaseName) {
  const timeoutMs = Number(process.env.SCHEMA_FETCH_TIMEOUT_MS || 30000);
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`[${databaseName}] Schema fetch timeout after ${timeoutMs}ms`)), timeoutMs);
  });

  try {
    const schema = await Promise.race([
      schemaService.getTableSchema(pool, tableName, schemaName, databaseName),
      timeoutPromise,
    ]);
    return { success: true, database: databaseName, columns: schema.columns.length };
  } catch (error) {
    return { success: false, database: databaseName, message: error.message };
  }
}

(async () => {
  const [dev, uat] = await Promise.all([
    fetchSchemaSafely(devPool, 'om_bids', 'tenant_nhai_v2', 'DEV'),
    fetchSchemaSafely(uatPool, 'om_bids', 'tenant_nhai_v2', 'UAT'),
  ]);

  console.log(JSON.stringify({ dev, uat }, null, 2));
  await devPool.end().catch(() => {});
  await uatPool.end().catch(() => {});
})();
